import { writeFile, unlink, mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import { execFile } from 'child_process';
import { promisify } from 'util';
import path from 'path';

const execFileAsync = promisify(execFile);
const UPLOAD_DIR = process.env.UPLOAD_DIR || './uploads';

/**
 * Saves an uploaded file to the local filesystem with a unique filename.
 * Creates the uploads directory if it doesn't exist.
 *
 * @param file - The uploaded File object
 * @returns The full file path where the file was saved
 */
export async function saveToLocal(file: File): Promise<string> {
  // Ensure uploads directory exists
  if (!existsSync(UPLOAD_DIR)) {
    await mkdir(UPLOAD_DIR, { recursive: true });
  }

  // Generate unique filename: timestamp_randomId_originalName
  const timestamp = Date.now();
  const randomId = Math.random().toString(36).substring(2, 10);
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const filename = `${timestamp}_${randomId}_${safeName}`;
  const filePath = path.join(UPLOAD_DIR, filename);

  // Write file to disk
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(filePath, buffer);

  return filePath;
}

/**
 * Deletes a file from the local filesystem.
 * Silently ignores if file doesn't exist.
 *
 * @param filePath - Path to the file to delete
 */
export async function deleteFile(filePath: string): Promise<void> {
  try {
    await unlink(filePath);
  } catch {
    // Silently ignore if file doesn't exist
  }
}

/**
 * Converts any audio/video file to 16kHz mono WAV format required by whisper.cpp.
 * Returns the path to the converted WAV file.
 *
 * @param inputPath - Path to the original audio/video file
 * @returns Path to the converted WAV file
 */
export async function convertToWav(inputPath: string): Promise<string> {
  const wavPath = inputPath.replace(/\.[^.]+$/, '.wav');

  await execFileAsync('ffmpeg', [
    '-i', inputPath,
    '-ar', '16000',    // 16kHz sample rate (whisper requirement)
    '-ac', '1',        // mono
    '-c:a', 'pcm_s16le', // 16-bit PCM WAV
    '-y',              // overwrite output
    wavPath,
  ]);

  return wavPath;
}
