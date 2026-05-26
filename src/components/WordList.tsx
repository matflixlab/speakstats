'use client';

import type { WordCount } from '@/lib/types';

interface WordListProps {
  title: string;
  words: WordCount[];
}

export default function WordList({ title, words }: WordListProps) {
  if (words.length === 0) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
        <p className="mt-3 text-sm text-gray-500">No words to display.</p>
      </div>
    );
  }

  const maxCount = words[0].count;

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
      <ul className="mt-4 space-y-2">
        {words.map(({ word, count }) => (
          <li key={word} className="flex items-center gap-3">
            <span className="w-24 truncate text-sm font-medium text-gray-700">
              {word}
            </span>
            <div className="flex-1 h-5 bg-gray-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-500 rounded-full transition-all"
                style={{ width: `${(count / maxCount) * 100}%` }}
              />
            </div>
            <span className="w-10 text-right text-sm text-gray-600 tabular-nums">
              {count}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
