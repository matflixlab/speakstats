# Design Document: In-Browser Recording

## Overview

This feature adds a browser-based audio recording capability to the existing SpeechStats upload page. Users can record speech directly from their microphone and submit it for analysis through the same `/api/analyze` pipeline used by file uploads. The implementation uses the Web MediaRecorder API to capture audio in WebM/Opus format (browser-native, no client-side transcoding), and the backend is extended to accept `audio/webm` as an additional MIME type.

The recording UI is integrated into the existing upload page via a tab toggle (Upload | Record). A custom React hook (`useAudioRecorder`) encapsulates all MediaRecorder logic, permission handling, and state management. The recording follows a state machine: `idle → requesting_permission → ready → recording → processing`. After recording stops, the audio blob is automatically submitted to the API using the same FormData approach as file uploads.

## Architecture

```mermaid
graph TD
    subgraph Browser ["Client (Browser)"]
        TP[Tab Toggle: Upload | Record]
        FU[FileUploader Component]
        AR[AudioRecorder Component]
        HK[useAudioRecorder Hook]
        MR[MediaRecorder API]
        MIC[Microphone Stream]
    end

    subgraph Server ["Next.js Server"]
        API["/api/analyze"]
        FF[ffmpeg: WebM → WAV]
        WC[whisper.cpp]
    end

    TP -->|Upload tab| FU
    TP -->|Record tab| AR
    AR --> HK
    HK --> MR
    MR --> MIC
    HK -->|Audio Blob via FormData| API
    FU -->|File via FormData| API
    API --> FF
    FF --> WC
```

### Integration with Existing System

The recording feature plugs into the existing architecture at two points:

1. **Frontend**: The upload page (`src/app/upload/page.tsx`) gains a tab toggle. The existing `FileUploader` component remains unchanged. A new `AudioRecorder` component handles the recording UI.
2. **Backend**: The `/api/analyze` route adds `audio/webm` to `ACCEPTED_MIME_TYPES` and `MIME_TO_FILE_EXTENSION`. No other backend changes are needed — ffmpeg already handles WebM → WAV conversion.

## Components and Interfaces

### Component 1: useAudioRecorder (Custom Hook)

**Purpose**: Encapsulates all MediaRecorder logic, microphone permissions, state machine, and timer.

```typescript
type RecordingState = 'idle' | 'requesting_permission' | 'ready' | 'recording' | 'processing';

interface UseAudioRecorderReturn {
  state: RecordingState;
  elapsedSeconds: number;
  error: string | null;
  startRecording: () => void;
  stopRecording: () => void;
}

function useAudioRecorder(options: {
  maxDurationSeconds: number;
  onRecordingComplete: (blob: Blob, filename: string) => void;
}): UseAudioRecorderReturn;
```

**State Machine**:

```mermaid
stateDiagram-v2
    [*] --> idle
    idle --> requesting_permission: startRecording()
    requesting_permission --> ready: permission granted
    requesting_permission --> idle: permission denied / error
    ready --> recording: MediaRecorder starts
    recording --> processing: stopRecording() / max duration reached
    processing --> idle: blob delivered via onRecordingComplete
    recording --> idle: error during recording
```

**Responsibilities**:
- Request microphone permission via `navigator.mediaDevices.getUserMedia`
- Detect MediaRecorder API support
- Negotiate MIME type (prefer `audio/webm;codecs=opus`, fall back)
- Manage MediaRecorder lifecycle (start, stop, ondataavailable, onerror)
- Track elapsed time via `setInterval`
- Enforce max duration (auto-stop at 60 minutes)
- Assemble chunks into a single Blob on stop
- Generate filename as `recording-{timestamp}.webm`
- Surface errors as user-friendly messages

### Component 2: AudioRecorder (UI Component)

**Purpose**: Renders the recording interface — start/stop button, timer, recording indicator, and error messages.

```typescript
interface AudioRecorderProps {
  onRecordingComplete: (blob: Blob, filename: string) => void;
  isProcessing: boolean;
}
```

**Responsibilities**:
- Render start button (idle/ready state) or stop button (recording state)
- Display pulsing red dot recording indicator during recording
- Display elapsed time in MM:SS format
- Display max duration info
- Show permission/error messages
- Minimum 44x44px touch targets for mobile

