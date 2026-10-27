// gateway-utls is the HTTP/1.1 upstream transport used when the operator
// explicitly selects CLAUDE_UPSTREAM_TRANSPORT=utls. It writes a per-request
// ClientHello built from the supplied TLS profile; it never handles or logs
// authentication material except to send it as the requested HTTP headers.
package main

import (
	"bufio"
	"context"
	"crypto/tls"
	"crypto/x509"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net"
	"net/http"
	"net/url"
	"os"
	"strconv"
	"strings"
	"time"

	utls "github.com/refraction-networking/utls"
	xproxy "golang.org/x/net/proxy"
)

type requestConfig struct {
	URL             string            `json:"url"`
	Method          string            `json:"method"`
	Headers         map[string]string `json:"headers"`
	ProxyURL        string            `json:"proxy_url"`
	TLS             profile           `json:"tls"`
	InsecureForTest bool              `json:"insecure_skip_verify_for_test"`
	CAPEMFile       string            `json:"ca_pem_file"`
	TimeoutMS       int               `json:"timeout_ms"`
}

type profile struct {
	CipherSuites        []uint16 `json:"cipher_suites"`
	Extensions          []uint16 `json:"extensions"`
	Groups              []uint16 `json:"groups"`
	PointFormats        []uint8  `json:"point_formats"`
	SignatureAlgorithms []uint16 `json:"signature_algorithms"`
	ALPN                []string `json:"alpn_protocols"`
	SupportedVersions   []uint16 `json:"supported_versions"`
	KeyShareGroups      []uint16 `json:"key_share_groups"`
	PSKModes            []uint8  `json:"psk_modes"`
}

func fail(message string) {
	// Keep this machine-readable and generic; URLs, headers and credentials are
	// intentionally excluded from stderr.
	fmt.Fprintln(os.Stderr, message)
	os.Exit(1)
}

func parseIDs(raw []string) []uint16 {
	ids := make([]uint16, 0, len(raw))
	for _, value := range raw {
		parsed, err := strconv.ParseUint(strings.TrimSpace(value), 0, 16)
		if err != nil {
			parsed, err = strconv.ParseUint(strings.TrimSpace(value), 10, 16)
		}
		if err != nil {
			fail("tls_profile_invalid")
		}
		ids = append(ids, uint16(parsed))
	}
	return ids
}

func makeSpec(p profile, serverName string) *utls.ClientHelloSpec {
	if len(p.CipherSuites) == 0 || len(p.Extensions) == 0 || len(p.Groups) == 0 || len(p.SupportedVersions) == 0 {
		fail("tls_profile_incomplete")
	}
	groups := make([]utls.CurveID, len(p.Groups))
	for i, group := range p.Groups {
		groups[i] = utls.CurveID(group)
	}
	signatures := make([]utls.SignatureScheme, len(p.SignatureAlgorithms))
	for i, algorithm := range p.SignatureAlgorithms {
		signatures[i] = utls.SignatureScheme(algorithm)
	}
	keyShares := make([]utls.KeyShare, len(p.KeyShareGroups))
	for i, group := range p.KeyShareGroups {
		keyShares[i] = utls.KeyShare{Group: utls.CurveID(group)}
	}
	versions := append([]uint16(nil), p.SupportedVersions...)
	minVersion, maxVersion := uint16(utls.VersionTLS12), uint16(utls.VersionTLS13)
	if len(versions) > 0 {
		minVersion, maxVersion = versions[len(versions)-1], versions[0]
	}
	alpn := append([]string(nil), p.ALPN...)
	if len(alpn) == 0 {
		alpn = []string{"http/1.1"}
	}
	extensions := make([]utls.TLSExtension, 0, len(p.Extensions))
	for _, id := range p.Extensions {
		switch id {
		case 0:
			extensions = append(extensions, &utls.SNIExtension{ServerName: serverName})
		case 5:
			extensions = append(extensions, &utls.StatusRequestExtension{})
		case 10:
			extensions = append(extensions, &utls.SupportedCurvesExtension{Curves: append([]utls.CurveID(nil), groups...)})
		case 11:
			extensions = append(extensions, &utls.SupportedPointsExtension{SupportedPoints: append([]uint8(nil), p.PointFormats...)})
		case 13:
			extensions = append(extensions, &utls.SignatureAlgorithmsExtension{SupportedSignatureAlgorithms: signatures})
		case 16:
			extensions = append(extensions, &utls.ALPNExtension{AlpnProtocols: alpn})
		case 18:
			extensions = append(extensions, &utls.SCTExtension{})
		case 23:
			extensions = append(extensions, &utls.ExtendedMasterSecretExtension{})
		case 35:
			extensions = append(extensions, &utls.SessionTicketExtension{})
		case 43:
			extensions = append(extensions, &utls.SupportedVersionsExtension{Versions: versions})
		case 45:
			modes := append([]uint8(nil), p.PSKModes...)
			// The provided profile listed extension 45 but did not include its
			// body. A syntactically valid ClientHello needs a mode; use the TLS 1.3
			// psk_dhe_ke value, while JA3 remains determined by extension ID 45.
			if len(modes) == 0 {
				modes = []uint8{1}
			}
			extensions = append(extensions, &utls.PSKKeyExchangeModesExtension{Modes: modes})
		case 51:
			extensions = append(extensions, &utls.KeyShareExtension{KeyShares: keyShares})
		case 65281:
			extensions = append(extensions, &utls.RenegotiationInfoExtension{RenegotiatedConnection: []byte{}})
		default:
			fail("tls_profile_extension_unsupported")
		}
	}
	return &utls.ClientHelloSpec{
		CipherSuites:       append([]uint16(nil), p.CipherSuites...),
		CompressionMethods: []uint8{0},
		Extensions:         extensions,
		TLSVersMin:         minVersion,
		TLSVersMax:         maxVersion,
	}
}

