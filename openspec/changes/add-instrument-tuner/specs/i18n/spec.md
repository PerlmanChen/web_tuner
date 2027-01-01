## Purpose

Defines language support so the app is usable in English (default) and Traditional Chinese.

## ADDED Requirements

### Requirement: Supported languages
The system SHALL support English (`en`) and Traditional Chinese (`zh-Hant`), with English as the default and fallback language.

#### Scenario: Default
- **WHEN** the browser language is neither English nor Chinese
- **THEN** the UI is shown in English

#### Scenario: Chinese browser
- **WHEN** the browser language is `zh-TW`, `zh-HK` or `zh-Hant`
- **THEN** the UI is shown in Traditional Chinese on first visit

#### Scenario: Simplified Chinese browser
- **WHEN** the browser language is `zh-CN`
- **THEN** the UI is shown in English

### Requirement: Manual language switch
The system SHALL let the user switch language at any time without reloading and SHALL remember the choice on the device.

#### Scenario: Switch
- **WHEN** the user selects Traditional Chinese
- **THEN** all UI text changes immediately and persists after reload

### Requirement: Complete translations
The system SHALL translate all user-facing text, including instrument and built-in tuning names, errors, and the update notice, and SHALL keep note names (e.g. E2, C#3) language-independent. User-entered custom tuning names SHALL NOT be translated.

#### Scenario: Missing key
- **WHEN** a translation key is missing in Traditional Chinese
- **THEN** the English text is shown

#### Scenario: Key parity
- **WHEN** the test suite runs
- **THEN** it fails if the English and Traditional Chinese catalogs have different keys

### Requirement: Document language
The system SHALL keep the `lang` attribute of the document in sync with the active language.

#### Scenario: Language changes
- **WHEN** the active language changes to Traditional Chinese
- **THEN** `<html lang>` is `zh-Hant`
