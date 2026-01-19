# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [2.0.0] - 2024-11-19

### Breaking Changes

- **Updated to support Payload CMS v3.72.0+**
- **Dropped support for Payload CMS v2.x** (use v1.x for Payload v2)
- Updated peerDependencies to require `payload: ^3.72.0`
- Added support for React 19 (`react: ^18.0.0 || ^19.0.0`)

### Changed

- Updated imports from `payload/config` and `payload/types` to `payload`
- Modernized type imports to match Payload v3 API

### Migration Guide

If you're using Payload v2, stay on v1.x of this plugin:

```bash
npm install payload-workos-oauth@^1.0.0
```

If you're using Payload v3, upgrade to v2.x:

```bash
npm install payload-workos-oauth@^2.0.0
```

## [1.1.0] - 2024-11-19

### Added

- `hideDefaultLogin` option to hide the default email/password login form
- `WorkOSButtonSimple` component - OAuth button without "OR" divider
- Documentation for the new `hideDefaultLogin` feature in README
- CHANGELOG.md to track version history

### Changed

- Plugin now conditionally renders different button components based on `hideDefaultLogin` setting
- When `hideDefaultLogin` is enabled, the default login form is hidden via CSS

## [1.0.1] - 2024-11-19

### Initial Release

- WorkOS OAuth integration for Payload CMS
- Google OAuth login button for Payload admin panel
- Customizable button label and authorization paths
- Custom button component support
- Server-side OAuth flow handling
- Automatic user creation and authentication