type bufferedConn struct {
	net.Conn
	reader *bufio.Reader
}

func (c *bufferedConn) Read(p []byte) (int, error) { return c.reader.Read(p) }

func dialRaw(ctx context.Context, target *url.URL, proxyURL string, timeout time.Duration) (net.Conn, error) {
	dialer := &net.Dialer{Timeout: timeout, KeepAlive: 30 * time.Second}
	targetAddress := target.Host
	if target.Port() == "" {
		targetAddress = net.JoinHostPort(target.Hostname(), "443")
	}
	if proxyURL == "" {
		return dialer.DialContext(ctx, "tcp", targetAddress)
	}
	proxy, err := url.Parse(proxyURL)
	if err != nil || proxy.Hostname() == "" {
		return nil, errors.New("proxy_configuration_invalid")
	}
	if proxy.Scheme == "socks4" || proxy.Scheme == "socks4a" || proxy.Scheme == "socks5" || proxy.Scheme == "socks5h" {
		if proxy.Scheme == "socks4" || proxy.Scheme == "socks4a" {
			return nil, errors.New("proxy_scheme_not_supported_by_utls_transport")
		}
		auth := (*xproxy.Auth)(nil)
		if proxy.User != nil {
			password, _ := proxy.User.Password()
			auth = &xproxy.Auth{User: proxy.User.Username(), Password: password}
		}
		dialer, err := xproxy.SOCKS5("tcp", proxy.Host, auth, dialer)
		if err != nil {
			return nil, errors.New("proxy_configuration_invalid")
		}
		return dialer.(xproxy.ContextDialer).DialContext(ctx, "tcp", targetAddress)
	}
	if proxy.Scheme != "http" && proxy.Scheme != "https" {
		return nil, errors.New("proxy_scheme_not_supported_by_utls_transport")
	}
	proxyHost := proxy.Host
	if _, _, err := net.SplitHostPort(proxyHost); err != nil {
		port := "80"
		if proxy.Scheme == "https" {
			port = "443"
		}
		proxyHost = net.JoinHostPort(proxy.Hostname(), port)
	}
	conn, err := dialer.DialContext(ctx, "tcp", proxyHost)
	if err != nil {
		return nil, errors.New("proxy_unreachable")
	}
	if deadline, ok := ctx.Deadline(); ok {
		conn.SetDeadline(deadline)
	}
	if proxy.Scheme == "https" {
		tlsConn := tls.Client(conn, &tls.Config{ServerName: proxy.Hostname(), MinVersion: tls.VersionTLS12})
		if err := tlsConn.HandshakeContext(ctx); err != nil {
			conn.Close()
			return nil, errors.New("proxy_tls_failed")
		}
		conn = tlsConn
	}
	if proxy.User != nil {
		username := proxy.User.Username()
		password, _ := proxy.User.Password()
		auth := base64.StdEncoding.EncodeToString([]byte(username + ":" + password))
		if _, err := fmt.Fprintf(conn, "CONNECT %s HTTP/1.1\r\nHost: %s\r\nProxy-Authorization: Basic %s\r\n\r\n", targetAddress, targetAddress, auth); err != nil {
			conn.Close()
			return nil, errors.New("proxy_connect_failed")
		}
	} else if _, err := fmt.Fprintf(conn, "CONNECT %s HTTP/1.1\r\nHost: %s\r\n\r\n", targetAddress, targetAddress); err != nil {
		conn.Close()
		return nil, errors.New("proxy_connect_failed")
	}
	reader := bufio.NewReader(conn)
	response, err := http.ReadResponse(reader, &http.Request{Method: http.MethodConnect})
	if err != nil {
		conn.Close()
		return nil, errors.New("proxy_connect_failed")
	}
	if response.StatusCode != http.StatusOK {
		conn.Close()
		return nil, fmt.Errorf("proxy_connect_http_%d", response.StatusCode)
	}
	if reader.Buffered() > 0 {
		conn = &bufferedConn{Conn: conn, reader: reader}
	}
	return conn, nil
}

