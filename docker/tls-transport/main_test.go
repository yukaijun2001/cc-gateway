package main

import (
	"bufio"
	"crypto/ecdsa"
	"crypto/elliptic"
	"crypto/md5"
	"crypto/rand"
	"crypto/sha256"
	"crypto/tls"
	"crypto/x509"
	"crypto/x509/pkix"
	"encoding/binary"
	"encoding/hex"
	"fmt"
	"math/big"
	"net"
	"net/http"
	"slices"
	"strconv"
	"strings"
	"sync"
	"testing"
	"time"

	utls "github.com/refraction-networking/utls"
)

type recordingConn struct {
	net.Conn
	mu    sync.Mutex
	reads []byte
}

func (c *recordingConn) Read(p []byte) (int, error) {
	n, err := c.Conn.Read(p)
	if n > 0 {
		c.mu.Lock()
		c.reads = append(c.reads, p[:n]...)
		c.mu.Unlock()
	}
	return n, err
}

func (c *recordingConn) captured() []byte {
	c.mu.Lock()
	defer c.mu.Unlock()
	return append([]byte(nil), c.reads...)
}

func localCertificate(t *testing.T) tls.Certificate {
	t.Helper()
	key, err := ecdsa.GenerateKey(elliptic.P256(), rand.Reader)
	if err != nil {
		t.Fatal(err)
	}
	template := &x509.Certificate{SerialNumber: big.NewInt(1), Subject: pkix.Name{CommonName: "localhost"}, DNSNames: []string{"localhost"}, NotBefore: time.Now().Add(-time.Hour), NotAfter: time.Now().Add(time.Hour), KeyUsage: x509.KeyUsageDigitalSignature, ExtKeyUsage: []x509.ExtKeyUsage{x509.ExtKeyUsageServerAuth}}
	der, err := x509.CreateCertificate(rand.Reader, template, template, &key.PublicKey, key)
	if err != nil {
		t.Fatal(err)
	}
	return tls.Certificate{Certificate: [][]byte{der}, PrivateKey: key, Leaf: template}
}

func sampleProfile() profile {
	return profile{
		CipherSuites: []uint16{4865, 4866, 4867, 49195, 49199, 49196, 49200, 52393, 52392, 49161, 49171, 49162, 49172, 156, 157, 47, 53},
		Extensions:   []uint16{0, 23, 65281, 10, 11, 35, 16, 5, 13, 18, 51, 45, 43},
		Groups:       []uint16{4588, 29, 23, 24}, PointFormats: []uint8{0},
		SignatureAlgorithms: []uint16{1027, 2052, 1025, 1283, 2053, 1281, 2054, 1537, 513}, ALPN: []string{"http/1.1"},
		SupportedVersions: []uint16{772, 771}, KeyShareGroups: []uint16{4588, 29},
	}
}

type clientHello struct {
	legacyVersion uint16
	ciphers       []uint16
	extensions    []uint16
	groups        []uint16
	points        []uint8
	keyShares     []utls.KeyShare
	alpn          []string
	signatures    []uint16
	versions      []uint16
}