### Component 3: Upload Page (Modified)

**Purpose**: Extended to include tab toggle between Upload and Record modes.

**Changes**:
- Add `activeTab` state: `'upload' | 'record'`
- Render tab toggle UI above the content area
- Conditionally render `FileUploader` or `AudioRecorder` based on active tab
- Share the same `handleFileSelected` / submission logic for both paths
- The `AudioRecorder`'s `onRecordingComplete` callback wraps the blob in a `File` object and calls the same upload handler

### Component 4: Constants (Modified)

**Changes to `src/constants/index.ts`**:
- Add `'audio/webm'` to `ACCEPTED_MIME_TYPES`
- Add `'.webm': 'audio/webm'` to `FILE_EXTENSION_TO_MIME`
- Add `'audio/webm': '.webm'` to `MIME_TO_FILE_EXTENSION`
- Add `MAX_RECORDING_DURATION_SECONDS = 3600` (60 minutes)

## Data Models

### RecordingState (Client-side)

```typescript
type RecordingState = 'idle' | 'requesting_permission' | 'ready' | 'recording' | 'processing';
```

| State | Description |
|-------|-------------|
| `idle` | Initial state, no permission requested yet |
| `requesting_permission` | Browser permission dialog is showing |
| `ready` | Permission granted, MediaRecorder initialized, waiting for user to start |
| `recording` | Actively capturing audio |
| `processing` | Recording stopped, assembling blob and handing off |

### Audio Blob Metadata

```typescript
interface RecordingMetadata {
  filename: string;       // "recording-{timestamp}.webm"
  mimeType: string;       // "audio/webm;codecs=opus" or fallback
  durationSeconds: number; // elapsed recording time
  sizeBytes: number;      // blob size
}
```

### Backend MIME Type Extension

No new data models needed on the backend. The existing validation logic uses the `ACCEPTED_MIME_TYPES` array, which gains one new entry: `'audio/webm'`.

### FormData Submission (Same as File Upload)

```typescript
// Both file upload and recording use identical submission:
const formData = new FormData();
formData.append('file', blobOrFile, filename);
// POST to /api/analyze
```


## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Timer formats elapsed seconds as MM:SS

*For any* non-negative integer of elapsed seconds (0 to 3600), the timer formatting function shall produce a string matching the pattern `MM:SS` where MM is zero-padded minutes and SS is zero-padded seconds, and `MM * 60 + SS` equals the original input.

**Validates: Requirements 3.5**

### Property 2: Recording duration never exceeds maximum

*For any* recording session, the elapsed time in seconds shall never exceed `MAX_RECORDING_DURATION_SECONDS` (3600). When the elapsed time reaches the maximum, the recorder shall automatically stop and produce an Audio_Blob.

**Validates: Requirements 4.1, 4.2**

### Property 3: Audio Blob MIME type matches configured encoding

*For any* completed recording, the MIME type of the produced Audio_Blob shall equal the MIME type that was passed to the MediaRecorder constructor.

**Validates: Requirements 5.3**

### Property 4: Recording submission uses FormData with "file" field

*For any* completed recording blob, the submission to the Analyze_API shall use a FormData object with the blob appended under the field name `"file"`.

**Validates: Requirements 6.1**

### Property 5: Recording filename matches pattern

*For any* completed recording, the filename assigned to the Audio_Blob shall match the regex pattern `^recording-\d+\.\w+$` (specifically `recording-{timestamp}.{extension}` where extension matches the MIME type used).

**Validates: Requirements 6.2**

### Property 6: Error during recording resets to recoverable state

*For any* error event that occurs during an active recording (stream interruption, MediaRecorder error), the recorder state shall transition back to `idle` or `ready`, allowing the user to attempt a new recording without page reload.

**Validates: Requirements 7.1, 7.2, 7.3**

### Property 7: Backend accepts WebM MIME type

*For any* file submitted to `/api/analyze` with MIME type `audio/webm` and size under 100MB, the API shall not reject it with an `INVALID_FILE_TYPE` error.

**Validates: Requirements 9.1, 9.3**

## Error Handling

### Error Scenario 1: Microphone Permission Denied

