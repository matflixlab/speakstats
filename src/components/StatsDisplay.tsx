'use client';

import type { AnalysisResult } from '@/lib/types';
import WordList from '@/components/WordList';
import TranscriptPreview from '@/components/TranscriptPreview';

interface StatsDisplayProps {
  results: AnalysisResult;
}

export default function StatsDisplay({ results }: StatsDisplayProps) {
  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(results, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `speechstats-${results.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Summary stats */}
      <div className="grid grid-cols-2 gap-4">
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm text-center">
          <p className="text-3xl font-bold text-gray-900">{results.totalWords}</p>
          <p className="mt-1 text-sm text-gray-500">Total Words</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm text-center">
          <p className="text-3xl font-bold text-gray-900">{results.uniqueWords}</p>
          <p className="mt-1 text-sm text-gray-500">Unique Words</p>
        </div>
      </div>

      {/* Top words */}
      <WordList title="Top Words" words={results.topWords} />

      {/* Filler words */}
      <WordList title="Filler Words" words={results.fillerWords} />

      {/* Transcript */}
      <TranscriptPreview transcript={results.transcript} />

      {/* Download button */}
      <button
        onClick={handleDownloadJson}
        className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 transition-colors flex items-center justify-center gap-2"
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
            d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
          />
        </svg>
        Download as JSON
      </button>
    </div>
  );
}
