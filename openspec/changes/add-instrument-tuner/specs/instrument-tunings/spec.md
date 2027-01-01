## Purpose

Defines the built-in instruments and tunings, custom tunings, and how they are stored on the user's device.

## ADDED Requirements

### Requirement: Built-in instruments and tunings
The system SHALL provide the following built-in instruments and tunings, strings listed in playing order:

- Violin: Standard G3 D4 A4 E5
- Viola: Standard C3 G3 D4 A4
- Cello: Standard C2 G2 D3 A3
- Guitar: Standard E2 A2 D3 G3 B3 E4; Drop D D2 A2 D3 G3 B3 E4; DADGAD D2 A2 D3 G3 A3 D4; Open G D2 G2 D3 G3 B3 D4; Half-step down Eb2 Ab2 Db3 Gb3 Bb3 Eb4
- Ukulele: Standard G4 C4 E4 A4; Baritone D3 G3 B3 E4

#### Scenario: Instrument list
- **WHEN** the user opens the instrument selector
- **THEN** Violin, Viola, Cello, Guitar and Ukulele are listed

#### Scenario: Guitar tunings
- **WHEN** the user selects Guitar
- **THEN** Standard, Drop D, DADGAD, Open G and Half-step down are offered

#### Scenario: Ukulele re-entrant order
- **WHEN** the user selects Ukulele Standard
- **THEN** strings are displayed in the order G4 C4 E4 A4 even though G4 is higher than C4

### Requirement: Custom tuning
The system SHALL let the user create a custom tuning for a selected instrument by setting the pitch of each string (note name and octave), and SHALL keep the instrument's string count.

#### Scenario: Create custom tuning
- **WHEN** the user edits a Guitar tuning to set string 6 to C2 and saves it with a name
- **THEN** the tuning appears in the Guitar tuning list and can be selected

#### Scenario: Unordered strings allowed
- **WHEN** the user sets strings in a non-ascending order
- **THEN** the system accepts and displays them in the entered order

#### Scenario: Invalid pitch
- **WHEN** the user enters a pitch outside the supported range of 16 Hz to 4200 Hz
- **THEN** the system rejects the value and shows a validation message

### Requirement: Custom tuning management
The system SHALL let the user rename and delete custom tunings and SHALL NOT allow built-in tunings to be modified or deleted.

#### Scenario: Delete custom tuning
- **WHEN** the user deletes a custom tuning that is currently selected
- **THEN** the system removes it and selects the instrument's Standard tuning

#### Scenario: Built-in protected
- **WHEN** the user views a built-in tuning
- **THEN** rename and delete actions are not available, and a copy-as-custom action is offered

### Requirement: Persistence
The system SHALL persist custom tunings, the last selected instrument and tuning, and the reference pitch in local storage on the device, with a schema version.

#### Scenario: Reload
- **WHEN** the user reloads the app after selecting Guitar Drop D
- **THEN** Guitar Drop D is selected again

#### Scenario: Corrupt storage
- **WHEN** stored data cannot be parsed or has an unknown schema version
- **THEN** the system falls back to defaults without crashing and does not overwrite the unreadable data until the user saves a change

#### Scenario: Storage unavailable
- **WHEN** local storage is unavailable
- **THEN** the app works with in-memory state for the session

### Requirement: Nearest string detection
In instrument mode with automatic string selection, the system SHALL select the string of the current tuning whose pitch is nearest to the detected frequency measured in cents, and SHALL avoid switching target on brief fluctuations.

#### Scenario: Nearest string
- **WHEN** the detected pitch is 112 Hz with Guitar Standard selected
- **THEN** the target string is A2 (110 Hz)

#### Scenario: Boundary stability
- **WHEN** the detected pitch oscillates around the midpoint of two strings for less than the switching delay
- **THEN** the target string does not change
