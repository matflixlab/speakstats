# Implementation Plan: SpeechStats

## Overview

Implement a fully-local speech analytics web app using Next.js App Router (TypeScript), whisper.cpp for transcription, and a text analysis pipeline. The implementation follows an incremental approach: project scaffolding → core analysis logic → API route → UI components → Docker setup.

## Tasks

- [x] 1. Set up project structure and shared types
  - [x] 1.1 Initialize Next.js project with TypeScript, Tailwind CSS, and configure vitest + fast-check
    - Create package.json with all dependencies (next, react, typescript, tailwindcss, vitest, fast-check, @testing-library/react)
    - Set up tsconfig.json, tailwind.config.ts, next.config.ts
    - Create vitest.config.ts with proper path aliases
    - Create .env.example with WHISPER_SERVER_URL, UPLOAD_DIR, MAX_FILE_SIZE_MB
    - _Requirements: 10.1, 10.4_

  - [x] 1.2 Define shared TypeScript types and constants
    - Create `src/lib/types.ts` with AnalysisResult, WordCount, ErrorResponse, TextStats interfaces
    - Create `src/constants/index.ts` with FILLER_WORDS list, accepted MIME types, MAX_FILE_SIZE_MB, and file extension mappings
    - _Requirements: 2.1, 2.2, 6.1_

