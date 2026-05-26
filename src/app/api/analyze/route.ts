import { NextRequest, NextResponse } from 'next/server';
import { saveToLocal, deleteFile, convertToWav } from '@/lib/storage';
import { transcribe } from '@/lib/whisper-client';
import { analyzeText } from '@/lib/analyzer';
import { ACCEPTED_MIME_TYPES, MAX_FILE_SIZE_MB } from '@/constants';
import type { AnalysisResult, ErrorResponse } from '@/lib/types';

export const maxDuration = 120; // Allow up to 120 seconds for transcription

export async function POST(request: NextRequest) {
  let filePath: string | null = null;
  let wavPath: string | null = null;

  try {
    // Parse form data
    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json<ErrorResponse>(
        { error: 'No file provided', code: 'INVALID_FILE_TYPE' },
        { status: 400 }
      );
    }

    // Validate MIME type (strip codec parameters like ";codecs=opus" before checking)
    const baseMimeType = file.type.split(';')[0].trim();
    if (!ACCEPTED_MIME_TYPES.includes(baseMimeType)) {
      return NextResponse.json<ErrorResponse>(
        { error: `Invalid file type: ${file.type}. Accepted: mp3, wav, m4a, mp4, webm`, code: 'INVALID_FILE_TYPE' },
        { status: 400 }
      );
    }

    // Validate file size
    const maxSizeBytes = MAX_FILE_SIZE_MB * 1024 * 1024;
    if (file.size > maxSizeBytes) {
      return NextResponse.json<ErrorResponse>(
        { error: `File too large. Maximum size: ${MAX_FILE_SIZE_MB}MB`, code: 'FILE_TOO_LARGE' },
        { status: 400 }
      );
    }

    // Save file to local filesystem
    try {
      filePath = await saveToLocal(file);
    } catch {
      return NextResponse.json<ErrorResponse>(
        { error: 'Failed to save file', code: 'STORAGE_ERROR' },
        { status: 500 }
      );
    }

    // Convert to WAV format (whisper.cpp only accepts WAV)
    try {
      wavPath = await convertToWav(filePath);
    } catch {
      return NextResponse.json<ErrorResponse>(
        { error: 'Failed to convert audio to WAV format', code: 'ANALYSIS_FAILED' },
        { status: 500 }
      );
    }

    // Transcribe via whisper.cpp
    let transcript: string;
    try {
      transcript = await transcribe(wavPath);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Transcription failed';
      const isTimeout = message.includes('timed out');
      return NextResponse.json<ErrorResponse>(
        { error: message, code: 'TRANSCRIPTION_FAILED' },
        { status: isTimeout ? 504 : 502 }
      );
    }

    // Handle empty transcript
    if (!transcript) {
      const result: AnalysisResult = {
        id: crypto.randomUUID(),
        transcript: '',
        topWords: [],
        fillerWords: [],
        totalWords: 0,
        uniqueWords: 0,
        analyzedAt: new Date().toISOString(),
      };
      return NextResponse.json(result);
    }

    // Analyze transcript
    const stats = analyzeText(transcript);

    const result: AnalysisResult = {
      id: crypto.randomUUID(),
      transcript,
      topWords: stats.topWords,
      fillerWords: stats.fillerWords,
      totalWords: stats.totalWords,
      uniqueWords: stats.uniqueWords,
      analyzedAt: new Date().toISOString(),
    };

    return NextResponse.json(result);
  } catch {
    return NextResponse.json<ErrorResponse>(
      { error: 'Analysis failed', code: 'ANALYSIS_FAILED' },
      { status: 500 }
    );
  } finally {
    // Always clean up temp files
    if (wavPath) {
      await deleteFile(wavPath);
    }
    if (filePath) {
      await deleteFile(filePath);
    }
  }
}
