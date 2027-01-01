import { generateCrossword } from '../engine/crosswordGenerator';
import type {
  CrosswordPuzzle,
  Difficulty,
  Language,
  ThemeId,
  ThemeMeta,
} from '../types/crossword';
import { BANKS_A, type CategoryBank } from './banksA';
import { BANKS_B } from './banksB';
import { BANKS_C } from './banksC';

export const THEMES: ThemeMeta[] = [
  { id: 'general', name: { es: 'Cultura General', en: 'General Knowledge' } },
  { id: 'animals', name: { es: 'Animales', en: 'Animals' } },
  { id: 'cities', name: { es: 'Ciudades', en: 'Cities' } },
  { id: 'countries', name: { es: 'Países', en: 'Countries' } },
  { id: 'nature', name: { es: 'Naturaleza', en: 'Nature' } },
  { id: 'science', name: { es: 'Ciencia', en: 'Science' } },
  { id: 'history', name: { es: 'Historia', en: 'History' } },
  { id: 'technology', name: { es: 'Tecnología', en: 'Technology' } },
  { id: 'sports', name: { es: 'Deportes', en: 'Sports' } },
  { id: 'culture', name: { es: 'Arte y Cocina', en: 'Art & Food' } },
  { id: 'famous', name: { es: 'Famosos', en: 'Famous People' } },
  { id: 'astronomy', name: { es: 'Astronomía', en: 'Astronomy' } },
];

export const TARGET_WORDS_BY_DIFFICULTY: Record<Difficulty, number> = {
  1: 10,
  2: 20,
  3: 30,
};

const LEVEL_CONFIG: Record<Difficulty, { targetWords: number; maxSpan: number }> = {
  1: { targetWords: 10, maxSpan: 15 },
  2: { targetWords: 20, maxSpan: 22 },
  3: { targetWords: 30, maxSpan: 28 },
};

const WORD_BANKS: Record<ThemeId, CategoryBank> = {
  ...BANKS_A,
  ...BANKS_B,
  ...BANKS_C,
};

const puzzleCache = new Map<string, CrosswordPuzzle>();

export function makePuzzleId(language: Language, themeId: ThemeId, difficulty: Difficulty): string {
  return `${language}-${themeId}-${difficulty}`;
}

export function getPuzzle(
  language: Language,
  themeId: ThemeId,
  difficulty: Difficulty,
  seed = 0,
): CrosswordPuzzle {
  const id = makePuzzleId(language, themeId, difficulty);
  const normalizedSeed = seed > 0 ? Math.floor(seed) : 0;
  const cacheKey = normalizedSeed > 0 ? `${id}#${normalizedSeed}` : id;
  const cached = puzzleCache.get(cacheKey);
  if (cached) return cached;

  const entries =
    normalizedSeed > 0
      ? [
          ...WORD_BANKS[themeId][1][language],
          ...WORD_BANKS[themeId][2][language],
          ...WORD_BANKS[themeId][3][language],
        ]
      : WORD_BANKS[themeId][difficulty][language];
  const cfg = LEVEL_CONFIG[difficulty];
  const puzzle = generateCrossword({
    id,
    themeId,
    difficulty,
    language,
    entries,
    targetWords: cfg.targetWords,
    maxSpan: cfg.maxSpan,
    seed: normalizedSeed,
  });

  puzzleCache.set(cacheKey, puzzle);
  return puzzle;
}

export function getAllPuzzlesForLanguage(language: Language): CrosswordPuzzle[] {
  const result: CrosswordPuzzle[] = [];
  for (const theme of THEMES) {
    for (const diff of [1, 2, 3] as Difficulty[]) {
      result.push(getPuzzle(language, theme.id, diff));
    }
  }
  return result;
}

export function getPuzzleById(id: string): CrosswordPuzzle | null {
  const parts = id.split('-');
  if (parts.length !== 3) return null;
  const [lang, themeId, diffStr] = parts;
  if (lang !== 'es' && lang !== 'en') return null;
  if (!THEMES.some((t) => t.id === themeId)) return null;
  const diff = Number(diffStr);
  if (diff !== 1 && diff !== 2 && diff !== 3) return null;
  return getPuzzle(lang, themeId as ThemeId, diff as Difficulty);
}

export function getThemeMeta(themeId: ThemeId): ThemeMeta {
  return THEMES.find((t) => t.id === themeId) ?? THEMES[0];
}
