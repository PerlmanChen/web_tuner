## Purpose

Defines how the app is built and published to GitHub Pages and which quality gates apply before publishing.

## ADDED Requirements

### Requirement: Static build for GitHub Pages
The system SHALL produce a static client-only bundle whose asset URLs, manifest and service worker scope work under the repository sub-path on GitHub Pages.

#### Scenario: Sub-path assets
- **WHEN** the site is served from `/<repo>/`
- **THEN** all scripts, styles, icons and the manifest load without 404

#### Scenario: No server dependency
- **WHEN** the bundle is served by any static file host
- **THEN** the app works without server-side rendering or rewrites

### Requirement: Automated deployment
The system SHALL deploy to GitHub Pages through a GitHub Actions workflow on pushes to the default branch, after install, lint, typecheck and tests pass.

#### Scenario: Green pipeline
- **WHEN** a commit lands on the default branch and all checks pass
- **THEN** the site is published

#### Scenario: Failing checks
- **WHEN** lint, typecheck or tests fail
- **THEN** nothing is published

### Requirement: Supply-chain check
The system SHALL generate an SBOM in CI and fail when it contains a component from the China-origin blocklist, except for the explicitly approved Vite ecosystem packages.

#### Scenario: Blocklisted dependency
- **WHEN** a dependency on the blocklist is added
- **THEN** the CI job fails

#### Scenario: Approved exception
- **WHEN** the SBOM contains `vite`, `vite-plugin-pwa` or `vitest`
- **THEN** the check does not fail because of them
