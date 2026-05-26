export interface WordCount {
  word: string;
  count: number;
}

export interface AnalysisResult {
  id: string;
  transcript: string;
  topWords: WordCount[];
  fillerWords: WordCount[];
  totalWords: number;
  uniqueWords: number;
  analyzedAt: string; // ISO timestamp
}

export interface ErrorResponse {
  error: string;
  code:
    | 'INVALID_FILE_TYPE'
    | 'FILE_TOO_LARGE'
    | 'TRANSCRIPTION_FAILED'
    | 'ANALYSIS_FAILED'
    | 'STORAGE_ERROR';
}

export interface TextStats {
  topWords: WordCount[];
  fillerWords: WordCount[];
  totalWords: number;
  uniqueWords: number;
}
