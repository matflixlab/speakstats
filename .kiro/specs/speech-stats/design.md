# Design Document: SpeechStats

## Overview

SpeechStats is a web MVP that allows users to upload audio or video files (mp3, wav, m4a, mp4) and receive transcript-based analytics including word frequency counts, top keywords, and filler word detection. The application uses Next.js App Router with TypeScript, leverages a locally-hosted whisper.cpp server for transcription, stores files on the local filesystem, and presents results through a clean, mobile-responsive UI with statistics cards.

The architecture follows a simple three-page flow (Landing → Upload → Results) with server-side processing handled by Next.js API routes. whisper.cpp runs as a local HTTP server (via `--server` flag), and the Next.js API route calls it over localhost. Both services are bundled via Docker Compose for a single-command local dev experience. The system is designed for rapid MVP development while remaining modular enough to extend with features like word clouds or timeline views in future iterations.

## Architecture

```mermaid
graph TD
    subgraph Client ["Client (Browser)"]
        LP[Landing Page]
        UP[Upload Page]
        RP[Results Page]
    end

    subgraph Docker ["Docker Compose"]
        subgraph NextJS ["Next.js App (Container)"]
            AR[API Route: /api/analyze]
            FS[Local File Storage: ./uploads]
        end

        subgraph Whisper ["whisper.cpp Server (Container)"]
            WS[HTTP Server :8080]
            WM[Model: ggml-base.en.bin]
        end
    end

    LP -->|Navigate| UP
    UP -->|Drag & Drop / Select| AR
    AR -->|Save file| FS
    AR -->|POST /inference| WS
    WS -->|Return transcript| AR
    AR -->|Analyze & Return JSON| RP
```

## Sequence Diagrams

### Main Upload & Analysis Flow

```mermaid
sequenceDiagram
    participant U as User (Browser)
    participant NX as Next.js API Route
    participant FS as Local Filesystem
    participant WC as whisper.cpp Server (:8080)

    U->>NX: POST /api/analyze (file upload)
    NX->>FS: Save file to ./uploads/{id}_{filename}
    FS-->>NX: File path confirmed
    NX->>WC: POST http://whisper:8080/inference (multipart file)
    WC-->>NX: JSON { text: "transcript..." }
    NX->>NX: Analyze transcript (tokenize, count, filter)
    NX-->>U: JSON response (stats + transcript)
    NX->>FS: Delete temp file (cleanup)
```

### Error Handling Flow

```mermaid
sequenceDiagram
    participant U as User (Browser)
    participant NX as Next.js API Route
    participant WC as whisper.cpp Server (:8080)

    U->>NX: POST /api/analyze (invalid file)
    NX->>NX: Validate file type & size
    NX-->>U: 400 Error (invalid file type)

    U->>NX: POST /api/analyze (valid file)
    NX->>WC: POST http://whisper:8080/inference
    WC-->>NX: Error (model not loaded / timeout)
    NX-->>U: 502 Error (transcription failed)
```

## Components and Interfaces

### Component 1: FileUploader

**Purpose**: Handles drag-and-drop and click-to-select file upload with progress indication.

```typescript
interface FileUploaderProps {
  onFileSelected: (file: File) => void;
  isUploading: boolean;
  progress: number; // 0-100
  acceptedTypes: string[];
  maxSizeMB: number;
}
```

**Responsibilities**:
- Render drag-and-drop zone with visual feedback
- Validate file type and size client-side
- Display upload progress bar
- Show error messages for invalid files

### Component 2: StatsDisplay

**Purpose**: Renders the analysis results as statistics cards and word lists.

```typescript
interface StatsDisplayProps {
  results: AnalysisResult;
  isLoading: boolean;
}
```

**Responsibilities**:
- Display top repeated words with counts
- Show filler word detection results
- Render transcript preview (collapsible)
- Provide download JSON option

### Component 3: AnalysisAPI (Server)

**Purpose**: Orchestrates file storage, transcription via whisper.cpp, and text analysis.

```typescript
interface AnalysisAPI {
  analyze(file: File): Promise<AnalysisResult>;
}
```