**Condition**: User denies the browser permission prompt or has previously blocked microphone access.
**Detection**: `getUserMedia` rejects with `NotAllowedError`.
**Response**: Display message: "Microphone access is required to record. Please enable it in your browser settings."
**Recovery**: State remains `idle`. User can retry after changing browser permissions.

### Error Scenario 2: No Microphone Available

**Condition**: No audio input device is connected or available.
**Detection**: `getUserMedia` rejects with `NotFoundError` or `OverconstrainedError`.
**Response**: Display message: "No microphone detected. Please connect a microphone and try again."
**Recovery**: State remains `idle`. User can retry after connecting a device.

### Error Scenario 3: Browser Does Not Support MediaRecorder

**Condition**: Browser lacks MediaRecorder API (older browsers, some mobile browsers).
**Detection**: Check `typeof window.MediaRecorder === 'undefined'` on component mount.
**Response**: Display message: "Your browser does not support audio recording. Please use a modern browser like Chrome, Firefox, or Edge."
**Recovery**: Recording tab shows the error permanently. Upload tab remains functional.

### Error Scenario 4: Microphone Stream Interrupted

**Condition**: Microphone is disconnected or stream track ends during recording.
**Detection**: `MediaStreamTrack.onended` event fires during active recording.
**Response**: Stop recording, discard incomplete blob, display: "Recording interrupted. Your microphone was disconnected."
**Recovery**: State resets to `idle`. User can start a new recording.

### Error Scenario 5: MediaRecorder Error

**Condition**: MediaRecorder encounters an internal error during recording.
**Detection**: `MediaRecorder.onerror` event fires.
**Response**: Stop recording, display: "An error occurred during recording. Please try again."
**Recovery**: State resets to `idle`. User can start a new recording.

### Error Scenario 6: Recording Exceeds Size Limit

**Condition**: The recorded blob exceeds 100MB (unlikely for 60 min of WebM/Opus at ~64kbps ≈ ~29MB, but possible with high-bitrate fallback codecs).
**Response**: Client-side check after blob assembly. Display: "Recording is too large. Please record a shorter segment."
**Recovery**: State resets to `idle`. Blob is discarded.

### Error Scenario 7: API Submission Failure

**Condition**: Network error or server error when submitting the recording blob.
**Detection**: `fetch` rejects or returns non-2xx status.
**Response**: Display the error message from the API response (or generic network error message).
**Recovery**: State resets to `idle`. User can re-record or switch to file upload.

## Testing Strategy

### Unit Testing

- **Timer formatting**: Test `formatTime(seconds)` with specific values (0, 59, 60, 3599, 3600)
- **MIME type negotiation**: Test the fallback logic when `isTypeSupported` returns false for preferred types
- **Filename generation**: Test that generated filenames match the expected pattern
- **State transitions**: Test that the hook transitions correctly between states given various inputs
- **Error message mapping**: Test that different error types produce the correct user-facing messages

### Property-Based Testing

**Library**: fast-check (already in project devDependencies)

**Configuration**: Minimum 100 iterations per property test.

Each property test must be tagged with a comment:
```
// Feature: in-browser-recording, Property {N}: {title}
```

Properties to implement:
1. **Timer formatting round-trip**: For any seconds in [0, 3600], `parseTime(formatTime(s)) === s`
2. **Max duration invariant**: For any sequence of timer ticks, elapsed never exceeds MAX_RECORDING_DURATION_SECONDS
3. **Filename pattern**: For any timestamp value, generated filename matches the regex pattern
4. **MIME consistency**: For any supported MIME type string, the blob type matches what was configured
5. **WebM acceptance**: For any file with `audio/webm` type under 100MB, ACCEPTED_MIME_TYPES.includes(file.type) is true

### Integration Testing

- **Recording → Submission flow**: Mock MediaRecorder, verify FormData is constructed correctly with blob and filename
- **Tab switching**: Verify that switching tabs preserves/resets state appropriately
- **API error handling**: Mock fetch to return various error responses, verify UI displays them
- **Permission flow**: Mock getUserMedia to test grant/deny/error paths

### E2E Testing (Manual)

- Record on Chrome, Firefox, Safari (WebM support varies)
- Test on mobile devices (iOS Safari uses different codecs)
- Test microphone disconnect during recording
- Test 60-minute auto-stop (accelerated via timer mock in integration tests)
