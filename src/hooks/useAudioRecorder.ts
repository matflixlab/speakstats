'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { MAX_RECORDING_DURATION_SECONDS } from '@/constants';

export type RecordingState = 'idle' | 'requesting_permission' | 'ready' | 'recording' | 'processing';

interface UseAudioRecorderOptions {
  maxDurationSeconds?: number;
  onRecordingComplete: (blob: Blob, filename: string) => void;
}

interface UseAudioRecorderReturn {
  state: RecordingState;
  elapsedSeconds: number;
  error: string | null;
  startRecording: () => void;
  stopRecording: () => void;
}

export function useAudioRecorder(options: UseAudioRecorderOptions): UseAudioRecorderReturn {
  const { maxDurationSeconds = MAX_RECORDING_DURATION_SECONDS, onRecordingComplete } = options;

  const [state, setState] = useState<RecordingState>('idle');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const mimeTypeRef = useRef<string>('audio/webm');

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const getSupportedMimeType = useCallback((): string => {
    const types = [
      'audio/webm;codecs=opus',
      'audio/webm',
      'audio/ogg;codecs=opus',
      'audio/mp4',
    ];
    for (const type of types) {
      if (MediaRecorder.isTypeSupported(type)) return type;
    }
    return ''; // will use browser default
  }, []);

  const getExtension = useCallback((mimeType: string): string => {
    if (mimeType.includes('webm')) return 'webm';
    if (mimeType.includes('ogg')) return 'ogg';
    if (mimeType.includes('mp4')) return 'mp4';
    return 'webm';
  }, []);

  const startTimer = useCallback(() => {
    setElapsedSeconds(0);
    timerRef.current = setInterval(() => {
      setElapsedSeconds(prev => {
        const next = prev + 1;
        if (next >= maxDurationSeconds) {
          mediaRecorderRef.current?.stop();
        }
        return next;
      });
    }, 1000);
  }, [maxDurationSeconds]);

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const startRecording = useCallback(async () => {
    setError(null);

    // Check browser support
    if (typeof window === 'undefined' || !navigator.mediaDevices || !window.MediaRecorder) {
      setError('Your browser does not support audio recording. Please use a modern browser like Chrome, Firefox, or Edge.');
      return;
    }

    setState('requesting_permission');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      // Negotiate MIME type
      const mimeType = getSupportedMimeType();
      mimeTypeRef.current = mimeType || 'audio/webm';

      const recorderOptions = mimeType ? { mimeType } : undefined;
      const recorder = new MediaRecorder(stream, recorderOptions);
      mediaRecorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      recorder.onstop = () => {
        stopTimer();
        setState('processing');

        const blob = new Blob(chunksRef.current, { type: mimeTypeRef.current });
        const ext = getExtension(mimeTypeRef.current);
        const filename = `recording-${Date.now()}.${ext}`;

        // Stop all tracks
        streamRef.current?.getTracks().forEach(track => track.stop());
        streamRef.current = null;

        onRecordingComplete(blob, filename);
        setState('idle');
      };

      recorder.onerror = () => {
        stopTimer();
        streamRef.current?.getTracks().forEach(track => track.stop());
        streamRef.current = null;
        setError('An error occurred during recording. Please try again.');
        setState('idle');
      };

      // Listen for track ended (microphone disconnected)
      stream.getAudioTracks().forEach(track => {
        track.onended = () => {
          if (mediaRecorderRef.current?.state === 'recording') {
            stopTimer();
            mediaRecorderRef.current.stop();
            setError('Recording interrupted. Your microphone was disconnected.');
            setState('idle');
          }
        };
      });

      setState('ready');
      recorder.start(1000); // collect data every second
      startTimer();
      setState('recording');
    } catch (err: unknown) {
      streamRef.current?.getTracks().forEach(track => track.stop());
      streamRef.current = null;

      if (err instanceof Error) {
        if (err.name === 'NotAllowedError') {
          setError('Microphone access is required to record. Please enable it in your browser settings.');
        } else if (err.name === 'NotFoundError' || err.name === 'OverconstrainedError') {
          setError('No microphone detected. Please connect a microphone and try again.');
        } else {
          setError(`Recording failed: ${err.message}`);
        }
      } else {
        setError('An unexpected error occurred. Please try again.');
      }
      setState('idle');
    }
  }, [getSupportedMimeType, getExtension, startTimer, stopTimer, onRecordingComplete]);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current?.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
  }, []);

  return { state, elapsedSeconds, error, startRecording, stopRecording };
}