**Responsibilities**:
- Validate incoming file
- Save to local filesystem
- Call whisper.cpp HTTP server for transcription
- Run text analysis pipeline
- Clean up temp file
- Return structured results

### Component 4: TextAnalyzer (Server)

**Purpose**: Pure function module that processes transcript text into statistics.

```typescript
interface TextAnalyzer {
  analyze(transcript: string): TextStats;
  tokenize(text: string): string[];
  removeStopwords(tokens: string[]): string[];
  countFrequency(tokens: string[]): WordCount[];
  detectFillers(tokens: string[]): WordCount[];
}
```

**Responsibilities**:
- Tokenize transcript into words
- Normalize to lowercase and remove punctuation
- Filter stopwords
- Count word frequencies
- Detect filler words
- Sort and return top N results

### Component 5: WhisperClient (Server)

**Purpose**: HTTP client that communicates with the local whisper.cpp server.

```typescript
interface WhisperClient {
  transcribe(filePath: string): Promise<string>;
  healthCheck(): Promise<boolean>;
}
```

**Responsibilities**:
- Send audio file to whisper.cpp server via multipart POST
- Parse JSON response to extract transcript text
- Handle connection errors and timeouts
- Provide health check for startup readiness

## Data Models

### AnalysisResult

```typescript
interface AnalysisResult {
  id: string;
  transcript: string;
  topWords: WordCount[];
  fillerWords: WordCount[];
  totalWords: number;
  uniqueWords: number;
  analyzedAt: string; // ISO timestamp
}
```

**Validation Rules**:
- `topWords` contains at most 20 entries
- `fillerWords` only contains known filler words
- `totalWords` >= `uniqueWords`
- `transcript` is non-empty string

### WordCount

```typescript
interface WordCount {
  word: string;
  count: number;
}
```

**Validation Rules**:
- `word` is lowercase, no punctuation
- `count` is positive integer >= 1

### UploadRequest

```typescript
interface UploadRequest {
  file: File;
}
```

**Validation Rules**:
- File type must be one of: `audio/mpeg`, `audio/wav`, `audio/x-m4a`, `video/mp4`
- File size must not exceed 100MB (local processing allows larger files than cloud API)
- File duration must not exceed 60 minutes

### ErrorResponse

```typescript
interface ErrorResponse {
  error: string;
  code: 'INVALID_FILE_TYPE' | 'FILE_TOO_LARGE' | 'TRANSCRIPTION_FAILED' | 'ANALYSIS_FAILED' | 'STORAGE_ERROR';
}
```

## Algorithmic Pseudocode

### Main Analysis Pipeline

```typescript
async function analyzeSpeech(file: File): Promise<AnalysisResult> {
  // PRECONDITION: file is valid type and within size limits
  // POSTCONDITION: returns AnalysisResult with topWords sorted descending by count

  // Step 1: Save file to local filesystem
  const filePath = await saveToLocal(file);

  try {
    // Step 2: Transcribe via whisper.cpp HTTP server
    const transcript = await transcribeAudio(filePath);

    // Step 3: Analyze transcript
    const stats = analyzeText(transcript);

    // Step 4: Return structured result
    return {
      id: generateId(),
      transcript,
      topWords: stats.topWords,
      fillerWords: stats.fillerWords,
      totalWords: stats.totalWords,
      uniqueWords: stats.uniqueWords,
      analyzedAt: new Date().toISOString(),
    };
  } finally {
    // Step 5: Clean up temp file
    await deleteFile(filePath);
  }
}
```

### Text Analysis Algorithm

