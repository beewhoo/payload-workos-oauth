# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [2.0.0] - 2026-01-19

### 🚨 BREAKING CHANGES

This version is a **complete rewrite** for Payload CMS v3 compatibility. The plugin now uses Payload v3's component system.

#### What Changed

1. **Manual Component Registration Required** - You must now add the `BeforeLogin` component to your Payload config
2. **Import Map Generation Required** - You must run `npm run generate:importmap` after installation
3. **Plugin Options Simplified** - Removed `buttonLabel`, `hideDefaultLogin`, and `components.Button` options
4. **Component Props** - Button customization now done via component props instead of plugin options

#### Migration Guide

**Before (v1.x):**

```typescript
plugins: [
  workosOAuthPlugin({
    clientID: process.env.WORKOS_CLIENT_ID!,
    clientSecret: process.env.WORKOS_API_KEY!,
    callbackURL: `${process.env.PAYLOAD_PUBLIC_SERVER_URL}/workos-oauth/callback`,
    buttonLabel: "Sign in with Google",
    hideDefaultLogin: false,
  }),
];
```

**After (v2.0):**

```typescript
admin: {
  components: {
    beforeLogin: ["payload-workos-oauth/BeforeLogin"],
  },
},
plugins: [
  workosOAuthPlugin({
    clientID: process.env.WORKOS_CLIENT_ID!,
    clientSecret: process.env.WORKOS_API_KEY!,
    callbackURL: `${process.env.PAYLOAD_PUBLIC_SERVER_URL}/workos-oauth/callback`,
  }),
]
```

**Then run:**

```bash
npm run generate:importmap
```

### Added

- ✨ New `BeforeLogin` component for Payload v3
- ✨ Component props: `authorizePath`, `buttonLabel`, `showDivider`
- ✨ Export `BeforeLoginProps` type for TypeScript users
- 📚 Comprehensive documentation with Payload v3 examples
- 📦 Package exports for `./BeforeLogin` path

### Changed

- 🔄 Plugin now only handles server-side OAuth endpoints (no client-side logic)
- 🔄 Users must manually add `BeforeLogin` component to their config
- 🔄 Converted all `require()` to dynamic `import()` for ESM compatibility
- 🔄 Updated handler signatures to use Web API (`Request`/`Response`) instead of Express
- 🔄 Updated to Payload v3.72.0+ peer dependency

### Removed

- ❌ Removed `buttonLabel` option from plugin (now a component prop)
- ❌ Removed `hideDefaultLogin` option from plugin (use `showDivider={false}` on component)
- ❌ Removed `components.Button` option from plugin (create custom component instead)
- ❌ Removed automatic component injection (not supported in Payload v3)

### Fixed

- 🐛 Fixed TypeScript errors with Payload v3 endpoint handler signatures
- 🐛 Fixed ESM compatibility issues with server-side imports
- 🐛 Replaced deprecated Payload internal utilities with inline implementations
- 🐛 Fixed cookie setting to use `Set-Cookie` header instead of Express `res.cookie()`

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
