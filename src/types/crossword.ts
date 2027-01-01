export type Language = 'es' | 'en';

export type Difficulty = 1 | 2 | 3;

export type ThemeId =
  | 'general'
  | 'animals'
  | 'cities'
  | 'countries'
  | 'nature'
  | 'science'
  | 'history'
  | 'technology'
  | 'sports'
  | 'culture'
  | 'famous'
  | 'astronomy';

export type Direction = 'across' | 'down';

export type WordStatus = 'empty' | 'incomplete' | 'correct' | 'incorrect';

export interface WordEntry {
  word: string;
  clue: string;
}

export interface PlacedWord {
  id: string;
  number: number;
  direction: Direction;
  word: string;
  clue: string;
  row: number;
  col: number;
  length: number;
}

export interface CrosswordCell {
  row: number;
  col: number;
  letter: string | null;
  number: number | null;
  acrossId: string | null;
  downId: string | null;
}

export interface CrosswordPuzzle {
  id: string;
  themeId: ThemeId;
  difficulty: Difficulty;
  language: Language;
  rows: number;
  cols: number;
  cells: CrosswordCell[][];
  words: PlacedWord[];
  totalPlayableCells: number;
}

export interface PuzzleProgress {
  puzzleId: string;
  entries: Record<string, string>;
  correctWords: number;
  totalWords: number;
  progressPercent: number;
  completed: boolean;
  completedAt?: number;
  elapsedSeconds: number;
  updatedAt: number;
  seed?: number;
}

export interface AppPreferences {
  language: Language;
  darkMode: boolean;
  soundEnabled: boolean;
  lastPuzzleId: string | null;
}

export interface StoredAppState {
  version: number;
  preferences: AppPreferences;
  progress: Record<string, PuzzleProgress>;
}

export interface ThemeMeta {
  id: ThemeId;
  name: Record<Language, string>;
}
