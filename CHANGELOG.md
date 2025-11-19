# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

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

