'use client';

import { useState, useRef, useEffect } from 'react';

interface TranscriptPreviewProps {
  transcript: string;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export default function TranscriptPreview({ transcript }: TranscriptPreviewProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);

  const previewLength = 200;
  const isLong = transcript.length > previewLength;
  const displayText = isExpanded || !isLong
    ? transcript
    : transcript.slice(0, previewLength) + '…';

  // Use textContent approach for safe rendering
  useEffect(() => {
    if (contentRef.current) {
      contentRef.current.textContent = displayText;
    }
  }, [displayText]);

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900">Transcript</h3>
        {isLong && (
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="text-sm font-medium text-blue-600 hover:text-blue-700 transition-colors"
          >
            {isExpanded ? 'Show less' : 'Show more'}
          </button>
        )}
      </div>
      <div
        ref={contentRef}
        className="mt-3 text-sm text-gray-700 leading-relaxed whitespace-pre-wrap break-words"
      />
    </div>
  );
}

export { escapeHtml };
