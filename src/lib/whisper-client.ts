import { readFile } from 'fs/promises';
import path from 'path';

const WHISPER_SERVER_URL = process.env.WHISPER_SERVER_URL || 'http://localhost:8080';
const TRANSCRIPTION_TIMEOUT_MS = 120_000; // 120 seconds

/**
 * HTTP client for communicating with the local whisper.cpp server.
 * Sends audio files for transcription and returns the transcript text.
 */

/**
 * Transcribes an audio file by sending it to the whisper.cpp server.
 *
 * @param filePath - Path to the audio file on the local filesystem
 * @returns The transcript text
 * @throws Error with descriptive message on failure
 */
export async function transcribe(filePath: string): Promise<string> {
  const fileBuffer = await readFile(filePath);
  const fileName = path.basename(filePath);

  // Create FormData with the file
  const formData = new FormData();
  const blob = new Blob([fileBuffer]);
  formData.append('file', blob, fileName);

  // Send to whisper.cpp server with timeout
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), TRANSCRIPTION_TIMEOUT_MS);

  try {
    const response = await fetch(`${WHISPER_SERVER_URL}/inference`, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Whisper server error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    const transcript = data.text?.trim() || '';

    return transcript;
  } catch (error: unknown) {
    if (error instanceof Error) {
      if (error.name === 'AbortError') {
        throw new Error('Transcription timed out after 120 seconds');
      }
      if (error.message.includes('fetch failed') || error.message.includes('ECONNREFUSED')) {
        throw new Error('Whisper server is unreachable. Is it running?');
      }
      throw error;
    }
    throw new Error('Unknown transcription error');
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Checks if the whisper.cpp server is healthy and ready to accept requests.
 *
 * @returns true if server is healthy, false otherwise
 */
export async function healthCheck(): Promise<boolean> {
  try {
    const response = await fetch(`${WHISPER_SERVER_URL}/health`, {
      method: 'GET',
      signal: AbortSignal.timeout(5000),
    });
    return response.ok;
  } catch {
    return false;
  }
}
