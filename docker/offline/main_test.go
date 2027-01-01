package main

import (
	"bytes"
	"crypto/sha512"
	"encoding/base64"
	"io"
	"net/http"
	"strings"
	"testing"
)

func TestBundle(t *testing.T) {
	const url = "https://cdn.jsdelivr.net/gh/forbish/GlassKitPreset@v1.2.3/dist/glasskit-preset.css"
	sum := sha512.Sum384([]byte("body{}"))
	html := []byte(`style-src 'self' ` + url + `"><link rel="stylesheet" href="` + url + `" integrity="sha384-` +
		base64.StdEncoding.EncodeToString(sum[:]) + `" crossorigin="anonymous" referrerpolicy="no-referrer" />`)
	body := "body{}"
	get := func(target string) (*http.Response, error) {
		if target != url {
			t.Fatal(target)
		}
		return &http.Response{StatusCode: 200, Body: io.NopCloser(strings.NewReader(body))}, nil
	}
	index, css, err := bundle(html, get)
	if err != nil || string(css) != body || string(index) != `style-src 'self'"><link rel="stylesheet" href="./glasskit-preset.css" />` {
		t.Fatal(string(index), err)
	}
	body = "changed"
	if _, _, err := bundle(html, get); err == nil {
		t.Fatal("accepted altered CSS")
	}
	if _, _, err := bundle(bytes.ReplaceAll(html, []byte("@v1.2.3"), []byte("@main")), get); err == nil {
		t.Fatal("accepted floating URL")
	}
}
