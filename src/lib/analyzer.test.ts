import { describe, it, expect } from 'vitest';
import { tokenize, normalize, totalWords, removeStopwords, countFrequency, uniqueWords, detectFillers, analyzeText } from './analyzer';
import { STOPWORDS } from './stopwords';
import { FILLER_WORDS } from '@/constants';

describe('tokenize', () => {
  it('splits text on whitespace', () => {
    expect(tokenize('hello world')).toEqual(['hello', 'world']);
  });

  it('handles multiple spaces between words', () => {
    expect(tokenize('hello   world')).toEqual(['hello', 'world']);
  });

  it('handles tabs and newlines', () => {
    expect(tokenize('hello\tworld\nfoo')).toEqual(['hello', 'world', 'foo']);
  });

  it('returns empty array for empty string', () => {
    expect(tokenize('')).toEqual([]);
  });

  it('returns empty array for whitespace-only string', () => {
    expect(tokenize('   \t\n  ')).toEqual([]);
  });

  it('handles leading and trailing whitespace', () => {
    expect(tokenize('  hello world  ')).toEqual(['hello', 'world']);
  });

  it('preserves punctuation in tokens', () => {
    expect(tokenize('hello, world!')).toEqual(['hello,', 'world!']);
  });
});

describe('normalize', () => {
  it('lowercases all tokens', () => {
    expect(normalize(['Hello', 'WORLD'])).toEqual(['hello', 'world']);
  });

  it('removes punctuation characters', () => {
    expect(normalize(['hello,', 'world!', 'foo.'])).toEqual(['hello', 'world', 'foo']);
  });

  it('retains hyphens and apostrophes', () => {
    expect(normalize(["don't", 'well-known'])).toEqual(["don't", 'well-known']);
  });

  it('retains digits', () => {
    expect(normalize(['abc123', '42'])).toEqual(['abc123', '42']);
  });

  it('filters out tokens that become empty after punctuation removal', () => {
    expect(normalize(['...', '!!!', '---'])).toEqual(['---']);
  });

  it('handles mixed case with punctuation', () => {
    expect(normalize(['Hello!', 'WORLD,', "It's"])).toEqual(['hello', 'world', "it's"]);
  });

  it('returns empty array for empty input', () => {
    expect(normalize([])).toEqual([]);
  });
});

describe('totalWords', () => {
  it('counts cleaned tokens', () => {
    expect(totalWords('Hello World')).toBe(2);
  });

  it('returns 0 for empty string', () => {
    expect(totalWords('')).toBe(0);
  });

  it('excludes tokens that become empty after normalization', () => {
    expect(totalWords('hello ... world')).toBe(2);
  });

  it('counts words with punctuation correctly', () => {
    expect(totalWords("It's a well-known fact!")).toBe(4);
  });
});

describe('removeStopwords', () => {
  it('removes common stopwords', () => {
    const tokens = ['the', 'cat', 'is', 'on', 'the', 'mat'];
    const result = removeStopwords(tokens);
    expect(result).toEqual(['cat', 'mat']);
  });

  it('preserves non-stopwords', () => {
    const tokens = ['revolution', 'technology', 'innovation'];
    expect(removeStopwords(tokens)).toEqual(['revolution', 'technology', 'innovation']);
  });

  it('returns empty array when all tokens are stopwords', () => {
    const tokens = ['the', 'is', 'a', 'an', 'and', 'or'];
    expect(removeStopwords(tokens)).toEqual([]);
  });

  it('returns empty array for empty input', () => {
    expect(removeStopwords([])).toEqual([]);
  });

  it('handles tokens with apostrophes that are stopwords', () => {
    const tokens = ["don't", "can't", 'hello'];
    const result = removeStopwords(tokens);
    expect(result).toEqual(['hello']);
  });
});

