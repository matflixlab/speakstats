# SpeechStats

A fully-local web app that analyzes speech patterns from audio/video files. Upload a recording, get a transcript via whisper.cpp, and see word frequency stats, filler word detection, and more — all without sending data to external services.

## Quick Start (Docker)

1. **Download the whisper model** (~142MB):

```bash
mkdir -p models
wget -O models/ggml-base.en.bin https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-base.en.bin
```

2. **Start everything**:

```bash
docker compose up --build
```

The app will be available at [http://localhost:3000](http://localhost:3000). The whisper.cpp server starts automatically and is only accessible internally.

## Local Development (Without Docker)

### 1. Install and build whisper.cpp

```bash
git clone https://github.com/ggerganov/whisper.cpp.git
cd whisper.cpp && make
```

### 2. Download the model

```bash
# From the whisper.cpp directory
bash ./models/download-ggml-model.sh base.en
```

### 3. Start the whisper.cpp server

```bash
# From the whisper.cpp directory
./server -m models/ggml-base.en.bin --host 0.0.0.0 --port 8080
```

### 4. Install dependencies and run the app

```bash
# From the SpeechStats project root
cp .env.example .env.local
npm install
npm run dev
```

The app will be available at [http://localhost:3000](http://localhost:3000).

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `WHISPER_SERVER_URL` | `http://localhost:8080` | URL of the whisper.cpp HTTP server |
| `UPLOAD_DIR` | `./uploads` | Directory for temporary file storage |
| `MAX_FILE_SIZE_MB` | `100` | Maximum upload file size in megabytes |

Copy `.env.example` to `.env.local` for local development.

## Tech Stack

- **Framework**: Next.js 15 (App Router, TypeScript)
- **Styling**: Tailwind CSS 4
- **Transcription**: whisper.cpp (local HTTP server)
- **Testing**: Vitest + fast-check (property-based testing)
- **Containerization**: Docker Compose

## Project Structure

```
src/
├── app/
│   ├── api/analyze/route.ts   # POST /api/analyze endpoint
│   ├── page.tsx               # Landing page
│   ├── upload/page.tsx        # Upload page
│   └── results/page.tsx       # Results page
├── components/                # UI components (FileUploader, StatsDisplay, etc.)
├── lib/
│   ├── analyzer.ts            # Text analysis pipeline
│   ├── whisper-client.ts      # whisper.cpp HTTP client
│   ├── storage.ts             # File storage helpers
│   ├── stopwords.ts           # Stopword list
│   └── types.ts              # Shared TypeScript types
└── constants/index.ts         # App constants
models/                        # whisper.cpp model files (not committed)
uploads/                       # Temporary file storage (not committed)
```

## API

### POST /api/analyze

Upload an audio/video file for transcription and analysis.

**Request**: `multipart/form-data` with a `file` field.

**Accepted file types**: `.mp3`, `.wav`, `.m4a`, `.mp4`

**Response** (200):

```json
{
  "id": "string",
  "transcript": "string",
  "topWords": [{ "word": "string", "count": 1 }],
  "fillerWords": [{ "word": "string", "count": 1 }],
  "totalWords": 100,
  "uniqueWords": 45,
  "analyzedAt": "2024-01-01T00:00:00.000Z"
}
```

**Errors**: 400 (invalid file type/size), 502 (transcription failed), 500 (storage error)

## Testing

```bash
npm test
```

Runs unit tests and property-based tests via Vitest + fast-check.
