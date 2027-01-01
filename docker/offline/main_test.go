package main

import (
	"crypto/sha512"
	"encoding/base64"
	"io"
	"net/http"
	"strings"
	"testing"
)

func TestBundle(t *testing.T) {
	const url = "https://cdn.jsdelivr.net/gh/forbish/GlassKitPreset@v1.2.3/dist/glasskit-preset.css"
	page := func(css string) string {
		sum := sha512.Sum384([]byte(css))
		return `style-src 'self' ` + url + `"><link rel="stylesheet" href="` + url + `" integrity="sha384-` +
			base64.StdEncoding.EncodeToString(sum[:]) + `" crossorigin="anonymous" referrerpolicy="no-referrer" />`
	}
	body := "body{}"
	html := page(body)
	status := 200
	get := func(target string) (*http.Response, error) {
		if target != url {
			t.Fatal(target)
		}
		if status == 0 {
			return nil, io.ErrUnexpectedEOF
		}
		return &http.Response{StatusCode: status, Body: io.NopCloser(strings.NewReader(body))}, nil
	}
	index, css, err := bundle([]byte(html), get)
	if err != nil || string(css) != body || string(index) != `style-src 'self'"><link rel="stylesheet" href="./glasskit-preset.css" />` {
		t.Fatal(string(index), err)
	}
	oversized := strings.Repeat("a", (4<<20)+1)
	for _, tc := range []struct {
		name, html, body string
		status           int
		want             string
	}{
		{"altered", html, "changed", 200, "integrity"},
		{"floating", strings.ReplaceAll(html, "@v1.2.3", "@main"), body, 200, "pinned"},
		{"policy", strings.Replace(html, "@v1.2.3", "@v1.2.4", 1), body, 200, "pinned"},
		{"duplicate", html + html, body, 200, "pinned"},
		{"status", html, body, 503, "HTTP 503"},
		{"oversized", page(oversized), oversized, 200, "exceeds"},
		{"fetch", html, body, 0, io.ErrUnexpectedEOF.Error()},
	} {
		t.Run(tc.name, func(t *testing.T) {
			body, status = tc.body, tc.status
			if _, _, err := bundle([]byte(tc.html), get); err == nil || !strings.Contains(err.Error(), tc.want) {
				t.Fatalf("expected %q, got %v", tc.want, err)
			}
		})
	}
}