```typescript
function analyzeText(transcript: string): TextStats {
  // PRECONDITION: transcript is non-empty string
  // POSTCONDITION: topWords is sorted descending by count, max 20 items

  // Step 1: Tokenize - split on whitespace and punctuation boundaries
  const tokens = tokenize(transcript);

  // Step 2: Normalize - lowercase all tokens
  const normalized = tokens.map(t => t.toLowerCase());

  // Step 3: Remove punctuation from each token
  const cleaned = normalized
    .map(t => t.replace(/[^a-z0-9'-]/g, ''))
    .filter(t => t.length > 0);

  // Step 4: Separate filler word detection (before stopword removal)
  const fillerWords = detectFillers(cleaned);

  // Step 5: Remove stopwords
  const meaningful = removeStopwords(cleaned);

  // Step 6: Count frequency
  const frequencyMap = countFrequency(meaningful);

  // Step 7: Sort descending and take top 20
  const topWords = frequencyMap
    .sort((a, b) => b.count - a.count)
    .slice(0, 20);

  return {
    topWords,
    fillerWords,
    totalWords: cleaned.length,
    uniqueWords: new Set(cleaned).size,
  };
}
```

### Tokenization Algorithm

```typescript
function tokenize(text: string): string[] {
  // PRECONDITION: text is a string (may be empty)
  // POSTCONDITION: returns array of word tokens, no empty strings
  // LOOP INVARIANT: each token is a contiguous sequence of non-whitespace characters

  return text
    .split(/\s+/)
    .filter(token => token.length > 0);
}
```

### Frequency Counting Algorithm

```typescript
function countFrequency(tokens: string[]): WordCount[] {
  // PRECONDITION: tokens is array of normalized, cleaned strings
  // POSTCONDITION: each word appears exactly once in output with correct count
  // LOOP INVARIANT: map contains accurate count for all tokens processed so far

  const map = new Map<string, number>();

  for (const token of tokens) {
    map.set(token, (map.get(token) ?? 0) + 1);
  }

  return Array.from(map.entries()).map(([word, count]) => ({ word, count }));
}
```

### Filler Word Detection

```typescript
const FILLER_WORDS = [
  'um', 'uh', 'like', 'basically', 'actually', 'literally',
  'honestly', 'right', 'you know', 'i mean', 'sort of', 'kind of',
  'well', 'so', 'anyway', 'obviously'
];

function detectFillers(tokens: string[]): WordCount[] {
  // PRECONDITION: tokens are normalized to lowercase
  // POSTCONDITION: returns only words that match FILLER_WORDS list, sorted desc

  const fillerSet = new Set(FILLER_WORDS);
  const counts = new Map<string, number>();

  for (const token of tokens) {
    if (fillerSet.has(token)) {
      counts.set(token, (counts.get(token) ?? 0) + 1);
    }
  }

  return Array.from(counts.entries())
    .map(([word, count]) => ({ word, count }))
    .sort((a, b) => b.count - a.count);
}
```

## Key Functions with Formal Specifications

### Function: saveToLocal()

```typescript
async function saveToLocal(file: File): Promise<string>
```

**Preconditions:**
- `file` is a valid File object
- `file.type` is in accepted MIME types
- `file.size` <= 100MB
- `./uploads` directory exists and is writable

**Postconditions:**
- Returns a file path string: `./uploads/{timestamp}_{randomId}_{filename}`
- File is persisted on local filesystem
- File path is unique (no collisions)

### Function: transcribeAudio()

```typescript
async function transcribeAudio(filePath: string): Promise<string>
```

**Preconditions:**
- `filePath` points to an existing file on the local filesystem
- whisper.cpp server is running and healthy at `WHISPER_SERVER_URL`
- File at path is a supported audio format

**Postconditions:**
- Returns non-empty transcript string
- Throws `TranscriptionError` if whisper.cpp server fails or is unreachable
- Does not modify the source file

**Implementation Details:**
- Sends file as multipart/form-data to `POST {WHISPER_SERVER_URL}/inference`
- whisper.cpp server responds with JSON: `{ "text": "..." }`
- Timeout set to 120s for long audio files (local processing is CPU-bound)

### Function: analyzeText()

```typescript
function analyzeText(transcript: string): TextStats
```

**Preconditions:**
- `transcript` is a non-empty string
- Contains at least one word character

