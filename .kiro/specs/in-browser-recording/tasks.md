# Implementation Plan: In-Browser Recording

## Overview

Add browser-based audio recording to the SpeechStats upload page. The implementation extends the backend to accept WebM, creates a `useAudioRecorder` hook for MediaRecorder logic, builds an `AudioRecorder` UI component, and modifies the upload page with a tab toggle between Upload and Record modes.

## Tasks

- [x] 1. Extend backend constants to support WebM audio
  - [x] 1.1 Add `audio/webm` to `ACCEPTED_MIME_TYPES`, add `.webm` to `FILE_EXTENSION_TO_MIME`, add `audio/webm` to `MIME_TO_FILE_EXTENSION`, and add `MAX_RECORDING_DURATION_SECONDS = 3600` in `src/constants/index.ts`
    - _Requirements: 9.1, 5.1, 4.1_
  - [ ]* 1.2 Write property test: WebM MIME type is accepted
    - **Property 7: Backend accepts WebM MIME type**
    - Verify `ACCEPTED_MIME_TYPES.includes('audio/webm')` holds true
    - **Validates: Requirements 9.1, 9.3**

- [x] 2. Implement `useAudioRecorder` hook
  - [x] 2.1 Create `src/hooks/useAudioRecorder.ts` with the state machine (`idle → requesting_permission → ready → recording → processing`), MediaRecorder lifecycle, permission handling, MIME type negotiation, elapsed timer, max duration enforcement, blob assembly, and filename generation
    - Implement `startRecording()` and `stopRecording()` functions
    - Handle errors: permission denied, no microphone, unsupported browser, stream interruption, MediaRecorder error
    - Auto-stop at `MAX_RECORDING_DURATION_SECONDS`
    - Generate filename as `recording-{timestamp}.webm` (or appropriate extension)
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 4.1, 4.2, 4.3, 5.1, 5.2, 5.3, 7.1, 7.2, 7.3_
  - [x] 2.2 Create `src/lib/formatTime.ts` utility that formats seconds as `MM:SS`
    - _Requirements: 3.5_
  - [ ]* 2.3 Write property test for timer formatting
    - **Property 1: Timer formats elapsed seconds as MM:SS**
    - For any integer in [0, 3600], `formatTime(s)` produces `MM:SS` where `parseInt(MM)*60 + parseInt(SS) === s`
    - **Validates: Requirements 3.5**
  - [ ]* 2.4 Write property test for filename pattern
    - **Property 5: Recording filename matches pattern**
    - For any timestamp value, generated filename matches `^recording-\d+\.\w+$`
    - **Validates: Requirements 6.2**
  - [ ]* 2.5 Write unit tests for `useAudioRecorder` hook
    - Test state transitions (idle → requesting_permission → ready → recording → processing → idle)
    - Test error handling paths (permission denied, no mic, unsupported browser, stream interruption)
    - Test max duration auto-stop behavior
    - _Requirements: 2.1, 2.2, 2.3, 3.1, 3.2, 3.3, 3.4, 4.1, 4.2, 7.1, 7.2, 7.3_

- [x] 3. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 4. Implement `AudioRecorder` UI component
  - [x] 4.1 Create `src/components/AudioRecorder.tsx` that renders start/stop button, pulsing red dot indicator, elapsed timer (MM:SS), max duration info, and error/permission messages
    - Use `useAudioRecorder` hook internally
    - Minimum 44x44px touch targets for mobile
    - Accessible button labels and ARIA attributes
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 4.3, 2.2, 2.3, 2.5, 7.1, 7.2, 7.3, 8.1, 8.3_
  - [ ]* 4.2 Write unit tests for `AudioRecorder` component
    - Test rendering in each state (idle, recording, error)
    - Test that start/stop buttons appear in correct states
    - Test error message display
    - _Requirements: 3.1, 3.3, 7.1, 7.2, 7.3_

- [x] 5. Modify upload page with tab toggle
  - [x] 5.1 Add tab toggle UI (`Upload` | `Record`) to `src/app/upload/page.tsx` with `activeTab` state defaulting to `'upload'`
    - Render `FileUploader` when upload tab is active, `AudioRecorder` when record tab is active
    - Tab toggle must be responsive and accessible (keyboard navigable, ARIA roles)
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 8.2_
  - [x] 5.2 Wire `AudioRecorder`'s `onRecordingComplete` callback to wrap the blob as a `File` and call the existing upload/analysis handler (same loading states, sessionStorage, navigation to results)
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_
  - [ ]* 5.3 Write unit tests for tab toggle behavior
    - Test default tab is Upload
    - Test switching tabs renders correct component
    - Test recording submission triggers same flow as file upload
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 6.1, 6.4_

- [x] 6. Final checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Property tests use `fast-check` (already in devDependencies)
- Unit tests use `vitest` (already configured)
- The existing `FileUploader` component and `/api/analyze` route logic remain unchanged aside from the constants update
- Each task references specific requirements for traceability