- [x] 2. Implement text analysis pipeline
  - [x] 2.1 Implement tokenization and normalization in `src/lib/analyzer.ts`
    - Implement `tokenize(text: string): string[]` — split on whitespace, filter empty strings
    - Implement normalization: lowercase all tokens, remove punctuation retaining only [a-z0-9'-]
    - Implement `totalWords` count as number of cleaned tokens
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_

  - [ ]* 2.2 Write property tests for tokenization (Property 10, Property 6)
    - **Property 10: Tokenization matches whitespace splitting** — for any string, tokenize produces exactly the non-empty segments from splitting on whitespace
    - **Property 6: Tokens are normalized** — every cleaned token is non-empty, lowercase, and matches [a-z0-9'-]
    - **Validates: Requirements 4.1, 4.2, 4.3, 4.4**

  - [x] 2.3 Implement stopword removal and word frequency counting
    - Create `src/lib/stopwords.ts` with a comprehensive English stopword set
    - Implement `removeStopwords(tokens: string[]): string[]`
    - Implement `countFrequency(tokens: string[]): WordCount[]`
    - Sort results descending by count, limit to top 20
    - Compute `uniqueWords` as count of distinct tokens before stopword removal
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6_

  - [ ]* 2.4 Write property tests for word frequency (Property 1, Property 2, Property 4, Property 5, Property 7)
    - **Property 1: Top words sorted descending by count** — topWords[i].count >= topWords[i+1].count
    - **Property 2: Top words contain no stopwords** — no word in topWords appears in STOPWORDS set
    - **Property 4: Top words limited to 20** — topWords.length <= 20
    - **Property 5: Unique words <= total words** — uniqueWords <= totalWords
    - **Property 7: All word counts are positive** — every count >= 1
    - **Validates: Requirements 5.1, 5.2, 5.3, 5.4, 5.5, 5.6**

  - [x] 2.5 Implement filler word detection
    - Implement `detectFillers(tokens: string[]): WordCount[]` — match against FILLER_WORDS set
    - Ensure detection runs before stopword removal in the pipeline
    - Sort filler results descending by count
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_

  - [ ]* 2.6 Write property tests for filler detection (Property 3, Property 11)
    - **Property 3: Filler words are valid and sorted** — every word in fillerWords is in FILLER_WORDS set, sorted descending
    - **Property 11: Filler words counted before stopword removal** — words that are both fillers and stopwords appear with accurate counts
    - **Validates: Requirements 6.1, 6.2, 6.3, 6.4, 6.5**

  - [x] 2.7 Implement the main `analyzeText()` function that orchestrates the full pipeline
    - Wire together tokenize → normalize → detectFillers → removeStopwords → countFrequency
    - Return TextStats with topWords, fillerWords, totalWords, uniqueWords
    - _Requirements: 4.1–4.5, 5.1–5.6, 6.1–6.5_

- [x] 3. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 4. Implement server-side services
  - [x] 4.1 Implement local file storage helpers in `src/lib/storage.ts`
    - Implement `saveToLocal(file: File): Promise<string>` — save with unique filename to uploads dir
    - Implement `deleteFile(filePath: string): Promise<void>` — cleanup temp files
    - Ensure uploads directory exists on save
    - _Requirements: 3.1, 3.4, 11.1_

  - [x] 4.2 Implement WhisperClient in `src/lib/whisper-client.ts`
    - Implement `transcribe(filePath: string): Promise<string>` — multipart POST to /inference endpoint
    - Set 120-second timeout on requests
    - Handle connection errors, timeout errors, and empty transcript responses
    - Implement `healthCheck(): Promise<boolean>`
    - _Requirements: 3.2, 3.3, 3.5, 8.1, 8.2, 8.3, 8.4_

  - [x] 4.3 Implement the `/api/analyze` route handler in `src/app/api/analyze/route.ts`
    - Parse multipart form data and extract file
    - Validate file MIME type and size server-side
    - Orchestrate: save → transcribe → analyze → cleanup
    - Return AnalysisResult JSON on success
    - Return appropriate error codes (INVALID_FILE_TYPE, FILE_TOO_LARGE, TRANSCRIPTION_FAILED, STORAGE_ERROR)
    - Ensure temp file cleanup in finally block (success and failure)
    - _Requirements: 2.4, 2.5, 3.1–3.5, 8.1–8.5, 11.1, 11.3_

  - [ ]* 4.4 Write unit tests for API route validation and error handling
    - Test INVALID_FILE_TYPE returns 400
    - Test FILE_TOO_LARGE returns 400
    - Test TRANSCRIPTION_FAILED returns 502/504
    - Test STORAGE_ERROR returns 500
    - Test empty transcript returns result with no-speech message
    - **Property 8: Invalid file types are rejected**
    - **Property 9: Oversized files are rejected**
    - **Property 12: Temporary files are cleaned up**
    - **Validates: Requirements 2.4, 2.5, 8.1–8.5, 11.1**

- [x] 5. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 6. Implement UI components
  - [x] 6.1 Create app layout and Landing page
    - Create `src/app/layout.tsx` with base HTML structure and Tailwind setup
    - Create `src/app/page.tsx` (Landing page) with app introduction and link to Upload page
    - _Requirements: 9.1_

  - [x] 6.2 Implement FileUploader component and Upload page
    - Create `src/components/FileUploader.tsx` with drag-and-drop zone and file picker
    - Implement visual feedback for drag-over state
    - Implement client-side file validation (type and size)
    - Display error messages for invalid files
    - Show upload progress indicator (0-100%)
    - Create `src/app/upload/page.tsx` containing the FileUploader
    - _Requirements: 1.1, 1.2, 1.3, 2.1, 2.2, 2.3, 9.2_

  - [x] 6.3 Implement StatsDisplay component and Results page
    - Create `src/components/WordList.tsx` for rendering word/count pairs
    - Create `src/components/TranscriptPreview.tsx` with collapsible transcript display, HTML-escaped
    - Create `src/components/StatsDisplay.tsx` composing WordList and TranscriptPreview
    - Display top words, filler words, total word count, unique word count
    - Add download-as-JSON button
    - Create `src/app/results/page.tsx` with StatsDisplay
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 9.3, 11.4_

  - [x] 6.4 Wire upload flow: Upload page → API call → navigate to Results page
    - On successful upload, call /api/analyze and navigate to results with response data
    - Handle and display API error responses in the Upload page
    - Create `src/components/LoadingState.tsx` for processing state
    - _Requirements: 1.4, 9.4_

  - [ ]* 6.5 Write unit tests for UI components
    - Test FileUploader renders drop zone and handles drag events
    - Test client-side validation rejects invalid files without API call
    - Test StatsDisplay renders word lists and transcript
    - **Property 13: Transcript text is HTML-escaped in UI**
    - **Validates: Requirements 1.1, 2.1, 2.2, 2.3, 7.1–7.5, 11.4**

- [x] 7. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 8. Docker Compose and deployment setup
  - [x] 8.1 Create Dockerfile for the Next.js application
    - Multi-stage build: install deps → build → production image
    - Create uploads directory with appropriate permissions
    - Ensure uploads directory is not publicly served
    - _Requirements: 10.1, 11.2_

  - [x] 8.2 Create docker-compose.yml with both services
    - Configure Next.js service on port 3000 with WHISPER_SERVER_URL env var
    - Configure whisper.cpp service with health check on /health endpoint
    - Set depends_on with condition: service_healthy
    - Keep whisper.cpp on internal network only (not exposed to host)
    - Mount volumes for uploads and models directories
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5_

  - [x] 8.3 Create README.md with setup and usage instructions
    - Document Docker Compose quickstart
    - Document local development setup (without Docker)
    - Document environment variables
    - _Requirements: 10.1_

- [x] 9. Final checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Property tests validate universal correctness properties from the design document
- Unit tests validate specific examples and edge cases
- The text analysis pipeline (tasks 2.x) is implemented first since it's pure logic and easiest to test in isolation
