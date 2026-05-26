'use client';

import { useState, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import FileUploader from '@/components/FileUploader';
import { AudioRecorder } from '@/components/AudioRecorder';
import LoadingState from '@/components/LoadingState';
import { ACCEPTED_MIME_TYPES, MAX_FILE_SIZE_MB } from '@/constants';

export default function UploadPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'upload' | 'record'>('upload');
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const progressIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const simulateProgress = useCallback(() => {
    // Simulate progress: quickly go to 30%, then slowly increment
    setProgress(5);
    let current = 5;

    const interval = setInterval(() => {
      if (current < 30) {
        current += 5;
      } else if (current < 90) {
        current += 1;
      }
      setProgress(current);

      if (current >= 90) {
        clearInterval(interval);
      }
    }, 200);

    progressIntervalRef.current = interval;
  }, []);

  const stopProgress = useCallback(() => {
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
      progressIntervalRef.current = null;
    }
  }, []);

  const handleFileSelected = useCallback(async (selectedFile: File) => {
    setFile(selectedFile);
    setError(null);
    setIsUploading(true);
    setProgress(0);

    // Start simulated progress
    simulateProgress();

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);

      const response = await fetch('/api/analyze', {
        method: 'POST',
        body: formData,
      });

      stopProgress();
      setProgress(100);

      if (!response.ok) {
        const errorData = await response.json();
        setError(errorData.error || 'An unexpected error occurred during analysis.');
        setIsUploading(false);
        setProgress(0);
        return;
      }

      // Show analyzing state briefly
      setIsUploading(false);
      setIsAnalyzing(true);

      const result = await response.json();

      // Store result in sessionStorage and navigate to results
      sessionStorage.setItem('speechstats-results', JSON.stringify(result));
      router.push('/results');
    } catch (err) {
      stopProgress();
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to connect to the server. Please try again.'
      );
      setIsUploading(false);
      setProgress(0);
    }
  }, [router, simulateProgress, stopProgress]);

  const handleRecordingComplete = useCallback((blob: Blob, filename: string) => {
    const recordedFile = new File([blob], filename, { type: blob.type });
    handleFileSelected(recordedFile);
  }, [handleFileSelected]);

  return (
    <main className="flex min-h-screen flex-col items-center px-4 py-12 sm:py-16">
      <div className="w-full max-w-xl">
        <Link
          href="/"
          className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 transition-colors mb-8"
        >
          <svg
            className="w-4 h-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M15 19l-7-7 7-7"
            />
          </svg>
          Back to home
        </Link>

        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Upload your audio or video
        </h1>
        <p className="mt-3 text-gray-600">
          Select a file to analyze your speech patterns, word frequency, and filler word usage.
        </p>

        {/* Tab toggle */}
        <div className="mt-8" role="tablist" aria-label="Input method">
          <div className="flex border-b border-gray-200">
            <button
              role="tab"
              id="tab-upload"
              aria-selected={activeTab === 'upload'}
              aria-controls="tabpanel-upload"
              onClick={() => setActiveTab('upload')}
              className={`px-4 py-2 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 rounded-t ${
                activeTab === 'upload'
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Upload
            </button>
            <button
              role="tab"
              id="tab-record"
              aria-selected={activeTab === 'record'}
              aria-controls="tabpanel-record"
              onClick={() => setActiveTab('record')}
              className={`px-4 py-2 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 rounded-t ${
                activeTab === 'record'
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Record
            </button>
          </div>
        </div>

        {/* Tab panels */}
        <div className="mt-6">
          {isAnalyzing ? (
            <LoadingState />
          ) : activeTab === 'upload' ? (
            <div
              role="tabpanel"
              id="tabpanel-upload"
              aria-labelledby="tab-upload"
            >
              <FileUploader
                onFileSelected={handleFileSelected}
                isUploading={isUploading}
                progress={progress}
                acceptedTypes={ACCEPTED_MIME_TYPES}
                maxSizeMB={MAX_FILE_SIZE_MB}
              />
            </div>
          ) : (
            <div
              role="tabpanel"
              id="tabpanel-record"
              aria-labelledby="tab-record"
            >
              <AudioRecorder
                onRecordingComplete={handleRecordingComplete}
                isProcessing={isUploading || isAnalyzing}
              />
            </div>
          )}
        </div>

        {file && !isUploading && !isAnalyzing && (
          <div className="mt-4 p-3 rounded-lg bg-green-50 border border-green-200">
            <p className="text-sm text-green-700">
              Selected: <span className="font-medium">{file.name}</span>{' '}
              ({(file.size / (1024 * 1024)).toFixed(1)}MB)
            </p>
          </div>
        )}

        {error && (
          <div className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200">
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}
      </div>
    </main>
  );
}
