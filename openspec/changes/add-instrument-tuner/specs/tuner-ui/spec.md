## Purpose

Defines the tuner screen: modes, string selection, indicator, in-tune feedback, and layout across device sizes.

## ADDED Requirements

### Requirement: Tuner modes
The system SHALL provide a Chromatic mode, which reports the nearest note, and an Instrument mode, which reports the offset from a target string of the selected tuning.

#### Scenario: Chromatic
- **WHEN** Chromatic mode is active and a 330 Hz tone is played
- **THEN** the display shows E4 and the cents offset from E4

#### Scenario: Instrument mode, auto target
- **WHEN** Instrument mode with automatic string selection is active and the user plays a string near D3
- **THEN** the D3 string is highlighted and the cents offset is shown relative to D3

#### Scenario: Instrument mode, manual target
- **WHEN** the user taps a string to select it manually
- **THEN** the offset is shown relative to that string regardless of which string is nearest, until the user returns to automatic selection

### Requirement: Tuning indicator
The system SHALL show the detected note name, octave, frequency in Hz, and a needle or bar indicating the cents offset between -50 and +50, with direction cues for tune up and tune down that do not rely on color alone.

#### Scenario: Flat
- **WHEN** the detected pitch is 20 cents below the target
- **THEN** the indicator is on the flat side and a "tune up" cue is shown

#### Scenario: Out of indicator range
- **WHEN** the offset exceeds ±50 cents
- **THEN** the indicator is pinned at the corresponding end

### Requirement: In-tune feedback
The system SHALL show an in-tune state when the offset stays within ±5 cents for at least 500 ms, and SHALL leave the state when the offset exceeds ±5 cents.

#### Scenario: Reaches in tune
- **WHEN** the offset stays within ±5 cents for 500 ms
- **THEN** the in-tune state is shown with a visual and textual cue

#### Scenario: Brief pass-through
- **WHEN** the offset is within ±5 cents for less than 500 ms
- **THEN** the in-tune state is not shown

#### Scenario: Drifts out
- **WHEN** the in-tune state is shown and the offset exceeds ±5 cents
- **THEN** the in-tune state is cleared

### Requirement: Responsive layout
The system SHALL be usable on phone, tablet and desktop viewports in portrait and landscape without horizontal scrolling, with touch targets of at least 44 px.

#### Scenario: Phone portrait
- **WHEN** the viewport is 360 px wide
- **THEN** all controls are reachable without horizontal scrolling

#### Scenario: Tablet landscape
- **WHEN** the viewport is 1024 px wide and 768 px high
- **THEN** the indicator and string list are visible without vertical scrolling

### Requirement: Accessibility basics
The system SHALL expose controls with accessible names, keyboard operation on desktop, and a live text readout of the current note and cents offset.

#### Scenario: Keyboard
- **WHEN** a desktop user navigates with the keyboard
- **THEN** Start/Stop, mode, instrument, tuning and string controls are focusable and operable

### Requirement: Screen stays awake while listening
The system SHALL request a screen wake lock while listening where the browser supports it, and SHALL work normally where it does not.

#### Scenario: Supported
- **WHEN** listening starts in a browser that supports wake lock
- **THEN** the screen is kept awake until listening stops

#### Scenario: Unsupported
- **WHEN** the browser does not support wake lock
- **THEN** listening works with no error shown