**Postconditions:**
- `topWords` is sorted in descending order by `count`
- `topWords.length` <= 20
- All words in `topWords` are lowercase with no punctuation
- No stopwords appear in `topWords`
- `fillerWords` contains only words from the FILLER_WORDS set
- `totalWords` equals the count of all cleaned tokens
- `uniqueWords` <= `totalWords`

**Loop Invariants:**
- During frequency counting: map contains accurate count for all tokens seen so far
- During sorting: comparison function maintains strict weak ordering

## Example Usage

```typescript
// Client-side: Upload and analyze
const handleUpload = async (file: File) => {
  setIsLoading(true);
  
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch('/api/analyze', {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const error: ErrorResponse = await response.json();
    setError(error.error);
    return;
  }

  const result: AnalysisResult = await response.json();
  setResults(result);
  setIsLoading(false);
};

// Server-side: API route handler
export async function POST(request: NextRequest) {
  const formData = await request.formData();
  const file = formData.get('file') as File;

  if (!isValidFileType(file)) {
    return NextResponse.json(
      { error: 'Invalid file type', code: 'INVALID_FILE_TYPE' },
      { status: 400 }
    );
  }

  const result = await analyzeSpeech(file);
  return NextResponse.json(result);
}

// WhisperClient usage
const whisperClient = new WhisperClient(process.env.WHISPER_SERVER_URL);
const transcript = await whisperClient.transcribe('./uploads/file.mp3');
// transcript: "Um basically the AI um revolution is here"

// Text analysis usage
const stats = analyzeText("Um basically the AI um revolution is here");
// Result:
// {
//   topWords: [{ word: "revolution", count: 1 }, { word: "ai", count: 1 }],
//   fillerWords: [{ word: "um", count: 2 }, { word: "basically", count: 1 }],
//   totalWords: 8,
//   uniqueWords: 7
// }
```

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Top words are sorted descending by count

*For any* transcript input to the TextAnalyzer, the resulting topWords array is sorted in strictly non-increasing order by count (topWords[i].count >= topWords[i+1].count for all valid i).

**Validates: Requirements 5.3**

### Property 2: Top words contain no stopwords

*For any* transcript input to the TextAnalyzer, no word in the resulting topWords array appears in the STOPWORDS set.

**Validates: Requirements 5.1**

### Property 3: Filler words are valid and sorted

*For any* transcript input to the TextAnalyzer, every word in the resulting fillerWords array appears in the FILLER_WORDS set, and the array is sorted in non-increasing order by count.

**Validates: Requirements 6.1, 6.4, 6.5**

### Property 4: Top words limited to 20

*For any* transcript input to the TextAnalyzer, the resulting topWords array contains at most 20 entries.

**Validates: Requirements 5.4**

### Property 5: Unique words does not exceed total words

*For any* transcript input to the TextAnalyzer, uniqueWords equals the count of distinct cleaned tokens and uniqueWords <= totalWords.

**Validates: Requirements 5.5, 5.6**

### Property 6: Tokens are normalized

