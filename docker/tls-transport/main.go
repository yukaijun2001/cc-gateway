// gateway-utls is the HTTP/1.1 upstream transport used when the operator
// explicitly selects CLAUDE_UPSTREAM_TRANSPORT=utls. It writes a per-request
// ClientHello built from the supplied TLS profile; it never handles or logs
// authentication material except to send it as the requested HTTP headers.
package main

import (
	"bufio"
	"bytes"
	"compress/flate"
	"compress/gzip"
	"compress/lzw"
	"compress/zlib"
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
	"sort"
	"strconv"
	"strings"
	"time"

	"github.com/andybalholm/brotli"

	utls "github.com/refraction-networking/utls"
	xproxy "golang.org/x/net/proxy"
)

type requestConfig struct {
	URL              string            `json:"url"`
	Method           string            `json:"method"`
	Headers          map[string]string `json:"headers"`
	HeaderOrder      []string          `json:"header_order"`
	ProxyURL         string            `json:"proxy_url"`
	TLS              profile           `json:"tls"`
	InsecureForTest  bool              `json:"insecure_skip_verify_for_test"`
	DecodeResponse   bool              `json:"decode_response"`
	CAPEMFile        string            `json:"ca_pem_file"`
	TimeoutMS        int               `json:"timeout_ms"`
	ConnectTimeoutMS int               `json:"connect_timeout_ms"`
	HeaderTimeoutMS  int               `json:"header_timeout_ms"`
	IdleTimeoutMS    int               `json:"idle_timeout_ms"`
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

const maxDecodedOAuthResponseBytes = 8 * 1024 * 1024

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
		case 21:
			extensions = append(extensions, &utls.UtlsPaddingExtension{GetPaddingLen: utls.BoringPaddingStyle})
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

// decodeResponseBody mirrors the native OAuth client behaviour: control-plane
// requests advertise gzip/deflate/br but callers receive decoded JSON. The
// helper owns the wire response, so decode before forwarding to Node and strip
// stale encoding/length headers.
func decodeResponseBody(response *http.Response) error {
	if response.Body == nil {
		return nil
	}
	encoded, err := io.ReadAll(io.LimitReader(response.Body, maxDecodedOAuthResponseBytes+1))
	if err != nil {
		return errors.New("upstream_response_read_failed")
	}
	if len(encoded) > maxDecodedOAuthResponseBytes {
		return errors.New("upstream_response_too_large")
	}
	encodings := strings.Split(response.Header.Get("Content-Encoding"), ",")
	for index := len(encodings) - 1; index >= 0; index-- {
		encoding := strings.ToLower(strings.TrimSpace(encodings[index]))
		if encoding == "" || encoding == "identity" {
			continue
		}
		var reader io.ReadCloser
		switch encoding {
		case "br":
			reader = io.NopCloser(brotli.NewReader(bytes.NewReader(encoded)))
		case "gzip":
			gzipReader, err := gzip.NewReader(bytes.NewReader(encoded))
			if err != nil {
				return errors.New("upstream_response_decode_failed")
			}
			reader = gzipReader
		case "deflate":
			zlibReader, err := zlib.NewReader(bytes.NewReader(encoded))
			if err == nil {
				reader = zlibReader
			} else {
				reader = flate.NewReader(bytes.NewReader(encoded))
			}
		case "compress":
			reader = lzw.NewReader(bytes.NewReader(encoded), lzw.MSB, 8)
		default:
			return errors.New("upstream_response_encoding_unsupported")
		}
		decoded, err := io.ReadAll(io.LimitReader(reader, maxDecodedOAuthResponseBytes+1))
		closeErr := reader.Close()
		if err != nil || closeErr != nil {
			return errors.New("upstream_response_decode_failed")
		}
		if len(decoded) > maxDecodedOAuthResponseBytes {
			return errors.New("upstream_response_too_large")
		}
		encoded = decoded
	}
	_ = response.Body.Close()
	response.Body = io.NopCloser(bytes.NewReader(encoded))
	response.Header.Del("Content-Encoding")
	response.Header.Del("Content-Length")
	response.ContentLength = int64(len(encoded))
	return nil
}

// writeOrderedRequest writes a bounded HTTP/1.1 request using the observed
// Claude OAuth header ordering instead of Go's default lexical map order.
func writeOrderedRequest(w io.Writer, method string, target *url.URL, headers http.Header, body []byte, order []string) error {
	if target == nil || target.Scheme != "https" || target.Host == "" || strings.ContainsAny(method, " \t\r\n") {
		return errors.New("request_invalid")
	}
	if _, err := fmt.Fprintf(w, "%s %s HTTP/1.1\r\n", method, target.RequestURI()); err != nil {
		return errors.New("upstream_request_failed")
	}
	seen := make(map[string]bool, len(order))
	writeHeader := func(name, value string) error {
		if strings.ContainsAny(name, ":\r\n\x00") || strings.ContainsAny(value, "\r\n\x00") {
			return errors.New("request_header_invalid")
		}
		if _, err := fmt.Fprintf(w, "%s: %s\r\n", name, value); err != nil {
			return errors.New("upstream_request_failed")
		}
		return nil
	}
	for _, name := range order {
		lower := strings.ToLower(name)
		switch lower {
		case "host":
			if err := writeHeader("Host", target.Host); err != nil {
				return err
			}
			seen[lower] = true
		case "content-length":
			if len(body) > 0 {
				if err := writeHeader("Content-Length", strconv.Itoa(len(body))); err != nil {
					return err
				}
			}
			seen[lower] = true
		default:
			canonical := http.CanonicalHeaderKey(name)
			if canonical == "" {
				return errors.New("request_header_invalid")
			}
			for _, value := range headers.Values(canonical) {
				if err := writeHeader(name, value); err != nil {
					return err
				}
			}
			seen[strings.ToLower(canonical)] = true
		}
	}
	keys := make([]string, 0, len(headers))
	for key := range headers {
		if !seen[strings.ToLower(key)] {
			keys = append(keys, key)
		}
	}
	sort.Strings(keys)
	for _, key := range keys {
		for _, value := range headers.Values(key) {
			if err := writeHeader(key, value); err != nil {
				return err
			}
		}
	}
	if !seen["host"] {
		if err := writeHeader("Host", target.Host); err != nil {
			return err
		}
	}
	if len(body) > 0 && !seen["content-length"] {
		if err := writeHeader("Content-Length", strconv.Itoa(len(body))); err != nil {
			return err
		}
	}
	if _, err := io.WriteString(w, "\r\n"); err != nil {
		return errors.New("upstream_request_failed")
	}
	if _, err := w.Write(body); err != nil {
		return errors.New("upstream_request_failed")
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
	if timeout < 0 {
		return errors.New("timeout_invalid")
	}
	ctx, cancel := context.WithCancel(context.Background())
	if timeout > 0 {
		cancel()
		ctx, cancel = context.WithTimeout(context.Background(), timeout)
	}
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
	connectTimeout := 30 * time.Second
	if cfg.ConnectTimeoutMS > 0 {
		connectTimeout = time.Duration(cfg.ConnectTimeoutMS) * time.Millisecond
	}
	connectCtx, connectCancel := context.WithTimeout(ctx, connectTimeout)
	defer connectCancel()
	rawConn, err := dialRaw(connectCtx, target, cfg.ProxyURL, connectTimeout)
	if err != nil {
		connectDeadline, _ := connectCtx.Deadline()
		if connectCtx.Err() != nil || (!connectDeadline.IsZero() && !time.Now().Before(connectDeadline)) {
			return transportFailure(ctx, context.DeadlineExceeded, "upstream_connect_timeout", "upstream_connect_timeout")
		}
		return transportFailure(ctx, err, "upstream_connect_timeout", err.Error())
	}
	defer rawConn.Close()
	if deadline, ok := connectCtx.Deadline(); ok {
		rawConn.SetDeadline(deadline)
	}
	absoluteDeadline, _ := ctx.Deadline()
	conn := &idleDeadlineConn{Conn: rawConn, absolute: absoluteDeadline}
	tlsConn := utls.UClient(conn, &utls.Config{ServerName: target.Hostname(), RootCAs: roots, MinVersion: utls.VersionTLS12, MaxVersion: utls.VersionTLS13, InsecureSkipVerify: cfg.InsecureForTest}, utls.HelloCustom)
	if err := tlsConn.ApplyPreset(makeSpec(cfg.TLS, target.Hostname())); err != nil {
		return errors.New("tls_profile_apply_failed")
	}
	if err := tlsConn.HandshakeContext(connectCtx); err != nil {
		return transportFailure(ctx, err, "upstream_connect_timeout", "tls_handshake_failed")
	}
	connectCancel()
	headerDeadline := absoluteDeadline
	if cfg.HeaderTimeoutMS > 0 {
		if deadline := time.Now().Add(time.Duration(cfg.HeaderTimeoutMS) * time.Millisecond); headerDeadline.IsZero() || deadline.Before(headerDeadline) {
			headerDeadline = deadline
		}
	}
	rawConn.SetDeadline(headerDeadline)
	body, err := io.ReadAll(io.LimitReader(os.Stdin, 32*1024*1024+1))
	if err != nil || len(body) > 32*1024*1024 {
		return errors.New("request_body_invalid")
	}
	headers := make(http.Header)
	for key, value := range cfg.Headers {
		headers.Set(key, value)
	}
	if len(cfg.HeaderOrder) > 0 {
		if err := writeOrderedRequest(tlsConn, cfg.Method, target, headers, body, cfg.HeaderOrder); err != nil {
			return transportFailure(ctx, err, "upstream_header_timeout", err.Error())
		}
	} else {
		request := &http.Request{Method: cfg.Method, URL: target, Host: target.Host, Header: headers, Body: io.NopCloser(strings.NewReader(string(body))), ContentLength: int64(len(body))}
		if len(body) == 0 {
			request.Body = nil
			request.ContentLength = 0
		}
		if err := request.Write(tlsConn); err != nil {
			return transportFailure(ctx, err, "upstream_header_timeout", "upstream_request_failed")
		}
	}
	responseRequest := &http.Request{Method: cfg.Method}
	response, err := http.ReadResponse(bufio.NewReader(tlsConn), responseRequest)
	if err != nil {
		return transportFailure(ctx, err, "upstream_header_timeout", "upstream_response_failed")
	}
	defer response.Body.Close()
	conn.idle = time.Duration(cfg.IdleTimeoutMS) * time.Millisecond
	rawConn.SetReadDeadline(absoluteDeadline)
	rawConn.SetWriteDeadline(absoluteDeadline)
	if cfg.DecodeResponse {
		if err := decodeResponseBody(response); err != nil {
			return err
		}
	}
	if err := writeHTTPResponse(os.Stdout, response); err != nil {
		// A partial payload must terminate the helper with a nonzero code so
		// the Node stream consumer cannot mistake a truncated response for EOF.
		return transportFailure(ctx, err, "upstream_idle_timeout", "upstream_response_body_failed")
	}
	return nil
}

// Reset only the deadline for a pending network read. Time spent writing to a
// backpressured stdout is not upstream inactivity; the absolute cap still holds.
type idleDeadlineConn struct {
	net.Conn
	idle     time.Duration
	absolute time.Time
}

func (c *idleDeadlineConn) Read(p []byte) (int, error) {
	if c.idle > 0 {
		deadline := time.Now().Add(c.idle)
		if !c.absolute.IsZero() && c.absolute.Before(deadline) {
			deadline = c.absolute
		}
		if err := c.Conn.SetReadDeadline(deadline); err != nil {
			return 0, err
		}
	}
	return c.Conn.Read(p)
}

func transportFailure(ctx context.Context, err error, timeoutCode, fallback string) error {
	deadline, _ := ctx.Deadline()
	if ctx.Err() != nil || (!deadline.IsZero() && !time.Now().Before(deadline)) {
		return errors.New("upstream_total_timeout")
	}
	var networkError net.Error
	if errors.As(err, &networkError) && networkError.Timeout() {
		return errors.New(timeoutCode)
	}
	return errors.New(fallback)
}

func main() {
	if err := run(); err != nil {
		fmt.Fprintln(os.Stderr, err.Error())
		os.Exit(1)
	}
}
