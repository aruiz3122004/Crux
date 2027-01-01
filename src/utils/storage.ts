import type { AppPreferences, PuzzleProgress, StoredAppState } from '../types/crossword';

const STORAGE_KEY = 'crux_crossword_state_v2';
const LEGACY_KEY = 'crux_crossword_state_v1';

export const DEFAULT_PREFERENCES: AppPreferences = {
  language: 'es',
  darkMode: false,
  soundEnabled: true,
  lastPuzzleId: null,
};

export function createDefaultState(): StoredAppState {
  return {
    version: 2,
    preferences: { ...DEFAULT_PREFERENCES },
    progress: {},
  };
}

export function parseStoredState(raw: string | null): StoredAppState {
  if (!raw) return createDefaultState();
  try {
    const parsed = JSON.parse(raw) as Partial<StoredAppState>;
    const prefs = parsed.preferences ?? ({} as Partial<AppPreferences>);
    const language = prefs.language === 'en' ? 'en' : 'es';
    const darkMode = Boolean(prefs.darkMode);
    const soundEnabled = prefs.soundEnabled !== undefined ? Boolean(prefs.soundEnabled) : true;
    const lastPuzzleId = typeof prefs.lastPuzzleId === 'string' ? prefs.lastPuzzleId : null;

    const progress: Record<string, PuzzleProgress> = {};
    if (parsed.progress && typeof parsed.progress === 'object') {
      for (const [id, item] of Object.entries(parsed.progress)) {
        if (!item || typeof item !== 'object') continue;
        const entries: Record<string, string> = {};
        if (item.entries && typeof item.entries === 'object') {
          for (const [k, v] of Object.entries(item.entries)) {
            if (typeof v === 'string' && v.length > 0) {
              entries[k] = v[0].toUpperCase();
            }
          }
        }
        const totalWords = typeof item.totalWords === 'number' && item.totalWords > 0 ? item.totalWords : 10;
        const correctWords =
          typeof item.correctWords === 'number' && item.correctWords >= 0 ? item.correctWords : 0;
        const progressPercent =
          typeof item.progressPercent === 'number'
            ? Math.max(0, Math.min(100, Math.round(item.progressPercent)))
            : item.completed
              ? 100
              : Math.round((correctWords / totalWords) * 100);

        const seed =
          typeof item.seed === 'number' && item.seed > 0 ? Math.floor(item.seed) : undefined;

        progress[id] = {
          puzzleId: id,
          entries,
          correctWords,
          totalWords,
          progressPercent,
          completed: Boolean(item.completed),
          completedAt: typeof item.completedAt === 'number' ? item.completedAt : undefined,
          elapsedSeconds:
            typeof item.elapsedSeconds === 'number' && item.elapsedSeconds >= 0
              ? item.elapsedSeconds
              : 0,
          updatedAt: typeof item.updatedAt === 'number' ? item.updatedAt : Date.now(),
          seed,
        };
      }
    }

    return {
      version: 2,
      preferences: { language, darkMode, soundEnabled, lastPuzzleId },
      progress,
    };
  } catch {
    return createDefaultState();
  }
}

export function loadAppState(): StoredAppState {
  if (typeof window === 'undefined') return createDefaultState();
  try {
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ?? window.localStorage.getItem(LEGACY_KEY);
    return parseStoredState(raw);
  } catch {
    return createDefaultState();
  }
}

export function saveAppState(state: StoredAppState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors cleanly
  }
}
