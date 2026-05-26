# Requirements Document

## Introduction

This feature adds in-browser audio recording capability to the SpeechStats web app. Users can record speech directly from their microphone and analyze it using the same transcription and analysis pipeline as file uploads. The recording interface integrates into the existing upload page as a tab alongside the current file upload option.

## Glossary

- **Recorder**: The client-side component that captures audio from the user's microphone using the MediaRecorder API
- **Upload_Page**: The existing page at `/upload` that currently handles file uploads and will be extended with a recording tab
- **Analyze_API**: The existing POST `/api/analyze` endpoint that accepts multipart form data with a file field
- **Recording_Indicator**: A visual element that communicates the active recording state to the user (pulsing dot or similar)
- **Recording_Timer**: A display showing elapsed recording time in MM:SS format
- **Permission_Prompt**: The browser-native dialog requesting microphone access
- **Audio_Blob**: The recorded audio data stored as a Blob object in WebM/Opus or WAV format

## Requirements

### Requirement 1: Tab Navigation on Upload Page

**User Story:** As a user, I want to switch between uploading a file and recording audio, so that I can choose the most convenient input method.

#### Acceptance Criteria

1. THE Upload_Page SHALL display a toggle with two options: "Upload" and "Record"
2. WHEN the user selects the "Upload" tab, THE Upload_Page SHALL display the existing file upload interface
3. WHEN the user selects the "Record" tab, THE Upload_Page SHALL display the recording interface
4. THE Upload_Page SHALL default to the "Upload" tab on initial page load
5. THE Upload_Page SHALL render the tab toggle as responsive and accessible on viewports from 320px to 1440px wide

### Requirement 2: Microphone Permission Handling

**User Story:** As a user, I want clear feedback about microphone access, so that I understand what permissions are needed and how to resolve issues.

#### Acceptance Criteria

1. WHEN the user initiates recording for the first time, THE Recorder SHALL request microphone access via the browser Permission_Prompt
2. IF the user denies microphone permission, THEN THE Recorder SHALL display a message explaining that microphone access is required and how to enable it in browser settings
3. IF no microphone device is available, THEN THE Recorder SHALL display a message indicating that no microphone was detected
4. IF the microphone permission is granted, THEN THE Recorder SHALL enable the start recording button
5. WHEN the browser does not support the MediaRecorder API, THE Recorder SHALL display a message indicating the browser is not supported

### Requirement 3: Recording Controls

**User Story:** As a user, I want simple start and stop controls, so that I can record my speech with minimal friction.

#### Acceptance Criteria

1. THE Recorder SHALL display a start button when not actively recording
2. WHEN the user presses the start button, THE Recorder SHALL begin capturing audio from the microphone
3. WHILE recording is active, THE Recorder SHALL display a stop button in place of the start button
4. WHEN the user presses the stop button, THE Recorder SHALL stop capturing audio and produce an Audio_Blob
5. WHILE recording is active, THE Recorder SHALL display the Recording_Timer showing elapsed time in MM:SS format
6. WHILE recording is active, THE Recorder SHALL display the Recording_Indicator as a pulsing red dot

### Requirement 4: Recording Duration Limit

**User Story:** As a user, I want to know the maximum recording length, so that I do not lose my recording due to exceeding limits.

#### Acceptance Criteria

1. THE Recorder SHALL enforce a maximum recording duration of 60 minutes
2. WHEN the recording reaches 60 minutes, THE Recorder SHALL automatically stop recording and produce the Audio_Blob
3. WHILE recording is active, THE Recorder SHALL display the remaining time or indicate the maximum duration to the user

### Requirement 5: Audio Format

**User Story:** As a developer, I want the recording to use a browser-native format, so that no client-side transcoding is needed.

#### Acceptance Criteria

1. THE Recorder SHALL produce audio in WebM/Opus format when the browser supports it
2. IF the browser does not support WebM/Opus, THEN THE Recorder SHALL fall back to the first available supported MIME type from MediaRecorder
3. THE Recorder SHALL set the Audio_Blob MIME type to match the actual encoding used

### Requirement 6: Submit Recording for Analysis

**User Story:** As a user, I want my recording to be analyzed automatically after I stop recording, so that I get results without extra steps.

#### Acceptance Criteria

1. WHEN recording stops and an Audio_Blob is produced, THE Recorder SHALL send the Audio_Blob to the Analyze_API as multipart form data with the field name "file"
2. THE Recorder SHALL assign a filename to the Audio_Blob in the format "recording-{timestamp}.webm" (or appropriate extension for the format used)
3. WHILE the Analyze_API is processing, THE Upload_Page SHALL display the same loading and analyzing states used for file uploads
4. WHEN the Analyze_API returns a successful response, THE Upload_Page SHALL store the result in sessionStorage and navigate to the results page
5. IF the Analyze_API returns an error, THEN THE Upload_Page SHALL display the error message to the user

### Requirement 7: Error Handling During Recording

**User Story:** As a user, I want clear error messages if recording fails, so that I can understand what went wrong and try again.

#### Acceptance Criteria

1. IF the microphone stream is interrupted during recording, THEN THE Recorder SHALL stop recording, discard the incomplete Audio_Blob, and display an error message
2. IF the MediaRecorder encounters an error event during recording, THEN THE Recorder SHALL stop recording and display a descriptive error message
3. WHEN an error occurs during recording, THE Recorder SHALL reset to the initial ready state so the user can attempt recording again

### Requirement 8: Mobile Responsiveness

**User Story:** As a mobile user, I want the recording interface to work well on my device, so that I can record speech on the go.

#### Acceptance Criteria

1. THE Recorder SHALL render all controls at a minimum touch target size of 44x44 pixels on mobile viewports
2. THE Upload_Page SHALL maintain a single-column layout on viewports narrower than 640px
3. THE Recording_Timer and Recording_Indicator SHALL remain visible without scrolling during active recording on mobile viewports

### Requirement 9: Backend Compatibility

**User Story:** As a developer, I want the recording to work with the existing backend without modifications, so that the feature integrates seamlessly.

#### Acceptance Criteria

1. THE Analyze_API SHALL accept WebM audio files in addition to the currently supported formats (mp3, wav, m4a, mp4)
2. THE Analyze_API SHALL convert WebM audio to WAV via ffmpeg before sending to whisper.cpp (same as existing format conversion)
3. THE Analyze_API SHALL validate that WebM files do not exceed the existing 100MB size limit