describe('countFrequency', () => {
  it('counts word frequencies correctly', () => {
    const tokens = ['hello', 'world', 'hello', 'hello', 'world'];
    const result = countFrequency(tokens);
    expect(result).toEqual([
      { word: 'hello', count: 3 },
      { word: 'world', count: 2 },
    ]);
  });

  it('sorts results descending by count', () => {
    const tokens = ['a', 'b', 'b', 'c', 'c', 'c'];
    const result = countFrequency(tokens);
    expect(result[0].count).toBeGreaterThanOrEqual(result[1].count);
    expect(result[1].count).toBeGreaterThanOrEqual(result[2].count);
  });

  it('limits results to top 20', () => {
    // Create 25 distinct words with varying frequencies
    const tokens: string[] = [];
    for (let i = 0; i < 25; i++) {
      const word = `word${i}`;
      for (let j = 0; j <= i; j++) {
        tokens.push(word);
      }
    }
    const result = countFrequency(tokens);
    expect(result.length).toBe(20);
  });

  it('returns empty array for empty input', () => {
    expect(countFrequency([])).toEqual([]);
  });

  it('handles single token', () => {
    expect(countFrequency(['hello'])).toEqual([{ word: 'hello', count: 1 }]);
  });

  it('all counts are positive', () => {
    const tokens = ['apple', 'banana', 'apple', 'cherry'];
    const result = countFrequency(tokens);
    for (const entry of result) {
      expect(entry.count).toBeGreaterThanOrEqual(1);
    }
  });
});

describe('uniqueWords', () => {
  it('counts distinct tokens', () => {
    const tokens = ['hello', 'world', 'hello', 'foo'];
    expect(uniqueWords(tokens)).toBe(3);
  });

  it('returns 0 for empty input', () => {
    expect(uniqueWords([])).toBe(0);
  });

  it('returns 1 for all identical tokens', () => {
    expect(uniqueWords(['hello', 'hello', 'hello'])).toBe(1);
  });

  it('unique words is always <= total tokens', () => {
    const tokens = ['a', 'b', 'a', 'c', 'b', 'a'];
    expect(uniqueWords(tokens)).toBeLessThanOrEqual(tokens.length);
  });
});

describe('STOPWORDS set', () => {
  it('contains common English stopwords', () => {
    expect(STOPWORDS.has('the')).toBe(true);
    expect(STOPWORDS.has('is')).toBe(true);
    expect(STOPWORDS.has('a')).toBe(true);
    expect(STOPWORDS.has('an')).toBe(true);
    expect(STOPWORDS.has('and')).toBe(true);
    expect(STOPWORDS.has('or')).toBe(true);
    expect(STOPWORDS.has('but')).toBe(true);
    expect(STOPWORDS.has('in')).toBe(true);
    expect(STOPWORDS.has('on')).toBe(true);
    expect(STOPWORDS.has('at')).toBe(true);
    expect(STOPWORDS.has('to')).toBe(true);
    expect(STOPWORDS.has('for')).toBe(true);
    expect(STOPWORDS.has('of')).toBe(true);
    expect(STOPWORDS.has('with')).toBe(true);
  });

  it('has a comprehensive size (150-200 words)', () => {
    expect(STOPWORDS.size).toBeGreaterThanOrEqual(150);
    expect(STOPWORDS.size).toBeLessThanOrEqual(200);
  });

  it('does not contain meaningful content words', () => {
    expect(STOPWORDS.has('revolution')).toBe(false);
    expect(STOPWORDS.has('technology')).toBe(false);
    expect(STOPWORDS.has('computer')).toBe(false);
  });
});

describe('detectFillers', () => {
  it('detects single-word fillers (um, uh, like, basically)', () => {
    const tokens = ['um', 'the', 'uh', 'revolution', 'like', 'basically'];
    const result = detectFillers(tokens);
    expect(result).toEqual([
      { word: 'um', count: 1 },
      { word: 'uh', count: 1 },
      { word: 'like', count: 1 },
      { word: 'basically', count: 1 },
    ]);
  });

  it('returns empty array when no fillers present', () => {
    const tokens = ['the', 'revolution', 'is', 'here', 'today'];
    const result = detectFillers(tokens);
    expect(result).toEqual([]);
  });

  it('sorts results descending by count', () => {
    const tokens = ['um', 'like', 'um', 'um', 'like', 'uh'];
    const result = detectFillers(tokens);
    expect(result[0]).toEqual({ word: 'um', count: 3 });
    expect(result[1]).toEqual({ word: 'like', count: 2 });
    expect(result[2]).toEqual({ word: 'uh', count: 1 });
    // Verify ordering property
    for (let i = 0; i < result.length - 1; i++) {
      expect(result[i].count).toBeGreaterThanOrEqual(result[i + 1].count);
    }
  });

  it('only includes words from FILLER_WORDS set', () => {
    const tokens = ['um', 'revolution', 'basically', 'technology', 'well', 'computer'];
    const result = detectFillers(tokens);
    for (const entry of result) {
      expect(FILLER_WORDS).toContain(entry.word);
    }
    expect(result.length).toBe(3); // um, basically, well
  });

  it('handles empty input', () => {
    const result = detectFillers([]);
    expect(result).toEqual([]);
  });

  it('counts repeated fillers correctly', () => {
    const tokens = ['actually', 'actually', 'actually', 'honestly', 'honestly'];
    const result = detectFillers(tokens);
    expect(result).toEqual([
      { word: 'actually', count: 3 },
      { word: 'honestly', count: 2 },
    ]);
  });

  it('detects fillers that are also stopwords (runs before stopword removal)', () => {
    // Words like "so", "well", "right" may overlap with stopwords
    // detectFillers should still count them since it runs before stopword removal
    const tokens = ['so', 'well', 'right', 'the', 'cat'];
    const result = detectFillers(tokens);
    const fillerWords = result.map(r => r.word);
    expect(fillerWords).toContain('so');
    expect(fillerWords).toContain('well');
    expect(fillerWords).toContain('right');
  });
});


