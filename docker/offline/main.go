// Package main bundles the stylesheet for installations without Internet access.
package main

import (
	"bytes"
	"crypto/sha512"
	"encoding/base64"
	"errors"
	"fmt"
	"io"
	"log"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"time"
)

var link = regexp.MustCompile(`<link\s+rel="stylesheet"\s+href="(https://cdn\.jsdelivr\.net/gh/forbish/GlassKitPreset@v[0-9]+\.[0-9]+\.[0-9]+/dist/glasskit-preset\.css)"\s+integrity="sha384-([A-Za-z0-9+/]{64})"\s+crossorigin="anonymous"\s+referrerpolicy="no-referrer"\s*/>`)

func bundle(html []byte, get func(string) (*http.Response, error)) ([]byte, []byte, error) {
	match := link.FindSubmatch(html)
	if match == nil || bytes.Count(html, []byte("glasskit-preset.css")) != 2 || !bytes.Contains(html, []byte("style-src 'self' "+string(match[1])+`"`)) {
		return nil, nil, errors.New("expected one pinned GlassKitPreset stylesheet")
	}
	response, err := get(string(match[1]))
	if err != nil {
		return nil, nil, err
	}
	defer response.Body.Close()
	if response.StatusCode != http.StatusOK {
		return nil, nil, fmt.Errorf("GlassKitPreset download returned HTTP %d", response.StatusCode)
	}
	const limit = 4 << 20
	css, err := io.ReadAll(io.LimitReader(response.Body, limit+1))
	if err != nil {
		return nil, nil, err
	}
	if len(css) > limit {
		return nil, nil, fmt.Errorf("GlassKitPreset stylesheet exceeds %d bytes", limit)
	}
	sum := sha512.Sum384(css)
	if base64.StdEncoding.EncodeToString(sum[:]) != string(match[2]) {
		return nil, nil, errors.New("GlassKitPreset stylesheet integrity mismatch")
	}
	html = bytes.Replace(html, match[0], []byte(`<link rel="stylesheet" href="./glasskit-preset.css" />`), 1)
	return bytes.Replace(html, []byte(" "+string(match[1])), nil, 1), css, nil
}

func main() {
	dir := os.Args[1]
	index := filepath.Join(dir, "index.html")
	html, err := os.ReadFile(index)
	if err != nil {
		log.Fatal(err)
	}
	client := http.Client{Timeout: 30 * time.Second, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}
	html, css, err := bundle(html, client.Get)
	if err != nil {
		log.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(dir, "glasskit-preset.css"), css, 0644); err != nil {
		log.Fatal(err)
	}
	if err := os.WriteFile(index, html, 0644); err != nil {
		log.Fatal(err)
	}
}