*For any* transcript input to the TextAnalyzer, every token in the cleaned output is non-empty, fully lowercase, and contains only characters matching [a-z0-9'-].

**Validates: Requirements 4.2, 4.3, 4.4**

### Property 7: All word counts are positive

*For any* transcript input to the TextAnalyzer, every entry in topWords and fillerWords has a count >= 1.

**Validates: Requirements 5.2, 6.3**

### Property 8: Invalid file types are rejected

*For any* file with a MIME type not in {audio/mpeg, audio/wav, audio/x-m4a, video/mp4}, the System shall reject the file and not process it.

**Validates: Requirements 2.1, 2.4**

### Property 9: Oversized files are rejected

*For any* file exceeding 100MB in size, the System shall reject the file and not process it.

**Validates: Requirements 2.2, 2.5**

### Property 10: Tokenization matches whitespace splitting

*For any* string input, tokenize produces exactly the non-empty segments that result from splitting on whitespace boundaries.

**Validates: Requirements 4.1, 4.4**

### Property 11: Filler words counted before stopword removal

*For any* transcript containing words that are both filler words and stopwords, those words appear in the fillerWords result with accurate counts.

**Validates: Requirements 6.2, 6.3**

### Property 12: Temporary files are cleaned up

*For any* analysis request (whether it succeeds or fails), the temporary uploaded file is deleted from the filesystem after processing completes.

**Validates: Requirements 3.4, 11.1**

### Property 13: Transcript text is HTML-escaped in UI

*For any* transcript string containing HTML special characters (e.g., <, >, &, "), the rendered UI output contains the escaped equivalents, not raw HTML.

**Validates: Requirements 11.4**

## Error Handling

### Error Scenario 1: Invalid File Type

**Condition**: User uploads a file with unsupported MIME type
**Response**: Return 400 with `INVALID_FILE_TYPE` error code, display user-friendly message
**Recovery**: User can select a different file; no server resources consumed

### Error Scenario 2: File Too Large

**Condition**: File exceeds 100MB
**Response**: Return 400 with `FILE_TOO_LARGE` error code before processing attempt
**Recovery**: Client-side validation prevents upload; suggest compression or shorter recording

### Error Scenario 3: whisper.cpp Server Unavailable

**Condition**: whisper.cpp server is not running, unreachable, or returns error
**Response**: Return 502 with `TRANSCRIPTION_FAILED` error code
**Recovery**: Display retry button; file remains on disk for retry without re-upload. Check Docker container health.

### Error Scenario 4: Local Storage Failure

**Condition**: Filesystem write fails (disk full, permissions)
**Response**: Return 500 with `STORAGE_ERROR` error code
**Recovery**: Display retry button; check disk space and permissions

### Error Scenario 5: Empty Transcript

**Condition**: whisper.cpp returns empty or whitespace-only transcript
**Response**: Return result with empty topWords and message indicating no speech detected
**Recovery**: Suggest user check audio quality or try a different file

### Error Scenario 6: Transcription Timeout

**Condition**: whisper.cpp takes longer than 120s (very long file on slow hardware)
**Response**: Return 504 with `TRANSCRIPTION_FAILED` error code
**Recovery**: Suggest shorter audio file or check system resources

## Testing Strategy

### Unit Testing Approach

Focus on the text analysis pipeline since it's pure logic:
- `tokenize()`: various input formats, edge cases (empty string, only whitespace)
- `removeStopwords()`: verify all stopwords filtered, non-stopwords preserved
- `countFrequency()`: correct counts, handles duplicates
- `detectFillers()`: only matches known fillers, correct counts
- `analyzeText()`: integration of all steps, correct sorting and limiting

### Property-Based Testing Approach

**Property Test Library**: fast-check

Key properties to test:
- Output word count never exceeds 20
- All output words are lowercase
- Frequency counts are positive integers
- Output is sorted descending by count
- No stopwords in output
- Total words >= unique words
- Tokenize produces no empty strings

### Integration Testing Approach

- Mock whisper.cpp server responses to test full pipeline
- Test file upload validation with various file types
- Test error handling paths with simulated failures
- Test WhisperClient with a real whisper.cpp server in CI (optional)
- E2E test with Playwright for upload → results flow

## Performance Considerations

- **File size limit**: 100MB max enforced client-side and server-side (local processing allows larger files than cloud APIs)
- **Streaming upload**: Use FormData with fetch for efficient file transfer
- **whisper.cpp latency**: Local CPU-bound processing; expect 0.5-2x realtime on modern hardware (e.g., 60s audio ≈ 30-120s processing). GPU acceleration available if CUDA/Metal supported.
- **No network latency for transcription**: Unlike cloud APIs, no round-trip to external servers. All processing stays on localhost.
- **Model loading**: whisper.cpp server loads model once at startup; subsequent requests are fast (no cold start per request)
- **Text analysis**: O(n) tokenization and counting where n = word count; negligible for speech transcripts
- **No database needed for MVP**: Results returned directly, no persistence of analysis results
- **Docker resource allocation**: Recommend allocating 4GB+ RAM to whisper.cpp container for base model; more for larger models
- **Concurrent requests**: whisper.cpp server handles one request at a time by default; queue additional requests or run multiple instances for concurrency

## Security Considerations

- **No external API keys needed**: Transcription is fully local — no secrets to manage for the core pipeline
- **File validation**: Strict MIME type checking server-side (don't trust client Content-Type alone)
- **Local file cleanup**: Temp files deleted after processing to prevent disk accumulation
- **Docker network isolation**: whisper.cpp server only exposed on internal Docker network, not to host
- **Rate limiting**: Consider adding middleware for abuse prevention (even locally, prevents resource exhaustion)
- **Input sanitization**: Transcript text is only used for analysis, never rendered as HTML without escaping
- **Upload directory permissions**: `./uploads` directory should not be publicly served by Next.js

## Deployment & Setup

### Docker Compose (Recommended)

```yaml
# docker-compose.yml
version: '3.8'

services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      - WHISPER_SERVER_URL=http://whisper:8080
    volumes:
      - ./uploads:/app/uploads
    depends_on:
      whisper:
        condition: service_healthy

  whisper:
    image: ghcr.io/ggerganov/whisper.cpp:main
    command: ["--server", "--model", "/models/ggml-base.en.bin", "--host", "0.0.0.0", "--port", "8080"]
    ports:
      - "8080:8080"
    volumes:
      - ./models:/models
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:8080/health"]
      interval: 10s
      timeout: 5s
      retries: 5

volumes:
  uploads:
```

### Local Setup (Without Docker)

1. **Install whisper.cpp**:
   ```bash
   git clone https://github.com/ggerganov/whisper.cpp.git
   cd whisper.cpp && make
   ```

2. **Download model**:
   ```bash
   bash ./models/download-ggml-model.sh base.en
   ```

3. **Start whisper.cpp server**:
   ```bash
   ./server -m models/ggml-base.en.bin --host 0.0.0.0 --port 8080
   ```

4. **Start Next.js app**:
   ```bash
   npm install && npm run dev
   ```

### Environment Variables

```bash
# .env.local
WHISPER_SERVER_URL=http://localhost:8080   # whisper.cpp server address
UPLOAD_DIR=./uploads                       # Local file storage directory
MAX_FILE_SIZE_MB=100                       # Max upload size in MB
```

## Dependencies

| Package | Purpose |
|---------|---------|
| next (latest) | App Router framework |
| react, react-dom | UI library |
| typescript | Type safety |
| tailwindcss | Styling |
| fast-check | Property-based testing (dev) |
| vitest | Unit testing (dev) |
| @testing-library/react | Component testing (dev) |

### External Dependencies (Infrastructure)

| Dependency | Purpose |
|------------|---------|
| whisper.cpp | Local speech-to-text transcription server |
| ggml-base.en.bin | Whisper model file (~142MB) |
| Docker & Docker Compose | Container orchestration (recommended) |

## Folder Structure

```
speechstats/
├── src/
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx              # Landing page
│   │   ├── upload/
│   │   │   └── page.tsx          # Upload page
│   │   ├── results/
│   │   │   └── page.tsx          # Results page
│   │   └── api/
│   │       └── analyze/
│   │           └── route.ts      # Analysis API endpoint
│   ├── components/
│   │   ├── FileUploader.tsx
│   │   ├── StatsDisplay.tsx
│   │   ├── WordList.tsx
│   │   ├── TranscriptPreview.tsx
│   │   └── LoadingState.tsx
│   ├── lib/
│   │   ├── analyzer.ts           # Text analysis logic
│   │   ├── whisper-client.ts     # whisper.cpp HTTP client
│   │   ├── storage.ts            # Local file storage helpers
│   │   ├── stopwords.ts          # Stopword list
│   │   └── types.ts              # Shared TypeScript types
│   └── constants/
│       └── index.ts              # App constants (file limits, filler words)
├── uploads/                       # Temp file storage (gitignored)
├── models/                        # whisper.cpp model files (gitignored)
├── docker-compose.yml
├── Dockerfile
├── .env.example
├── next.config.ts
├── tailwind.config.ts
├── tsconfig.json
├── package.json
└── README.md
```
