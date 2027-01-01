## Purpose

Defines the tuning-fork style reference tone and the adjustable reference pitch used by the tuner and the tone generator.

## ADDED Requirements

### Requirement: Tuning-fork tone
The system SHALL play a continuous sine tone for a note chosen by name and octave, independent of the selected instrument and tuning, with a default of A4.

#### Scenario: Default tone
- **WHEN** the user presses Play without choosing a note
- **THEN** a tone at the A4 frequency of the current reference pitch is played

#### Scenario: Choose any note
- **WHEN** the user selects C#3 and presses Play
- **THEN** a tone at the C#3 frequency (relative to the reference pitch) is played

#### Scenario: Stop
- **WHEN** the user presses Stop
- **THEN** the tone ends

### Requirement: Click-free start and stop
The system SHALL fade the tone in and out over roughly 20 ms to avoid audible clicks.

#### Scenario: Start and stop
- **WHEN** the tone starts or stops
- **THEN** the gain ramps rather than jumping

### Requirement: Reference pitch setting
The system SHALL let the user set the reference pitch for A4 between 415 Hz and 466 Hz in 1 Hz steps, default 440 Hz, and SHALL apply it to both detection and the tone generator.

#### Scenario: Change reference
- **WHEN** the user sets A4 to 432 Hz
- **THEN** the tone for A4 is 432 Hz and detected 432 Hz is reported as A4 with 0 cents

#### Scenario: Out of range
- **WHEN** the user enters 400 Hz
- **THEN** the value is rejected or clamped to 415 Hz and the user is informed

#### Scenario: Reset
- **WHEN** the user presses Reset
- **THEN** the reference pitch returns to 440 Hz

### Requirement: Tone playback on user gesture
The system SHALL start audio output only from a user action, so that it works under mobile autoplay restrictions.

#### Scenario: iOS Safari
- **WHEN** the user taps Play on iOS Safari
- **THEN** the tone is audible