func parseClientHello(t *testing.T, records []byte) clientHello {
	t.Helper()
	if len(records) < 9 || records[0] != 22 || records[5] != 1 {
		t.Fatalf("first record isn't a ClientHello: %x", records[:min(len(records), 16)])
	}
	recordLen := int(binary.BigEndian.Uint16(records[3:5]))
	if len(records) < recordLen+5 {
		t.Fatalf("short captured ClientHello: got=%d need=%d", len(records), recordLen+5)
	}
	body := records[9 : 5+recordLen]
	ch := clientHello{legacyVersion: binary.BigEndian.Uint16(body[:2])}
	off := 34
	sidLen := int(body[off])
	off += 1 + sidLen
	cipherLen := int(binary.BigEndian.Uint16(body[off : off+2]))
	off += 2
	for i := 0; i < cipherLen; i += 2 {
		ch.ciphers = append(ch.ciphers, binary.BigEndian.Uint16(body[off+i:off+i+2]))
	}
	off += cipherLen
	compressionLen := int(body[off])
	off += 1 + compressionLen
	extLen := int(binary.BigEndian.Uint16(body[off : off+2]))
	off += 2
	extEnd := off + extLen
	for off < extEnd {
		id := binary.BigEndian.Uint16(body[off : off+2])
		size := int(binary.BigEndian.Uint16(body[off+2 : off+4]))
		data := body[off+4 : off+4+size]
		ch.extensions = append(ch.extensions, id)
		switch id {
		case 43:
			for i := 1; i < len(data); i += 2 {
				ch.versions = append(ch.versions, binary.BigEndian.Uint16(data[i:i+2]))
			}
		case 10:
			n := int(binary.BigEndian.Uint16(data[:2]))
			for i := 0; i < n; i += 2 {
				ch.groups = append(ch.groups, binary.BigEndian.Uint16(data[2+i:4+i]))
			}
		case 11:
			n := int(data[0])
			ch.points = append(ch.points, data[1:1+n]...)
		case 13:
			n := int(binary.BigEndian.Uint16(data[:2]))
			for i := 0; i < n; i += 2 {
				ch.signatures = append(ch.signatures, binary.BigEndian.Uint16(data[2+i:4+i]))
			}
		case 16:
			listLen := int(binary.BigEndian.Uint16(data[:2]))
			i := 2
			end := i + listLen
			for i < end {
				n := int(data[i])
				i++
				ch.alpn = append(ch.alpn, string(data[i:i+n]))
				i += n
			}
		case 51:
			n := int(binary.BigEndian.Uint16(data[:2]))
			i := 2
			end := i + n
			for i < end {
				group := binary.BigEndian.Uint16(data[i : i+2])
				k := int(binary.BigEndian.Uint16(data[i+2 : i+4]))
				i += 4
				ch.keyShares = append(ch.keyShares, utls.KeyShare{Group: utls.CurveID(group), Data: append([]byte(nil), data[i:i+k]...)})
				i += k
			}
		}
		off += 4 + size
	}
	return ch
}

func ja3(ch clientHello) string {
	filter := func(values []uint16) string {
		kept := make([]string, 0, len(values))
		for _, value := range values {
			if value&0x0f0f == 0x0a0a {
				continue
			}
			kept = append(kept, strconv.Itoa(int(value)))
		}
		return strings.Join(kept, "-")
	}
	extensions := make([]uint16, 0, len(ch.extensions))
	for _, id := range ch.extensions {
		if id&0x0f0f != 0x0a0a {
			extensions = append(extensions, id)
		}
	}
	points := make([]string, len(ch.points))
	for i, value := range ch.points {
		points[i] = strconv.Itoa(int(value))
	}
	groupIDs := make([]uint16, len(ch.groups))
	copy(groupIDs, ch.groups)
	ja3Text := strconv.Itoa(int(ch.legacyVersion)) + "," + filter(ch.ciphers) + "," + filter(extensions) + "," + filter(groupIDs) + "," + strings.Join(points, "-")
	sum := md5.Sum([]byte(ja3Text))
	return hex.EncodeToString(sum[:])
}

