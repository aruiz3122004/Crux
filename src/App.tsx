import { useCallback, useEffect, useMemo, useState } from 'react';
import { LibraryView } from './components/LibraryView';
import { OfflineBanner } from './components/OfflineBanner';
import { PuzzleView } from './components/PuzzleView';
import { TopBar } from './components/TopBar';
import { TRANSLATIONS } from './data/i18n';
import { getPuzzle, getThemeMeta, makePuzzleId } from './data/puzzles';
import {
  hydrateFromNoSqlDb,
  upsertPreferencesDoc,
  upsertProgressDoc,
} from './db/localNoSqlDb';
import { evaluateBoard } from './engine/gameLogic';
import type {
  CrosswordPuzzle,
  Difficulty,
  Language,
  PuzzleProgress,
  StoredAppState,
  ThemeId,
} from './types/crossword';
import { loadAppState, saveAppState } from './utils/storage';

interface ActiveSelection {
  themeId: ThemeId;
  difficulty: Difficulty;
}

export default function App() {
  const [appState, setAppState] = useState<StoredAppState>(() => loadAppState());
  const [activeSelection, setActiveSelection] = useState<ActiveSelection | null>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        return { themeId: 'general', difficulty: 1 };
      }
    }
    return null;
  });
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const { language, darkMode, soundEnabled, lastPuzzleId } = appState.preferences;
  const t = TRANSLATIONS[language];

  // Hydrate player state from local IndexedDB NoSQL database on startup
  useEffect(() => {
    let active = true;
    hydrateFromNoSqlDb().then((hydrated) => {
      if (active) {
        setAppState(hydrated);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Keep synchronous localStorage mirror updated alongside IndexedDB
  useEffect(() => {
    saveAppState(appState);
  }, [appState]);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', darkMode ? '#111214' : '#F7F7F5');
    }
  }, [darkMode]);

  useEffect(() => {
    document.body.dataset.state = activeSelection ? 'playing' : 'library';
  }, [activeSelection]);

  const activePuzzleId = activeSelection
    ? makePuzzleId(language, activeSelection.themeId, activeSelection.difficulty)
    : null;
  const activeSeed = activePuzzleId ? (appState.progress[activePuzzleId]?.seed ?? 0) : 0;

  const activePuzzle = useMemo(() => {
    if (!activeSelection) return null;
    return getPuzzle(language, activeSelection.themeId, activeSelection.difficulty, activeSeed);
  }, [activeSelection, language, activeSeed]);

  const activeProgress = activePuzzle ? appState.progress[activePuzzle.id] : undefined;

  const handleSelectPuzzle = useCallback(
    (themeId: ThemeId, difficulty: Difficulty) => {
      const puzzleId = makePuzzleId(language, themeId, difficulty);
      setActiveSelection({ themeId, difficulty });
      setShowResetConfirm(false);
      setMobileMenuOpen(false);
      setAppState((prev) => {
        const nextPrefs = { ...prev.preferences, lastPuzzleId: puzzleId };
        void upsertPreferencesDoc(nextPrefs);
        return { ...prev, preferences: nextPrefs };
      });
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    },
    [language],
  );

  const handleChangeLanguage = useCallback(
    (nextLang: Language) => {
      if (nextLang === language) return;
      setAppState((prev) => {
        const nextPrefs = {
          ...prev.preferences,
          language: nextLang,
          lastPuzzleId: activeSelection
            ? makePuzzleId(nextLang, activeSelection.themeId, activeSelection.difficulty)
            : prev.preferences.lastPuzzleId,
        };
        void upsertPreferencesDoc(nextPrefs);
        return { ...prev, preferences: nextPrefs };
      });
    },
    [language, activeSelection],
  );

  const handleToggleDarkMode = useCallback(() => {
    setAppState((prev) => {
      const nextPrefs = { ...prev.preferences, darkMode: !prev.preferences.darkMode };
      void upsertPreferencesDoc(nextPrefs);
      return { ...prev, preferences: nextPrefs };
    });
  }, []);

  const handleUpdateEntries = useCallback(
    (puzzle: CrosswordPuzzle, entries: Record<string, string>, solved: boolean) => {
      const now = Date.now();
      const evalRes = evaluateBoard(puzzle, entries);

      setAppState((prev) => {
        const existing = prev.progress[puzzle.id];
        const nextDoc: PuzzleProgress = {
          puzzleId: puzzle.id,
          entries,
          correctWords: evalRes.correctWordCount,
          totalWords: evalRes.totalWords,
          progressPercent: evalRes.progressPercent,
          completed: solved || Boolean(existing?.completed),
          completedAt: solved ? (existing?.completedAt ?? now) : existing?.completedAt,
          elapsedSeconds: existing?.elapsedSeconds ?? 0,
          updatedAt: now,
          seed: existing?.seed,
        };
        const nextPrefs = { ...prev.preferences, lastPuzzleId: puzzle.id };

        void upsertProgressDoc(nextDoc);
        void upsertPreferencesDoc(nextPrefs);

        return {
          ...prev,
          preferences: nextPrefs,
          progress: {
            ...prev.progress,
            [puzzle.id]: nextDoc,
          },
        };
      });
    },
    [],
  );

  const handleTickSecond = useCallback((puzzle: CrosswordPuzzle) => {
    setAppState((prev) => {
      const existing = prev.progress[puzzle.id];
      const nextDoc: PuzzleProgress = {
        puzzleId: puzzle.id,
        entries: existing?.entries ?? {},
        correctWords: existing?.correctWords ?? 0,
        totalWords: puzzle.words.length,
        progressPercent: existing?.progressPercent ?? 0,
        completed: Boolean(existing?.completed),
        completedAt: existing?.completedAt,
        elapsedSeconds: (existing?.elapsedSeconds ?? 0) + 1,
        updatedAt: existing?.updatedAt ?? Date.now(),
        seed: existing?.seed,
      };
      // Persist elapsed timer to IndexedDB every 5 seconds to avoid excessive disk churn
      if (nextDoc.elapsedSeconds % 5 === 0) {
        void upsertProgressDoc(nextDoc);
      }
      return {
        ...prev,
        progress: {
          ...prev.progress,
          [puzzle.id]: nextDoc,
        },
      };
    });
  }, []);

  const handleResetPuzzle = useCallback((puzzle: CrosswordPuzzle) => {
    setAppState((prev) => {
      const existing = prev.progress[puzzle.id];
      const nextDoc: PuzzleProgress = {
        puzzleId: puzzle.id,
        entries: {},
        correctWords: 0,
        totalWords: puzzle.words.length,
        progressPercent: 0,
        completed: false,
        completedAt: undefined,
        elapsedSeconds: 0,
        updatedAt: Date.now(),
        seed: existing?.seed,
      };
      void upsertProgressDoc(nextDoc);
      return {
        ...prev,
        progress: {
          ...prev.progress,
          [puzzle.id]: nextDoc,
        },
      };
    });
  }, []);

  const handleShufflePuzzle = useCallback((puzzle: CrosswordPuzzle) => {
    setShowResetConfirm(false);
    setAppState((prev) => {
      const existing = prev.progress[puzzle.id];
      let nextSeed = Math.floor(Math.random() * 0x7ffffffe) + 1;
      if (existing?.seed && nextSeed === existing.seed) {
        nextSeed = (nextSeed % 0x7ffffffe) + 1;
      }
      const nextDoc: PuzzleProgress = {
        puzzleId: puzzle.id,
        entries: {},
        correctWords: 0,
        totalWords: puzzle.words.length,
        progressPercent: 0,
        completed: false,
        completedAt: undefined,
        elapsedSeconds: 0,
        updatedAt: Date.now(),
        seed: nextSeed,
      };
      void upsertProgressDoc(nextDoc);
      return {
        ...prev,
        progress: {
          ...prev.progress,
          [puzzle.id]: nextDoc,
        },
      };
    });
  }, []);

  const handleBackToLibrary = useCallback(() => {
    setActiveSelection(null);
    setShowResetConfirm(false);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const puzzleTitle = activePuzzle
    ? getThemeMeta(activePuzzle.themeId).name[language]
    : undefined;

  const livePercent = activePuzzle
    ? activeProgress
      ? evaluateBoard(activePuzzle, activeProgress.entries).progressPercent
      : 0
    : 0;

  const puzzleDifficultyLabel = activePuzzle
    ? t.difficultyLabel[activePuzzle.difficulty]
    : undefined;

  return (
    <div className="min-h-dvh bg-[#F7F7F5] dark:bg-[#111214] text-[#141413] dark:text-zinc-100 transition-colors duration-150">
      <OfflineBanner t={t} />
      <TopBar
        t={t}
        language={language}
        darkMode={darkMode}
        mode={activePuzzle ? 'puzzle' : 'library'}
        puzzleTitle={puzzleTitle}
        puzzleDifficultyLabel={puzzleDifficultyLabel}
        puzzlePercent={livePercent}
        mobileMenuOpen={mobileMenuOpen}
        onOpenMobileMenu={() => setMobileMenuOpen(true)}
        onBack={handleBackToLibrary}
        onRequestReset={() => setShowResetConfirm(true)}
        onShufflePuzzle={activePuzzle ? () => handleShufflePuzzle(activePuzzle) : undefined}
        onChangeLanguage={handleChangeLanguage}
        onToggleDarkMode={handleToggleDarkMode}
      />

      {activePuzzle ? (
        <PuzzleView
          puzzle={activePuzzle}
          progress={activeProgress}
          language={language}
          darkMode={darkMode}
          soundEnabled={soundEnabled}
          t={t}
          mobileMenuOpen={mobileMenuOpen}
          onCloseMobileMenu={() => setMobileMenuOpen(false)}
          onChangeLanguage={handleChangeLanguage}
          onToggleDarkMode={handleToggleDarkMode}
          onRequestReset={() => setShowResetConfirm(true)}
          showResetConfirm={showResetConfirm}
          onCloseResetConfirm={() => setShowResetConfirm(false)}
          onUpdateEntries={handleUpdateEntries}
          onTickSecond={handleTickSecond}
          onResetPuzzle={handleResetPuzzle}
          onBackToLibrary={handleBackToLibrary}
          onSelectPuzzle={handleSelectPuzzle}
        />
      ) : (
        <LibraryView
          t={t}
          language={language}
          progress={appState.progress}
          lastPuzzleId={lastPuzzleId}
          onSelectPuzzle={handleSelectPuzzle}
        />
      )}
    </div>
  );
}
