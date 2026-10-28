package main

import (
	"bytes"
	"compress/gzip"
	"compress/lzw"
	"compress/zlib"
	"io"
	"net/http"
	"net/url"
	"strings"
	"testing"

	"github.com/andybalholm/brotli"
)

func encodeOAuthFixture(t *testing.T, encoding string, input []byte) []byte {
	t.Helper()
	var output bytes.Buffer
	var writer io.WriteCloser
	switch encoding {
	case "br":
		writer = brotli.NewWriter(&output)
	case "gzip":
		writer = gzip.NewWriter(&output)
	case "deflate":
		writer = zlib.NewWriter(&output)
	case "compress":
		writer = lzw.NewWriter(&output, lzw.MSB, 8)
	default:
		t.Fatalf("unsupported test encoding %q", encoding)
	}
	if _, err := writer.Write(input); err != nil {
		t.Fatal(err)
	}
	if err := writer.Close(); err != nil {
		t.Fatal(err)
	}
	return output.Bytes()
}

func TestWriteOrderedRequest(t *testing.T) {
	target, err := url.Parse("https://platform.claude.com/v1/oauth/token")
	if err != nil {
		t.Fatal(err)
	}
	var out strings.Builder
	headers := http.Header{
		"Accept":          []string{"application/json, text/plain, */*"},
		"Content-Type":    []string{"application/json"},
		"User-Agent":      []string{"axios/1.15.2"},
		"Accept-Encoding": []string{"gzip, compress, deflate, br"},
		"Connection":      []string{"close"},
	}
	body := []byte(`{"grant_type":"authorization_code"}`)
	order := []string{"Accept", "Content-Type", "User-Agent", "Content-Length", "Accept-Encoding", "Host", "Connection"}
	if err := writeOrderedRequest(&out, "POST", target, headers, body, order); err != nil {
		t.Fatal(err)
	}
	want := "POST /v1/oauth/token HTTP/1.1\r\n" +
		"Accept: application/json, text/plain, */*\r\n" +
		"Content-Type: application/json\r\n" +
		"User-Agent: axios/1.15.2\r\n" +
		"Content-Length: 35\r\n" +
		"Accept-Encoding: gzip, compress, deflate, br\r\n" +
		"Host: platform.claude.com\r\n" +
		"Connection: close\r\n\r\n" + string(body)
	if out.String() != want {
		t.Fatalf("wire request mismatch\n got: %q\nwant: %q", out.String(), want)
	}
}

func TestDecodeResponseBody(t *testing.T) {
	plain := []byte(`{"error":"invalid_grant"}`)
	for _, encoding := range []string{"br", "gzip", "deflate", "compress"} {
		t.Run(encoding, func(t *testing.T) {
			response := &http.Response{
				Header:        http.Header{"Content-Encoding": []string{encoding}, "Content-Length": []string{"999"}},
				Body:          io.NopCloser(bytes.NewReader(encodeOAuthFixture(t, encoding, plain))),
				ContentLength: 999,
			}
			if err := decodeResponseBody(response); err != nil {
				t.Fatal(err)
			}
			got, err := io.ReadAll(response.Body)
			if err != nil {
				t.Fatal(err)
			}
			if !bytes.Equal(got, plain) {
				t.Fatalf("decoded body = %q, want %q", got, plain)
			}
			if response.Header.Get("Content-Encoding") != "" || response.Header.Get("Content-Length") != "" {
				t.Fatalf("stale encoding headers remain: %v", response.Header)
			}
			if response.ContentLength != int64(len(plain)) {
				t.Fatalf("decoded content length = %d, want %d", response.ContentLength, len(plain))
			}
		})
	}
}

func TestDecodeResponseBodyLeavesIdentityUntouched(t *testing.T) {
	plain := []byte(`{"ok":true}`)
	response := &http.Response{
		Header: http.Header{"Content-Encoding": []string{"identity"}},
		Body:   io.NopCloser(bytes.NewReader(plain)),
	}
	if err := decodeResponseBody(response); err != nil {
		t.Fatal(err)
	}
	got, err := io.ReadAll(response.Body)
	if err != nil {
		t.Fatal(err)
	}
	if !bytes.Equal(got, plain) {
		t.Fatalf("body = %q, want %q", got, plain)
	}
}
