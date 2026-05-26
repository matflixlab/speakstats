'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import StatsDisplay from '@/components/StatsDisplay';
import type { AnalysisResult } from '@/lib/types';

export default function ResultsPage() {
  const [results, setResults] = useState<AnalysisResult | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    try {
      const stored = sessionStorage.getItem('speechstats-results');
      if (stored) {
        setResults(JSON.parse(stored));
      }
    } catch {
      // sessionStorage unavailable or invalid JSON
    } finally {
      setLoading(false);
    }
  }, []);

  if (loading) {
    return (
      <main className="flex min-h-screen flex-col items-center px-4 py-12 sm:py-16">
        <div className="w-full max-w-xl text-center">
          <p className="text-gray-500">Loading results...</p>
        </div>
      </main>
    );
  }

  if (!results) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center px-4 py-12 sm:py-16">
        <div className="max-w-md text-center">
          <h1 className="text-2xl font-bold text-gray-900">No results found</h1>
          <p className="mt-3 text-gray-600">
            Upload an audio or video file to see your speech analytics.
          </p>
          <Link
            href="/upload"
            className="mt-6 inline-block rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 transition-colors"
          >
            Go to Upload
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen flex-col items-center px-4 py-12 sm:py-16">
      <div className="w-full max-w-xl">
        <Link
          href="/upload"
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
          Back to upload
        </Link>

        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Your Speech Stats
        </h1>
        <p className="mt-3 text-gray-600">
          Here&apos;s a breakdown of your speech patterns.
        </p>

        <div className="mt-8">
          <StatsDisplay results={results} />
        </div>
      </div>
    </main>
  );
}