describe('analyzeText', () => {
  it('processes a realistic sentence through the full pipeline', () => {
    const transcript = 'Um basically the AI um revolution is here and it is basically transforming the world';
    const result = analyzeText(transcript);

    // Should have topWords (stopwords removed, sorted descending)
    expect(result.topWords.length).toBeGreaterThan(0);
    // Should detect fillers
    expect(result.fillerWords.length).toBeGreaterThan(0);
    // totalWords should count all cleaned tokens
    expect(result.totalWords).toBe(15);
    // uniqueWords should count distinct tokens
    expect(result.uniqueWords).toBeLessThanOrEqual(result.totalWords);
  });

  it('returns correct topWords sorted descending by count', () => {
    const transcript = 'apple banana apple cherry apple banana';
    const result = analyzeText(transcript);

    expect(result.topWords[0]).toEqual({ word: 'apple', count: 3 });
    expect(result.topWords[1]).toEqual({ word: 'banana', count: 2 });
    expect(result.topWords[2]).toEqual({ word: 'cherry', count: 1 });

    // Verify descending order
    for (let i = 0; i < result.topWords.length - 1; i++) {
      expect(result.topWords[i].count).toBeGreaterThanOrEqual(result.topWords[i + 1].count);
    }
  });

  it('returns correct fillerWords', () => {
    const transcript = 'um the revolution um is uh basically here';
    const result = analyzeText(transcript);

    const fillerMap = new Map(result.fillerWords.map(f => [f.word, f.count]));
    expect(fillerMap.get('um')).toBe(2);
    expect(fillerMap.get('uh')).toBe(1);
    expect(fillerMap.get('basically')).toBe(1);

    // All filler words should be from the FILLER_WORDS set
    for (const entry of result.fillerWords) {
      expect(FILLER_WORDS).toContain(entry.word);
    }
  });

  it('computes totalWords and uniqueWords correctly', () => {
    const transcript = 'hello world hello foo world hello';
    const result = analyzeText(transcript);

    expect(result.totalWords).toBe(6);
    expect(result.uniqueWords).toBe(3); // hello, world, foo
    expect(result.uniqueWords).toBeLessThanOrEqual(result.totalWords);
  });

  it('handles empty string input', () => {
    const result = analyzeText('');

    expect(result.topWords).toEqual([]);
    expect(result.fillerWords).toEqual([]);
    expect(result.totalWords).toBe(0);
    expect(result.uniqueWords).toBe(0);
  });

  it('topWords excludes stopwords', () => {
    const transcript = 'the cat is on the mat and the dog is in the house';
    const result = analyzeText(transcript);

    for (const entry of result.topWords) {
      expect(STOPWORDS.has(entry.word)).toBe(false);
    }
  });

  it('topWords is limited to 20 entries', () => {
    // Generate a transcript with more than 20 distinct meaningful words
    const words: string[] = [];
    for (let i = 0; i < 25; i++) {
      words.push(`word${i}`);
    }
    const transcript = words.join(' ');
    const result = analyzeText(transcript);

    expect(result.topWords.length).toBeLessThanOrEqual(20);
  });
});
