# Requirements Document

## Introduction

SpeechStats is a fully-local web MVP that allows users to upload audio or video files and receive transcript-based analytics including word frequency counts, top keywords, and filler word detection. The application uses Next.js App Router with TypeScript, leverages a locally-hosted whisper.cpp server for transcription, stores files on the local filesystem, and presents results through a clean, mobile-responsive UI. Both services are bundled via Docker Compose for a single-command local dev experience.

## Glossary

- **System**: The SpeechStats web application (Next.js frontend and API routes)
- **FileUploader**: The client-side component responsible for drag-and-drop and click-to-select file upload
- **TextAnalyzer**: The server-side module that processes transcript text into statistics
- **WhisperClient**: The HTTP client that communicates with the local whisper.cpp server
- **AnalysisAPI**: The server-side API route that orchestrates file storage, transcription, and analysis
- **Transcript**: The text output produced by whisper.cpp from an audio/video file
- **Filler_Words**: A predefined set of words commonly used as verbal fillers (e.g., "um", "uh", "like", "basically")
- **Stopwords**: Common words (e.g., "the", "is", "at") filtered out before frequency analysis
- **WordCount**: A data structure containing a word string and its integer count

## Requirements

### Requirement 1: File Upload

**User Story:** As a user, I want to upload audio or video files via drag-and-drop or file selection, so that I can have my speech analyzed without complex setup.

#### Acceptance Criteria

1. WHEN a user drags a file onto the upload zone, THE FileUploader SHALL provide visual feedback indicating the drop zone is active
2. WHEN a user drops a valid file or selects one via the file picker, THE FileUploader SHALL initiate the upload to the AnalysisAPI
3. WHILE a file is uploading, THE FileUploader SHALL display a progress indicator showing upload percentage from 0 to 100
4. WHEN a file upload completes successfully, THE System SHALL navigate the user to the results view

### Requirement 2: File Validation

**User Story:** As a user, I want immediate feedback when I select an invalid file, so that I don't waste time waiting for a failed upload.

#### Acceptance Criteria

1. WHEN a user selects a file with a MIME type not in the set {audio/mpeg, audio/wav, audio/x-m4a, video/mp4}, THE System SHALL reject the file and display an error message indicating the accepted file types
2. WHEN a user selects a file exceeding 100MB, THE System SHALL reject the file and display an error message indicating the maximum allowed size
3. WHEN a file fails client-side validation, THE FileUploader SHALL not initiate any upload request to the server
4. WHEN the server receives a file with an unsupported MIME type, THE AnalysisAPI SHALL return HTTP 400 with error code INVALID_FILE_TYPE
5. WHEN the server receives a file exceeding 100MB, THE AnalysisAPI SHALL return HTTP 400 with error code FILE_TOO_LARGE

### Requirement 3: Audio Transcription

**User Story:** As a user, I want my uploaded audio to be transcribed locally, so that I can get text analytics without sending data to external services.

#### Acceptance Criteria

1. WHEN a valid file is uploaded, THE AnalysisAPI SHALL save the file to the local filesystem with a unique filename
2. WHEN a file is saved, THE WhisperClient SHALL send the file to the whisper.cpp server via multipart POST to the /inference endpoint
3. WHEN the whisper.cpp server returns a transcript, THE AnalysisAPI SHALL pass the transcript text to the TextAnalyzer
4. WHEN transcription and analysis complete, THE AnalysisAPI SHALL delete the temporary file from the local filesystem
5. THE WhisperClient SHALL set a timeout of 120 seconds for transcription requests

### Requirement 4: Text Analysis - Tokenization and Normalization

**User Story:** As a user, I want my transcript processed into clean word tokens, so that the frequency analysis is accurate and consistent.

#### Acceptance Criteria

1. WHEN a transcript is received, THE TextAnalyzer SHALL split the text on whitespace boundaries to produce tokens
2. THE TextAnalyzer SHALL normalize all tokens to lowercase
3. THE TextAnalyzer SHALL remove punctuation characters from each token, retaining only alphanumeric characters, hyphens, and apostrophes
4. WHEN tokenization produces empty strings, THE TextAnalyzer SHALL filter them from the token list
5. THE TextAnalyzer SHALL count totalWords as the number of cleaned tokens after normalization and punctuation removal

### Requirement 5: Text Analysis - Word Frequency

**User Story:** As a user, I want to see the most frequently used meaningful words in my speech, so that I can understand my vocabulary patterns.

