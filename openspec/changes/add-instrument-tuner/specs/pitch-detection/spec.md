## Purpose

Defines how the app captures microphone audio and turns it into a stable note name and cents offset that the tuner can display.

## ADDED Requirements

### Requirement: Microphone capture on user gesture
The system SHALL start microphone capture only after an explicit user action (a Start control) and SHALL request audio without echo cancellation, noise suppression or automatic gain control.

#### Scenario: Start requested
- **WHEN** the user activates the Start control and grants microphone permission
- **THEN** the system begins pitch detection and shows a listening state

#### Scenario: Permission denied
- **WHEN** the user denies microphone permission
- **THEN** the system shows a localized error explaining that microphone access is required and offers a retry

#### Scenario: No microphone available
- **WHEN** no audio input device is available
- **THEN** the system shows a localized error and does not enter the listening state

#### Scenario: No autostart
- **WHEN** the app loads
- **THEN** the system does not request microphone access until the user acts

### Requirement: Pitch estimation accuracy
The system SHALL estimate the fundamental frequency of a monophonic signal within ±1 cent for stable tones between the lowest supported frequency and 2000 Hz, and SHALL NOT report an octave error for signals whose fundamental is weaker than the second harmonic.

#### Scenario: Pure tone
- **WHEN** the input is a stable sine wave at 440 Hz
- **THEN** the detected frequency is within ±1 cent of 440 Hz

#### Scenario: Harmonic-rich tone with weak fundamental
- **WHEN** the input is a sawtooth-like signal at 196 Hz whose fundamental amplitude is lower than its second harmonic
- **THEN** the detected frequency is within ±5 cents of 196 Hz and not 392 Hz

#### Scenario: Low string range
- **WHEN** the input is a stable 65.41 Hz tone (C2)
- **THEN** the detected frequency is within ±1 cent of 65.41 Hz

### Requirement: Silence and noise handling
The system SHALL report no pitch when the signal level is below a noise threshold or the detection confidence is low.

#### Scenario: Silence
- **WHEN** the input level is below the threshold
- **THEN** no note or cents value is reported and the display shows an idle state

#### Scenario: Unpitched noise
- **WHEN** the input is broadband noise
- **THEN** no note or cents value is reported

### Requirement: Frequency to note conversion
The system SHALL convert a detected frequency to the nearest equal-tempered note name with octave and a signed cents offset, relative to the current reference pitch (default A4 = 440 Hz).

#### Scenario: On pitch
- **WHEN** the detected frequency is 440 Hz with reference A4 = 440 Hz
- **THEN** the system reports A4 with 0 cents

#### Scenario: Sharp
- **WHEN** the detected frequency is 5 cents above A4
- **THEN** the system reports A4 with +5 cents

#### Scenario: Custom reference pitch
- **WHEN** the reference pitch is 415 Hz and the detected frequency is 415 Hz
- **THEN** the system reports A4 with 0 cents

### Requirement: Display smoothing
The system SHALL smooth the reported cents offset so that steady input does not make the indicator jitter by more than 2 cents.

#### Scenario: Steady tone with small fluctuations
- **WHEN** successive estimates vary by less than ±3 cents around a stable pitch
- **THEN** the displayed cents offset varies by no more than 2 cents

### Requirement: Detection range follows tuning
The system SHALL limit the detectable frequency range to the lowest string of the selected tuning minus a margin of a few semitones, and SHALL widen it for lower custom tunings.

#### Scenario: Custom low tuning
- **WHEN** a custom tuning contains a string lower than C2
- **THEN** the system still detects that string's pitch

### Requirement: Pause during reference tone
The system SHALL suspend pitch detection while the reference tone is playing.

#### Scenario: Tone playing
- **WHEN** the reference tone is started while detection is active
- **THEN** detection is suspended and resumes when the tone stops