func writeHTTPResponse(w io.Writer, response *http.Response) error {
	statusText := response.Status
	if !strings.Contains(statusText, " ") {
		statusText = strconv.Itoa(response.StatusCode) + " " + http.StatusText(response.StatusCode)
	}
	if _, err := fmt.Fprintf(w, "HTTP/1.1 %s\r\n", statusText); err != nil {
		return err
	}
	for name, values := range response.Header {
		if strings.EqualFold(name, "transfer-encoding") || strings.EqualFold(name, "connection") {
			continue
		}
		for _, value := range values {
			if _, err := fmt.Fprintf(w, "%s: %s\r\n", name, value); err != nil {
				return err
			}
		}
	}
	if _, err := io.WriteString(w, "Connection: close\r\n\r\n"); err != nil {
		return err
	}
	if response.Body != nil {
		_, err := io.Copy(w, response.Body)
		return err
	}
	return nil
}

func run() error {
	configPath := ""
	for i := 1; i < len(os.Args); i++ {
		if os.Args[i] == "--config" && i+1 < len(os.Args) {
			configPath = os.Args[i+1]
			i++
		}
	}
	if configPath == "" {
		return errors.New("config_required")
	}
	encoded, err := os.ReadFile(configPath)
	if err != nil {
		return errors.New("config_unreadable")
	}
	var cfg requestConfig
	if err := json.Unmarshal(encoded, &cfg); err != nil {
		return errors.New("config_invalid")
	}
	target, err := url.Parse(cfg.URL)
	if err != nil || target.Scheme != "https" || target.Host == "" || target.User != nil || target.Fragment != "" {
		return errors.New("target_url_invalid")
	}
	if cfg.Method == "" {
		cfg.Method = http.MethodPost
	}
	timeout := time.Duration(cfg.TimeoutMS) * time.Millisecond
	if timeout <= 0 {
		timeout = 2 * time.Minute
	}
	ctx, cancel := context.WithTimeout(context.Background(), timeout)
	defer cancel()
	for _, alpn := range cfg.TLS.ALPN {
		if alpn != "http/1.1" {
			return errors.New("tls_profile_alpn_unsupported")
		}
	}
	var roots *x509.CertPool
	if cfg.CAPEMFile != "" {
		pem, readErr := os.ReadFile(cfg.CAPEMFile)
		if readErr != nil {
			return errors.New("tls_ca_file_unreadable")
		}
		roots, _ = x509.SystemCertPool()
		if roots == nil {
			roots = x509.NewCertPool()
		}
		if !roots.AppendCertsFromPEM(pem) {
			return errors.New("tls_ca_file_invalid")
		}
	}
	rawConn, err := dialRaw(ctx, target, cfg.ProxyURL, timeout)
	if err != nil {
		return err
	}
	defer rawConn.Close()
	if deadline, ok := ctx.Deadline(); ok {
		rawConn.SetDeadline(deadline)
	}
	tlsConn := utls.UClient(rawConn, &utls.Config{ServerName: target.Hostname(), RootCAs: roots, MinVersion: utls.VersionTLS12, MaxVersion: utls.VersionTLS13, InsecureSkipVerify: cfg.InsecureForTest}, utls.HelloCustom)
	if err := tlsConn.ApplyPreset(makeSpec(cfg.TLS, target.Hostname())); err != nil {
		return errors.New("tls_profile_apply_failed")
	}
	if err := tlsConn.HandshakeContext(ctx); err != nil {
		return errors.New("tls_handshake_failed")
	}
	body, err := io.ReadAll(io.LimitReader(os.Stdin, 32*1024*1024+1))
	if err != nil || len(body) > 32*1024*1024 {
		return errors.New("request_body_invalid")
	}
	headers := make(http.Header)
	for key, value := range cfg.Headers {
		headers.Set(key, value)
	}
	request := &http.Request{Method: cfg.Method, URL: target, Host: target.Host, Header: headers, Body: io.NopCloser(strings.NewReader(string(body))), ContentLength: int64(len(body))}
	if len(body) == 0 {
		request.Body = nil
		request.ContentLength = 0
	}
	if err := request.Write(tlsConn); err != nil {
		return errors.New("upstream_request_failed")
	}
	response, err := http.ReadResponse(bufio.NewReader(tlsConn), request)
	if err != nil {
		return errors.New("upstream_response_failed")
	}
	defer response.Body.Close()
	if err := writeHTTPResponse(os.Stdout, response); err != nil {
		// A partial payload must terminate the helper with a nonzero code so
		// the Node stream consumer cannot mistake a truncated response for EOF.
		return errors.New("upstream_response_body_failed")
	}
	return nil
}

func main() {
	if err := run(); err != nil {
		fmt.Fprintln(os.Stderr, err.Error())
		os.Exit(1)
	}
}
