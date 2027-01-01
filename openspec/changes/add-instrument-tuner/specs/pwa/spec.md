## Purpose

Defines installability and offline behavior so the tuner can be used like a native app on desktop, tablet and phone.

## ADDED Requirements

### Requirement: Installable
The system SHALL provide a web app manifest with name, short name, icons (including 192 px, 512 px and a maskable icon), standalone display, theme color and a start URL and scope that match the deployment base path.

#### Scenario: Install prompt eligibility
- **WHEN** the deployed site is audited in Chrome
- **THEN** it meets the installability criteria

#### Scenario: Correct scope on GitHub Pages
- **WHEN** the app is installed from `https://<user>.github.io/<repo>/`
- **THEN** it launches at that path in standalone mode

### Requirement: Offline use
The system SHALL cache all static assets needed to run after the first successful load, and pitch detection and tone generation SHALL work with no network.

#### Scenario: Offline reload
- **WHEN** the user has loaded the app once and then reloads with no network
- **THEN** the app loads and the tuner works

### Requirement: Update handling
The system SHALL detect a new version and tell the user that an update is available, applying it only when the user accepts, and SHALL NOT interrupt an active listening session.

#### Scenario: New version available
- **WHEN** a new service worker is installed while the app is open
- **THEN** an update notice is shown and the running session continues

#### Scenario: Accept update
- **WHEN** the user accepts the update
- **THEN** the app reloads on the new version

### Requirement: No data leaves the device
The system SHALL process audio locally and SHALL NOT send audio or usage data to any server.

#### Scenario: Network inspection
- **WHEN** the app runs while listening
- **THEN** no network requests carrying audio or user data are made
