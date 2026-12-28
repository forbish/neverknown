<p align="center">
  <img src="docs/social-preview.png" alt="" height="320" />
</p>

# NeverKnown

You weren't going to remember it anyway. Generate a long, random password, paste it where it's needed and let your password manager take it from there.

![NeverKnown](docs/screenshot.webp)

```sh
docker run -d --name neverknown --read-only --cap-drop ALL --security-opt no-new-privileges \
  -p 127.0.0.1:8080:8080 ghcr.io/forbish/neverknown
```

[Development and releases](DEVELOPERS.md)
