export const FILLER_WORDS: string[] = [
  'um',
  'uh',
  'like',
  'basically',
  'actually',
  'literally',
  'honestly',
  'right',
  'you know',
  'i mean',
  'sort of',
  'kind of',
  'well',
  'so',
  'anyway',
  'obviously',
];

export const ACCEPTED_MIME_TYPES: string[] = [
  'audio/mpeg',
  'audio/wav',
  'audio/x-m4a',
  'video/mp4',
];

export const MAX_FILE_SIZE_MB = 100;

export const FILE_EXTENSION_TO_MIME: Record<string, string> = {
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.m4a': 'audio/x-m4a',
  '.mp4': 'video/mp4',
};

export const MIME_TO_FILE_EXTENSION: Record<string, string> = {
  'audio/mpeg': '.mp3',
  'audio/wav': '.wav',
  'audio/x-m4a': '.m4a',
  'video/mp4': '.mp4',
};