#### Acceptance Criteria

1. THE TextAnalyzer SHALL remove all stopwords from the token list before frequency counting
2. THE TextAnalyzer SHALL count the frequency of each remaining word
3. THE TextAnalyzer SHALL sort words in strictly non-increasing order by count
4. THE TextAnalyzer SHALL return at most 20 words in the topWords result
5. WHEN counting is complete, THE TextAnalyzer SHALL report uniqueWords as the count of distinct tokens (before stopword removal)
6. THE TextAnalyzer SHALL ensure uniqueWords is less than or equal to totalWords

### Requirement 6: Text Analysis - Filler Word Detection

**User Story:** As a user, I want to know how often I use filler words, so that I can improve my speaking clarity.

#### Acceptance Criteria

1. THE TextAnalyzer SHALL detect filler words by matching tokens against the predefined FILLER_WORDS set
2. THE TextAnalyzer SHALL perform filler word detection before stopword removal to ensure all fillers are counted
3. THE TextAnalyzer SHALL count the frequency of each detected filler word
4. THE TextAnalyzer SHALL sort filler words in descending order by count
5. THE TextAnalyzer SHALL only include words from the FILLER_WORDS set in the fillerWords result

### Requirement 7: Analysis Results Display

**User Story:** As a user, I want to see my speech statistics presented clearly, so that I can quickly understand my speaking patterns.

#### Acceptance Criteria

1. WHEN analysis results are available, THE System SHALL display the top repeated words with their counts
2. WHEN analysis results are available, THE System SHALL display filler word counts
3. WHEN analysis results are available, THE System SHALL display a collapsible transcript preview
4. WHEN analysis results are available, THE System SHALL display total word count and unique word count
5. THE System SHALL provide an option to download the analysis results as JSON

### Requirement 8: Error Handling - Transcription Failures

**User Story:** As a user, I want clear error messages when transcription fails, so that I know what went wrong and how to recover.

#### Acceptance Criteria

1. IF the whisper.cpp server is unreachable, THEN THE AnalysisAPI SHALL return HTTP 502 with error code TRANSCRIPTION_FAILED
2. IF the whisper.cpp server returns an error response, THEN THE AnalysisAPI SHALL return HTTP 502 with error code TRANSCRIPTION_FAILED
3. IF the transcription request exceeds the 120-second timeout, THEN THE AnalysisAPI SHALL return HTTP 504 with error code TRANSCRIPTION_FAILED
4. IF the whisper.cpp server returns an empty or whitespace-only transcript, THEN THE AnalysisAPI SHALL return a result with empty topWords and a message indicating no speech was detected
5. IF a filesystem write fails during file save, THEN THE AnalysisAPI SHALL return HTTP 500 with error code STORAGE_ERROR

### Requirement 9: Application Pages and Navigation

**User Story:** As a user, I want a simple three-page flow, so that I can easily navigate from landing to upload to results.

#### Acceptance Criteria

1. THE System SHALL provide a Landing page that introduces the application and links to the Upload page
2. THE System SHALL provide an Upload page containing the FileUploader component
3. THE System SHALL provide a Results page that displays analysis results via the StatsDisplay component
4. WHEN a user completes an upload and analysis, THE System SHALL display results on the Results page

### Requirement 10: Docker Compose Deployment

**User Story:** As a developer, I want to start the entire application with a single command, so that I can run SpeechStats without manual setup of multiple services.

#### Acceptance Criteria

1. THE System SHALL provide a docker-compose.yml that starts both the Next.js application and the whisper.cpp server
2. THE System SHALL configure the whisper.cpp container with a health check endpoint
3. WHEN the whisper.cpp container health check passes, THE System SHALL start the Next.js container
4. THE System SHALL expose the Next.js application on port 3000
5. THE System SHALL isolate the whisper.cpp server on the internal Docker network, not exposing it to the host

### Requirement 11: Security and Cleanup

**User Story:** As a developer, I want the application to handle files securely and clean up after itself, so that the system remains safe and disk space is not wasted.

#### Acceptance Criteria

1. WHEN analysis completes or fails, THE AnalysisAPI SHALL delete the temporary uploaded file from the filesystem
2. THE System SHALL not serve the uploads directory publicly via Next.js
3. THE System SHALL validate file MIME types server-side independent of client-provided Content-Type headers
4. WHEN rendering transcript text in the UI, THE System SHALL escape all HTML entities to prevent injection