func TestCustomTLSClientHelloCapturedFromWire(t *testing.T) {
	profile := sampleProfile()
	listener, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	defer listener.Close()
	serverDone := make(chan *recordingConn, 1)
	go func() {
		raw, acceptErr := listener.Accept()
		if acceptErr != nil {
			return
		}
		recorder := &recordingConn{Conn: raw}
		serverDone <- recorder
		tlsConn := tls.Server(recorder, &tls.Config{Certificates: []tls.Certificate{localCertificate(t)}, MinVersion: tls.VersionTLS13, NextProtos: []string{"http/1.1"}})
		defer tlsConn.Close()
		if tlsConn.Handshake() != nil {
			return
		}
		request, err := http.ReadRequest(bufio.NewReader(tlsConn))
		if err != nil {
			return
		}
		request.Body.Close()
		_, _ = tlsConn.Write([]byte("HTTP/1.1 200 OK\r\nContent-Length: 2\r\nConnection: close\r\n\r\nok"))
	}()
	raw, err := net.DialTimeout("tcp", listener.Addr().String(), time.Second)
	if err != nil {
		t.Fatal(err)
	}
	conn := utls.UClient(raw, &utls.Config{ServerName: "localhost", InsecureSkipVerify: true, MinVersion: utls.VersionTLS12, MaxVersion: utls.VersionTLS13}, utls.HelloCustom)
	if err := conn.ApplyPreset(makeSpec(profile, "localhost")); err != nil {
		t.Fatal(err)
	}
	if err := conn.Handshake(); err != nil {
		t.Fatalf("uTLS handshake: %v", err)
	}
	if _, err := conn.Write([]byte("POST /messages HTTP/1.1\r\nHost: localhost\r\nContent-Length: 0\r\nConnection: close\r\n\r\n")); err != nil {
		t.Fatal(err)
	}
	response, err := http.ReadResponse(bufio.NewReader(conn), &http.Request{Method: http.MethodPost})
	if err != nil {
		t.Fatal(err)
	}
	if response.StatusCode != http.StatusOK {
		t.Fatalf("response=%s", response.Status)
	}
	conn.Close()
	recorder := <-serverDone
	ch := parseClientHello(t, recorder.captured())
	if got := ja3(ch); got != "1523504b38f0fae0d881d4b6554aac1b" {
		t.Fatalf("wire JA3 mismatch: got %s; string %s", got, ja3String(ch))
	}
	if got := ja4(ch); got != "t13d1713h1_5b57614c22b0_6a3d802a7139" {
		t.Fatalf("wire JA4 mismatch: got %s", got)
	}
	if !equalU16(ch.ciphers, profile.CipherSuites) {
		t.Fatalf("cipher order mismatch: %v", ch.ciphers)
	}
	if !equalU16(ch.extensions, profile.Extensions) {
		t.Fatalf("extension order mismatch: %v", ch.extensions)
	}
	if !equalU16(ch.groups, profile.Groups) {
		t.Fatalf("supported groups mismatch: %v", ch.groups)
	}
	if len(ch.points) != 1 || ch.points[0] != 0 {
		t.Fatalf("ec point formats mismatch: %v", ch.points)
	}
	if !equalStrings(ch.alpn, []string{"http/1.1"}) {
		t.Fatalf("alpn mismatch: %v", ch.alpn)
	}
	if len(ch.keyShares) != 2 || uint16(ch.keyShares[0].Group) != 4588 || len(ch.keyShares[0].Data) != 1216 || uint16(ch.keyShares[1].Group) != 29 || len(ch.keyShares[1].Data) != 32 {
		t.Fatalf("key share mismatch: groups/lengths=%v/%d,%v/%d", ch.keyShares[0].Group, len(ch.keyShares[0].Data), ch.keyShares[1].Group, len(ch.keyShares[1].Data))
	}
	t.Logf("wire evidence: JA3=%s JA4=%s JA3-string=%s total-captured-connection-bytes=%d ALPN=%v key-share-lengths=%d,%d", ja3(ch), ja4(ch), ja3String(ch), len(recorder.captured()), ch.alpn, len(ch.keyShares[0].Data), len(ch.keyShares[1].Data))
}

func ja4(ch clientHello) string {
	// FoxIO JA4 specification: the third segment hashes the extension list
	// and signature algorithms together. The user-supplied four-segment string
	// is retained as input metadata, not treated as a standard JA4 value.
	short := func(value string) string { sum := sha256.Sum256([]byte(value)); return hex.EncodeToString(sum[:])[:12] }
	withoutGrease := func(values []uint16) []uint16 {
		out := make([]uint16, 0, len(values))
		for _, value := range values {
			if value&0x0f0f != 0x0a0a {
				out = append(out, value)
			}
		}
		return out
	}
	hexList := func(values []uint16, sortValues bool) string {
		copyValues := append([]uint16(nil), values...)
		if sortValues {
			slices.Sort(copyValues)
		}
		parts := make([]string, len(copyValues))
		for i, value := range copyValues {
			parts[i] = fmt.Sprintf("%04x", value)
		}
		return strings.Join(parts, ",")
	}
	extensions := make([]uint16, 0, len(ch.extensions))
	allExtensions := withoutGrease(ch.extensions)
	ciphers := withoutGrease(ch.ciphers)
	for _, id := range allExtensions {
		if id != 0 && id != 16 {
			extensions = append(extensions, id)
		}
	}
	alpn := "00"
	if len(ch.alpn) > 0 && len(ch.alpn[0]) > 0 {
		first := ch.alpn[0]
		alphaNumeric := func(value byte) bool {
			return value >= '0' && value <= '9' || value >= 'a' && value <= 'z' || value >= 'A' && value <= 'Z'
		}
		if !alphaNumeric(first[0]) || !alphaNumeric(first[len(first)-1]) {
			first = hex.EncodeToString([]byte(first))
		}
		alpn = string(first[0]) + string(first[len(first)-1])
	}
	versionValue := ch.legacyVersion
	if versions := withoutGrease(ch.versions); len(versions) > 0 {
		versionValue = slices.Max(versions)
	}
	version := map[uint16]string{0x0304: "13", 0x0303: "12", 0x0302: "11", 0x0301: "10", 0x0300: "s3", 0x0002: "s2"}[versionValue]
	if version == "" {
		version = "00"
	}
	sni := "i"
	if slices.Contains(allExtensions, uint16(0)) {
		sni = "d"
	}
	cipherHash, extensionHash := "000000000000", "000000000000"
	if len(ciphers) > 0 {
		cipherHash = short(hexList(ciphers, true))
	}
	if len(extensions) > 0 {
		value := hexList(extensions, true)
		if signatures := withoutGrease(ch.signatures); len(signatures) > 0 {
			value += "_" + hexList(signatures, false)
		}
		extensionHash = short(value)
	}
	return fmt.Sprintf("t%s%s%02d%02d%s_%s_%s", version, sni, min(len(ciphers), 99), min(len(allExtensions), 99), alpn, cipherHash, extensionHash)
}

