# Changelog

## [Unreleased]

## [1.5.0]

- Choose a hexadecimal length and save it independently of other settings.
- Switch between standard and URL-safe Base64 without changing the byte count. Existing Base64url preferences carry over.
- Find PINs under Numeric and choose a wrapper for UUID / GUID values.
- Updated the glass panels, dropdowns and purple controls in both themes, with opaque fallbacks for reduced transparency.

## [1.4.1]

- Added an iridescent lock icon with a glass background that follows the selected theme.

## [1.4.0]

- Renamed Passnip to NeverKnown. The site is now at [neverknown.forb.sh](https://neverknown.forb.sh/) and the container image is available at `ghcr.io/forbish/neverknown`.

## [1.3.1]

- Updated the light and dark backgrounds for desktop and mobile.
- Matched the Password heading to the Settings heading.
- Included build provenance for both amd64 and arm64 container images.

## [1.3.0]

- Added Off, Common, and Full symbol modes. Common is the default, and existing saved symbol settings carry forward.
- Added optional UUID wrapping and clarified the symbol controls and preview images.
- Fixed length entry so exponent notation, signs, and decimal separators are rejected.

[Unreleased]: https://github.com/forbish/neverknown/compare/v1.4.0...HEAD
[1.4.0]: https://github.com/forbish/neverknown/compare/v1.3.1...v1.4.0
[1.3.1]: https://github.com/forbish/neverknown/compare/v1.3.0...v1.3.1
[1.3.0]: https://github.com/forbish/neverknown/compare/v1.2.0...v1.3.0

See [earlier releases](https://github.com/forbish/neverknown/releases) for previous versions.
