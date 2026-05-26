import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const { mockReadFile } = vi.hoisted(() => ({
  mockReadFile: vi.fn().mockResolvedValue(Buffer.from('fake audio data')),
}));

vi.mock('fs/promises', () => ({
  readFile: mockReadFile,
  default: { readFile: mockReadFile },
}));

import { transcribe, healthCheck } from './whisper-client';

describe('WhisperClient', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
    mockReadFile.mockResolvedValue(Buffer.from('fake audio data'));
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  describe('transcribe', () => {
    it('should send file to /inference and return transcript text', async () => {
      const mockResponse = {
        ok: true,
        json: vi.fn().mockResolvedValue({ text: ' Hello world ' }),
      };
      vi.mocked(fetch).mockResolvedValue(mockResponse as unknown as Response);

      const result = await transcribe('/path/to/audio.mp3');

      expect(result).toBe('Hello world');
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('/inference'),
        expect.objectContaining({
          method: 'POST',
          signal: expect.any(AbortSignal),
        })
      );
    });

    it('should return empty string when transcript text is empty', async () => {
      const mockResponse = {
        ok: true,
        json: vi.fn().mockResolvedValue({ text: '   ' }),
      };
      vi.mocked(fetch).mockResolvedValue(mockResponse as unknown as Response);

      const result = await transcribe('/path/to/audio.mp3');

      expect(result).toBe('');
    });

    it('should return empty string when text field is missing', async () => {
      const mockResponse = {
        ok: true,
        json: vi.fn().mockResolvedValue({}),
      };
      vi.mocked(fetch).mockResolvedValue(mockResponse as unknown as Response);

      const result = await transcribe('/path/to/audio.mp3');

      expect(result).toBe('');
    });

    it('should throw on non-ok response from whisper server', async () => {
      const mockResponse = {
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
      };
      vi.mocked(fetch).mockResolvedValue(mockResponse as unknown as Response);

      await expect(transcribe('/path/to/audio.mp3')).rejects.toThrow(
        'Whisper server error: 500 Internal Server Error'
      );
    });

    it('should throw timeout error when request is aborted', async () => {
      const abortError = new Error('The operation was aborted');
      abortError.name = 'AbortError';
      vi.mocked(fetch).mockRejectedValue(abortError);

      await expect(transcribe('/path/to/audio.mp3')).rejects.toThrow(
        'Transcription timed out after 120 seconds'
      );
    });

    it('should throw connection error when server is unreachable', async () => {
      const connectionError = new TypeError('fetch failed');
      vi.mocked(fetch).mockRejectedValue(connectionError);

      await expect(transcribe('/path/to/audio.mp3')).rejects.toThrow(
        'Whisper server is unreachable. Is it running?'
      );
    });

    it('should throw connection error for ECONNREFUSED', async () => {
      const connectionError = new Error('connect ECONNREFUSED 127.0.0.1:8080');
      vi.mocked(fetch).mockRejectedValue(connectionError);

      await expect(transcribe('/path/to/audio.mp3')).rejects.toThrow(
        'Whisper server is unreachable. Is it running?'
      );
    });

    it('should re-throw unknown Error instances', async () => {
      const unknownError = new Error('Something unexpected');
      vi.mocked(fetch).mockRejectedValue(unknownError);

      await expect(transcribe('/path/to/audio.mp3')).rejects.toThrow(
        'Something unexpected'
      );
    });

    it('should throw generic error for non-Error thrown values', async () => {
      vi.mocked(fetch).mockRejectedValue('string error');

      await expect(transcribe('/path/to/audio.mp3')).rejects.toThrow(
        'Unknown transcription error'
      );
    });
  });

  describe('healthCheck', () => {
    it('should return true when server responds with ok', async () => {
      const mockResponse = { ok: true };
      vi.mocked(fetch).mockResolvedValue(mockResponse as unknown as Response);

      const result = await healthCheck();

      expect(result).toBe(true);
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('/health'),
        expect.objectContaining({ method: 'GET' })
      );
    });

    it('should return false when server responds with non-ok', async () => {
      const mockResponse = { ok: false };
      vi.mocked(fetch).mockResolvedValue(mockResponse as unknown as Response);

      const result = await healthCheck();

      expect(result).toBe(false);
    });

    it('should return false when fetch throws an error', async () => {
      vi.mocked(fetch).mockRejectedValue(new Error('Connection refused'));

      const result = await healthCheck();

      expect(result).toBe(false);
    });
  });
});