func ja3String(ch clientHello) string {
	groups := make([]uint16, len(ch.groups))
	copy(groups, ch.groups)
	filter := func(values []uint16) string {
		out := make([]string, 0, len(values))
		for _, value := range values {
			if value&0x0f0f == 0x0a0a {
				continue
			}
			out = append(out, strconv.Itoa(int(value)))
		}
		return strings.Join(out, "-")
	}
	points := make([]string, len(ch.points))
	for i, value := range ch.points {
		points[i] = strconv.Itoa(int(value))
	}
	extensions := make([]uint16, 0, len(ch.extensions))
	for _, id := range ch.extensions {
		if id&0x0f0f != 0x0a0a {
			extensions = append(extensions, id)
		}
	}
	return strconv.Itoa(int(ch.legacyVersion)) + "," + filter(ch.ciphers) + "," + filter(extensions) + "," + filter(groups) + "," + strings.Join(points, "-")
}

func equalU16(a, b []uint16) bool {
	if len(a) != len(b) {
		return false
	}
	for i := range a {
		if a[i] != b[i] {
			return false
		}
	}
	return true
}
func equalStrings(a, b []string) bool {
	if len(a) != len(b) {
		return false
	}
	for i := range a {
		if a[i] != b[i] {
			return false
		}
	}
	return true
}

func TestJA3HashReference(t *testing.T) {
	value := "771,4865-4866-4867-49195-49199-49196-49200-52393-52392-49161-49171-49162-49172-156-157-47-53,0-23-65281-10-11-35-16-5-13-18-51-45-43,4588-29-23-24,0"
	sum := md5.Sum([]byte(value))
	if hex.EncodeToString(sum[:]) != "1523504b38f0fae0d881d4b6554aac1b" {
		t.Fatal("fixture's supplied JA3 hash does not match its listed fields")
	}
}

func TestJA4PublishedReference(t *testing.T) {
	// Published FoxIO example, independent of the user-supplied profile.
	ch := clientHello{
		legacyVersion: 0x0303, versions: []uint16{0x0304, 0x0303},
		ciphers:    []uint16{0x1301, 0x1302, 0x1303, 0xc02b, 0xc02f, 0xc02c, 0xc030, 0xcca9, 0xcca8, 0xc013, 0xc014, 0x009c, 0x009d, 0x002f, 0x0035},
		extensions: []uint16{0x001b, 0x0000, 0x0033, 0x0010, 0x4469, 0x0017, 0x002d, 0x000d, 0x0005, 0x0023, 0x0012, 0x002b, 0xff01, 0x000b, 0x000a, 0x0015},
		signatures: []uint16{0x0403, 0x0804, 0x0401, 0x0503, 0x0805, 0x0501, 0x0806, 0x0601},
		alpn:       []string{"h2"},
	}
	const expected = "t13d1516h2_8daaf6152771_e5627efa2ab1"
	if got := ja4(ch); got != expected {
		t.Fatalf("JA4 reference mismatch: %s", got)
	}
	ch.ciphers = append(ch.ciphers, 0x0a0a)
	ch.extensions = append(ch.extensions, 0x1a1a)
	ch.versions = append(ch.versions, 0x2a2a)
	if got := ja4(ch); got != expected {
		t.Fatalf("JA4 GREASE filtering mismatch: %s", got)
	}
}
