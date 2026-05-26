'use client';

import { useAudioRecorder } from '@/hooks/useAudioRecorder';
import { formatTime } from '@/lib/formatTime';
import { MAX_RECORDING_DURATION_SECONDS } from '@/constants';

interface AudioRecorderProps {
  onRecordingComplete: (blob: Blob, filename: string) => void;
  isProcessing: boolean;
}

export function AudioRecorder({ onRecordingComplete, isProcessing }: AudioRecorderProps) {
  const { state, elapsedSeconds, error, startRecording, stopRecording } = useAudioRecorder({
    maxDurationSeconds: MAX_RECORDING_DURATION_SECONDS,
    onRecordingComplete,
  });

  const isRecording = state === 'recording';
  const isIdle = state === 'idle' || state === 'ready';

  return (
    <div className="flex flex-col items-center gap-6 py-8">
      {/* Error message */}
      {error && (
        <div
          role="alert"
          className="w-full max-w-md rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {/* Recording indicator and timer */}
      {isRecording && (
        <div className="flex items-center gap-3">
          <span
            className="inline-block h-3 w-3 rounded-full bg-red-500 animate-pulse"
            aria-label="Recording in progress"
          />
          <span className="text-2xl font-mono tabular-nums" aria-live="polite" aria-atomic="true">
            {formatTime(elapsedSeconds)}
          </span>
        </div>
      )}

      {/* Processing state */}
      {isProcessing && (
        <p className="text-lg text-gray-600" aria-live="polite">
          Analyzing...
        </p>
      )}

      {/* Start/Stop button */}
      {!isProcessing && (
        <button
          type="button"
          onClick={isRecording ? stopRecording : startRecording}
          disabled={state === 'requesting_permission' || state === 'processing'}
          aria-label={isRecording ? 'Stop recording' : 'Start recording'}
          className={`flex items-center justify-center w-16 h-16 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 ${
            isRecording
              ? 'bg-red-600 hover:bg-red-700 focus:ring-red-500'
              : 'bg-blue-600 hover:bg-blue-700 focus:ring-blue-500'
          } disabled:opacity-50 disabled:cursor-not-allowed`}
        >
          {isRecording ? (
            /* Stop icon (square) */
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="currentColor"
              className="w-6 h-6 text-white"
              aria-hidden="true"
            >
              <rect x="6" y="6" width="12" height="12" rx="1" />
            </svg>
          ) : (
            /* Microphone icon */
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="currentColor"
              className="w-6 h-6 text-white"
              aria-hidden="true"
            >
              <path d="M12 1a4 4 0 0 0-4 4v6a4 4 0 0 0 8 0V5a4 4 0 0 0-4-4Z" />
              <path d="M6 11a1 1 0 1 0-2 0 8 8 0 0 0 7 7.93V21H8a1 1 0 1 0 0 2h8a1 1 0 1 0 0-2h-3v-2.07A8 8 0 0 0 20 11a1 1 0 1 0-2 0 6 6 0 0 1-12 0Z" />
            </svg>
          )}
        </button>
      )}

      {/* Idle state helper text */}
      {isIdle && !isProcessing && !error && (
        <p className="text-sm text-gray-500">
          Tap to start recording
        </p>
      )}

      {/* Max duration info */}
      <p className="text-xs text-gray-400">
        Max: {Math.floor(MAX_RECORDING_DURATION_SECONDS / 60)} min
      </p>
    </div>
  );
}
