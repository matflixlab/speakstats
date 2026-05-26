/**
 * Text analysis pipeline for SpeechStats.
 * Handles tokenization, normalization, and word counting.
 */

import { FILLER_WORDS } from '@/constants';
import { STOPWORDS } from '@/lib/stopwords';
import type { WordCount, TextStats } from '@/lib/types';

/**
 * Splits text on whitespace boundaries and filters out empty strings.
 * 
 * @param text - Input text string (may be empty)
 * @returns Array of non-empty tokens (contiguous non-whitespace sequences)
 */
export function tokenize(text: string): string[] {
  return text.split(/\s+/).filter((token) => token.length > 0);
}

/**
 * Normalizes tokens by lowercasing and removing punctuation.
 * Retains only characters matching [a-z0-9'-].
 * Filters out any resulting empty strings.
 * 
 * @param tokens - Array of raw tokens
 * @returns Array of cleaned, lowercase tokens containing only [a-z0-9'-]
 */
export function normalize(tokens: string[]): string[] {
  return tokens
    .map((token) => token.toLowerCase())
    .map((token) => token.replace(/[^a-z0-9'-]/g, ''))
    .filter((token) => token.length > 0);
}

/**
 * Counts the total number of words after tokenization and normalization.
 * 
 * @param text - Input text string
 * @returns The number of cleaned tokens
 */
export function totalWords(text: string): number {
  const tokens = tokenize(text);
  const cleaned = normalize(tokens);
  return cleaned.length;
}

/**
 * Removes stopwords from a list of tokens.
 * 
 * @param tokens - Array of normalized tokens
 * @returns Array of tokens with stopwords removed
 */
export function removeStopwords(tokens: string[]): string[] {
  return tokens.filter((token) => !STOPWORDS.has(token));
}

/**
 * Counts the frequency of each token and returns results sorted
 * descending by count, limited to the top 20.
 * 
 * @param tokens - Array of normalized tokens (after stopword removal)
 * @returns Array of WordCount objects sorted descending by count, max 20 entries
 */
export function countFrequency(tokens: string[]): WordCount[] {
  const map = new Map<string, number>();
  for (const token of tokens) {
    map.set(token, (map.get(token) ?? 0) + 1);
  }
  return Array.from(map.entries())
    .map(([word, count]) => ({ word, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 20);
}

/**
 * Computes the number of unique (distinct) tokens before stopword removal.
 * 
 * @param tokens - Array of normalized, cleaned tokens
 * @returns Count of distinct tokens
 */
export function uniqueWords(tokens: string[]): number {
  return new Set(tokens).size;
}

/**
 * Detects filler words from a list of normalized tokens.
 * Matches tokens against the predefined FILLER_WORDS set and counts occurrences.
 * This should be called before stopword removal to ensure all fillers are counted.
 * 
 * @param tokens - Array of normalized, lowercase tokens
 * @returns Array of WordCount objects for detected fillers, sorted descending by count
 */
export function detectFillers(tokens: string[]): WordCount[] {
  const fillerSet = new Set(FILLER_WORDS);
  const counts = new Map<string, number>();

  for (const token of tokens) {
    if (fillerSet.has(token)) {
      counts.set(token, (counts.get(token) ?? 0) + 1);
    }
  }

  return Array.from(counts.entries())
    .map(([word, count]) => ({ word, count }))
    .sort((a, b) => b.count - a.count);
}


/**
 * Orchestrates the full text analysis pipeline:
 * tokenize → normalize → detectFillers → removeStopwords → countFrequency
 *
 * @param transcript - Raw transcript text string
 * @returns TextStats with topWords, fillerWords, totalWords, uniqueWords
 */
export function analyzeText(transcript: string): TextStats {
  // Step 1: Tokenize - split on whitespace
  const tokens = tokenize(transcript);
  // Step 2: Normalize - lowercase, remove punctuation
  const normalized = normalize(tokens);
  // Step 3: Detect fillers BEFORE stopword removal
  const fillerWords = detectFillers(normalized);
  // Step 4: Remove stopwords
  const meaningful = removeStopwords(normalized);
  // Step 5: Count frequency (already sorts and limits to 20)
  const topWords = countFrequency(meaningful);

  return {
    topWords,
    fillerWords,
    totalWords: normalized.length,
    uniqueWords: new Set(normalized).size,
  };
}
