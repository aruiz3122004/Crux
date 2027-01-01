import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Keyboard,
  Minus,
  Plus,
} from 'lucide-react';
import type { UIStrings } from '../data/i18n';
import { getThemeMeta } from '../data/puzzles';
import { normalizeLetter } from '../engine/crosswordGenerator';
import {
  cellKey,
  evaluateBoard,
  findWordAt,
  formatDuration,
  getAdjacentWord,
  getCellValidationMap,
  getNextCellInWord,
  getPrevCellInWord,
  getWordStatusMap,
  moveByArrow,
} from '../engine/gameLogic';
import type {
  CrosswordPuzzle,
  Difficulty,
  Direction,
  Language,
  PlacedWord,
  PuzzleProgress,
  ThemeId,
} from '../types/crossword';
import { playDeleteClick, playKeyClick, playVictoryChime } from '../utils/sound';
import { ClueListPanel } from './ClueListPanel';
import { CrosswordGrid } from './CrosswordGrid';
import { MobilePuzzleDrawer } from './MobilePuzzleDrawer';
import { OnScreenKeyboard } from './OnScreenKeyboard';

interface PuzzleViewProps {
  puzzle: CrosswordPuzzle;
  progress: PuzzleProgress | undefined;
  language: Language;
  darkMode: boolean;
  soundEnabled: boolean;
  t: UIStrings;
  mobileMenuOpen: boolean;
  onCloseMobileMenu: () => void;
  onChangeLanguage: (lang: Language) => void;
  onToggleDarkMode: () => void;
  onRequestReset: () => void;
  showResetConfirm: boolean;
  onCloseResetConfirm: () => void;
  onUpdateEntries: (
    puzzle: CrosswordPuzzle,
    entries: Record<string, string>,
    solved: boolean,
  ) => void;
  onTickSecond: (puzzle: CrosswordPuzzle) => void;
  onResetPuzzle: (puzzle: CrosswordPuzzle) => void;
  onBackToLibrary: () => void;
  onSelectPuzzle: (themeId: ThemeId, difficulty: Difficulty) => void;
}

const ZOOM_STEPS = [26, 32, 38, 44];

export function PuzzleView({
  puzzle,
  progress,
  language,
  darkMode,
  soundEnabled,
  t,
  mobileMenuOpen,
  onCloseMobileMenu,
  onChangeLanguage,
  onToggleDarkMode,
  onRequestReset,
  showResetConfirm,
  onCloseResetConfirm,
  onUpdateEntries,
  onTickSecond,
  onResetPuzzle,
  onBackToLibrary,
  onSelectPuzzle,
}: PuzzleViewProps) {
  const entries = progress?.entries ?? {};
  const isAlreadyCompleted = Boolean(progress?.completed);
  const elapsedSeconds = progress?.elapsedSeconds ?? 0;

  const initialWord = puzzle.words[0] ?? null;
  const [focusedCell, setFocusedCell] = useState<{ row: number; col: number }>(() =>
    initialWord ? { row: initialWord.row, col: initialWord.col } : { row: 0, col: 0 },
  );
  const [direction, setDirection] = useState<Direction>(initialWord?.direction ?? 'across');
  const [showDesktopKeyboard, setShowDesktopKeyboard] = useState(false);
  const [showVictoryModal, setShowVictoryModal] = useState(false);
  const [clueExpanded, setClueExpanded] = useState(false);
  const [viewportWidth, setViewportWidth] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1024,
  );
  const [zoomIndex, setZoomIndex] = useState<number>(1); // 32px default when panning

  useEffect(() => {
    const onResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Reset cursor & zoom when switching or regenerating puzzles
  useEffect(() => {
    const first = puzzle.words[0];
    if (first) {
      setFocusedCell({ row: first.row, col: first.col });
      setDirection(first.direction);
    }
    setShowVictoryModal(false);
    setClueExpanded(false);
    setZoomIndex(puzzle.difficulty === 3 ? 1 : 2);
  }, [puzzle]);

  useEffect(() => {
    if (isAlreadyCompleted || showVictoryModal || showResetConfirm) return;
    const timer = window.setInterval(() => {
      onTickSecond(puzzle);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [puzzle, isAlreadyCompleted, showVictoryModal, showResetConfirm, onTickSecond]);

  const activeWord: PlacedWord | null = useMemo(() => {
    return findWordAt(puzzle, focusedCell.row, focusedCell.col, direction);
  }, [puzzle, focusedCell, direction]);

  const wordStatuses = useMemo(() => getWordStatusMap(puzzle, entries), [puzzle, entries]);
  const cellValidationMap = useMemo(
    () => getCellValidationMap(puzzle, wordStatuses),
    [puzzle, wordStatuses],
  );
  const evaluation = useMemo(() => evaluateBoard(puzzle, entries), [puzzle, entries]);

  // Determine whether grid needs native scroll-pan + zoom (for 20/30-word grids on smaller screens)
  const isMobileViewport = viewportWidth < 1024;
  const needsPanZoom = isMobileViewport ? puzzle.cols > 11 : puzzle.cols > 18;
  const activeTileSizePx = needsPanZoom ? ZOOM_STEPS[zoomIndex] : null;

  const handleSelectCell = useCallback(
    (row: number, col: number) => {
      const cell = puzzle.cells[row]?.[col];
      if (!cell || cell.letter === null) return;

      if (focusedCell.row === row && focusedCell.col === col) {
        if (cell.acrossId && cell.downId) {
          setDirection((prev) => (prev === 'across' ? 'down' : 'across'));
        }
        return;
      }

      setFocusedCell({ row, col });
      if (direction === 'across' && !cell.acrossId && cell.downId) {
        setDirection('down');
      } else if (direction === 'down' && !cell.downId && cell.acrossId) {
        setDirection('across');
      }
    },
    [puzzle.cells, focusedCell, direction],
  );

  const handleSelectWord = useCallback((word: PlacedWord) => {
    setDirection(word.direction);
    setFocusedCell({ row: word.row, col: word.col });
  }, []);

  const handleToggleDirection = useCallback(() => {
    const cell = puzzle.cells[focusedCell.row]?.[focusedCell.col];
    if (!cell) return;
    if (cell.acrossId && cell.downId) {
      setDirection((prev) => (prev === 'across' ? 'down' : 'across'));
    } else if (activeWord) {
      const next = getAdjacentWord(puzzle, activeWord.id, 1);
      if (next) handleSelectWord(next);
    }
  }, [puzzle, focusedCell, activeWord, handleSelectWord]);

  const handleStepWord = useCallback(
    (delta: 1 | -1) => {
      const next = getAdjacentWord(puzzle, activeWord?.id ?? null, delta);
      if (next) handleSelectWord(next);
    },
    [puzzle, activeWord, handleSelectWord],
  );

  const handleLetterInput = useCallback(
    (rawLetter: string) => {
      const normalized = normalizeLetter(rawLetter, language);
      if (!normalized) return;

      const k = cellKey(focusedCell.row, focusedCell.col);
      const nextEntries = { ...entries, [k]: normalized };
      const nextEval = evaluateBoard(puzzle, nextEntries);

      onUpdateEntries(puzzle, nextEntries, nextEval.isSolved);

      if (nextEval.isSolved) {
        playVictoryChime(soundEnabled);
        setShowVictoryModal(true);
      } else {
        playKeyClick(soundEnabled);
        if (activeWord) {
          const nextCell = getNextCellInWord(activeWord, focusedCell.row, focusedCell.col);
          setFocusedCell(nextCell);
        }
      }
    },
    [language, focusedCell, entries, puzzle, onUpdateEntries, soundEnabled, activeWord],
  );

  const handleBackspace = useCallback(() => {
    const k = cellKey(focusedCell.row, focusedCell.col);
    if (entries[k]) {
      const nextEntries = { ...entries };
      delete nextEntries[k];
      onUpdateEntries(puzzle, nextEntries, false);
      playDeleteClick(soundEnabled);
      return;
    }

    if (activeWord) {
      const prev = getPrevCellInWord(activeWord, focusedCell.row, focusedCell.col);
      const prevKey = cellKey(prev.row, prev.col);
      const nextEntries = { ...entries };
      delete nextEntries[prevKey];
      onUpdateEntries(puzzle, nextEntries, false);
      setFocusedCell(prev);
      playDeleteClick(soundEnabled);
    }
  }, [focusedCell, entries, puzzle, onUpdateEntries, soundEnabled, activeWord]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (mobileMenuOpen) return;
      if (showResetConfirm || showVictoryModal) {
        if (e.key === 'Escape') {
          onCloseResetConfirm();
          setShowVictoryModal(false);
        }
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if (e.key === 'Backspace' || e.key === 'Delete') {
        e.preventDefault();
        handleBackspace();
        return;
      }

      if (e.key === ' ') {
        e.preventDefault();
        handleToggleDirection();
        return;
      }

      if (e.key === 'Tab' || e.key === 'Enter') {
        e.preventDefault();
        handleStepWord(e.shiftKey ? -1 : 1);
        return;
      }

      if (
        e.key === 'ArrowUp' ||
        e.key === 'ArrowDown' ||
        e.key === 'ArrowLeft' ||
        e.key === 'ArrowRight'
      ) {
        e.preventDefault();
        const isHorizontalArrow = e.key === 'ArrowLeft' || e.key === 'ArrowRight';
        const nextPos = moveByArrow(puzzle, focusedCell.row, focusedCell.col, e.key);
        const destCell = puzzle.cells[nextPos.row]?.[nextPos.col];
        setFocusedCell(nextPos);
        if (destCell) {
          if (isHorizontalArrow && destCell.acrossId) {
            setDirection('across');
          } else if (!isHorizontalArrow && destCell.downId) {
            setDirection('down');
          }
        }
        return;
      }

      if (e.key.length === 1) {
        const letter = normalizeLetter(e.key, language);
        if (letter) {
          e.preventDefault();
          handleLetterInput(letter);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    mobileMenuOpen,
    showResetConfirm,
    showVictoryModal,
    onCloseResetConfirm,
    handleBackspace,
    handleToggleDirection,
    handleStepWord,
    puzzle,
    focusedCell,
    language,
    handleLetterInput,
  ]);

  const themeMeta = getThemeMeta(puzzle.themeId);
  const nextDifficulty: Difficulty | null =
    puzzle.difficulty < 3 ? ((puzzle.difficulty + 1) as Difficulty) : null;

  const activeDirLabel = activeWord
    ? activeWord.direction === 'across'
      ? `${activeWord.number}${t.dirShortAcross}`
      : `${activeWord.number}${t.dirShortDown}`
    : '';

  const activeWordStatus = activeWord ? wordStatuses[activeWord.id] : 'empty';

  return (
    <main className="h-[calc(100dvh-3.5rem-env(safe-area-inset-top,0px))] lg:h-auto lg:min-h-[calc(100dvh-3.5rem)] max-w-6xl mx-auto px-2.5 sm:px-6 pt-2.5 sm:pt-5 pb-2 lg:pb-12 flex flex-col lg:block overflow-hidden lg:overflow-visible">
      {/* Desktop 2-column split / Mobile native locked-viewport layout */}
      <div className="flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_380px] xl:grid-cols-[minmax(0,1fr)_410px] gap-2.5 lg:gap-8 lg:items-start">
        {/* Main Board Column */}
        <section className="flex-1 min-h-0 flex flex-col gap-2 sm:gap-3.5">
          {/* Active Definition Bar (compact collapsible accordion on mobile, full on desktop) */}
          <div
            className={`shrink-0 rounded-xl border px-1 py-1 lg:px-3 lg:py-2.5 flex items-center gap-1 lg:gap-2 transition-colors ${
              activeWordStatus === 'correct'
                ? 'bg-emerald-50/95 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-700/80'
                : activeWordStatus === 'incorrect'
                  ? 'bg-rose-50/95 dark:bg-rose-950/50 border-rose-300 dark:border-rose-700/80'
                  : 'bg-white dark:bg-[#1B1D21] border-stone-200/90 dark:border-zinc-800'
            }`}
          >
            <button
              type="button"
              onClick={() => handleStepWord(-1)}
              aria-label={t.prevWordAria}
              className="min-w-[36px] min-h-[36px] lg:min-w-[44px] lg:min-h-[44px] flex items-center justify-center rounded-lg text-stone-600 dark:text-zinc-300 hover:bg-black/5 dark:hover:bg-white/10 transition-colors shrink-0 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4 lg:w-5 lg:h-5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setClueExpanded((v) => !v)}
              aria-expanded={clueExpanded}
              className="min-w-0 flex-1 text-left py-0.5 px-1 rounded-lg hover:bg-black/[0.03] dark:hover:bg-white/[0.04] lg:hover:bg-transparent lg:cursor-default cursor-pointer"
            >
              {activeWord && (
                <>
                  {/* Mobile collapsed: single compact row */}
                  {!clueExpanded && (
                    <div className="flex lg:hidden items-center gap-1.5 min-w-0">
                      <span className="shrink-0 text-[11px] font-bold tabular-nums px-1.5 py-0.5 rounded bg-[#1D4ED8]/10 dark:bg-[#60A5FA]/15 text-[#1D4ED8] dark:text-[#60A5FA]">
                        {activeDirLabel}
                      </span>
                      <span className="min-w-0 flex-1 text-[13px] font-medium text-[#141413] dark:text-zinc-100 truncate">
                        {activeWord.clue}
                      </span>
                      <ChevronDown
                        className="w-4 h-4 text-stone-400 dark:text-zinc-500 shrink-0 transition-transform duration-150"
                        aria-hidden="true"
                      />
                    </div>
                  )}

                  {/* Mobile expanded OR Desktop always */}
                  <div className={clueExpanded ? 'block' : 'hidden lg:block'}>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold tabular-nums text-[#1D4ED8] dark:text-[#60A5FA]">
                        <span>{activeDirLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {activeWord.direction === 'across' ? t.acrossSingle : t.downSingle} (
                          {activeWord.length})
                        </span>
                      </div>
                      <ChevronDown
                        className="w-4 h-4 lg:hidden text-stone-400 dark:text-zinc-500 shrink-0 rotate-180 transition-transform duration-150"
                        aria-hidden="true"
                      />
                    </div>
                    <p className="text-[13px] lg:text-[15px] font-medium text-[#141413] dark:text-zinc-100 leading-snug mt-0.5">
                      {activeWord.clue}
                    </p>
                  </div>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleStepWord(1)}
              aria-label={t.nextWordAria}
              className="min-w-[36px] min-h-[36px] lg:min-w-[44px] lg:min-h-[44px] flex items-center justify-center rounded-lg text-stone-600 dark:text-zinc-300 hover:bg-black/5 dark:hover:bg-white/10 transition-colors shrink-0 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4 lg:w-5 lg:h-5" aria-hidden="true" />
            </button>
          </div>

          {/* Board Viewport — scrollable + zoomable for 20/30-word grids on mobile */}
          <div className="relative flex-1 min-h-0 flex flex-col">
            <div
              className={`flex-1 min-h-0 rounded-2xl ${
                needsPanZoom
                  ? 'overflow-auto touch-pan-x touch-pan-y overscroll-contain bg-stone-100/70 dark:bg-zinc-900/50 border border-stone-200/80 dark:border-zinc-800/80'
                  : 'flex overflow-auto py-1'
              }`}
            >
              {needsPanZoom ? (
                <CrosswordGrid
                  puzzle={puzzle}
                  entries={entries}
                  cellValidationMap={cellValidationMap}
                  focusedCell={focusedCell}
                  activeWord={activeWord}
                  language={language}
                  tileSizePx={activeTileSizePx}
                  onSelectCell={handleSelectCell}
                />
              ) : (
                <div className="w-full my-auto">
                  <CrosswordGrid
                    puzzle={puzzle}
                    entries={entries}
                    cellValidationMap={cellValidationMap}
                    focusedCell={focusedCell}
                    activeWord={activeWord}
                    language={language}
                    tileSizePx={activeTileSizePx}
                    onSelectCell={handleSelectCell}
                  />
                </div>
              )}
            </div>

            {/* Compact Zoom Controls when grid uses pan/zoom */}
            {needsPanZoom && (
              <div className="absolute bottom-2.5 right-2.5 z-20 inline-flex items-center gap-1 p-1 rounded-xl bg-white/95 dark:bg-[#1B1D21]/95 border border-stone-200 dark:border-zinc-700 shadow-sm">
                <button
                  type="button"
                  onClick={() => setZoomIndex((z) => Math.max(0, z - 1))}
                  disabled={zoomIndex === 0}
                  aria-label={t.zoomOutAria}
                  className="w-8 h-8 flex items-center justify-center rounded-lg text-stone-700 dark:text-zinc-200 hover:bg-stone-100 dark:hover:bg-zinc-800 disabled:opacity-35 cursor-pointer"
                >
                  <Minus className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoomIndex((z) => Math.min(ZOOM_STEPS.length - 1, z + 1))}
                  disabled={zoomIndex === ZOOM_STEPS.length - 1}
                  aria-label={t.zoomInAria}
                  className="w-8 h-8 flex items-center justify-center rounded-lg text-stone-700 dark:text-zinc-200 hover:bg-stone-100 dark:hover:bg-zinc-800 disabled:opacity-35 cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>

          {/* Minimal Desktop Utility Controls */}
          <div className="hidden lg:flex items-center justify-between gap-3 pt-1 text-xs text-stone-500 dark:text-zinc-400">
            <span className="tabular-nums font-medium">
              {evaluation.correctWordCount}/{evaluation.totalWords} · {evaluation.progressPercent}%
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleToggleDirection}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-stone-200 dark:border-zinc-800 hover:bg-stone-100 dark:hover:bg-zinc-800 text-stone-700 dark:text-zinc-300 transition-colors cursor-pointer"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.switchDirection}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowDesktopKeyboard((v) => !v)}
                aria-pressed={showDesktopKeyboard}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-stone-200 dark:border-zinc-800 hover:bg-stone-100 dark:hover:bg-zinc-800 text-stone-700 dark:text-zinc-300 transition-colors cursor-pointer"
              >
                <Keyboard className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.keyboardToggle}</span>
              </button>
            </div>
          </div>

          {/* Tactile Thumb-Zone Keyboard (docked cleanly at bottom on mobile, toggleable on PC) */}
          <div className={`shrink-0 ${showDesktopKeyboard ? 'block' : 'lg:hidden'}`}>
            <OnScreenKeyboard
              language={language}
              direction={direction}
              t={t}
              onKey={handleLetterInput}
              onBackspace={handleBackspace}
              onToggleDirection={handleToggleDirection}
            />
          </div>
        </section>

        {/* Desktop Right Panel: Definitions */}
        <aside className="hidden lg:block rounded-2xl bg-white dark:bg-[#1B1D21] border border-stone-200/85 dark:border-zinc-800 p-5 max-h-[calc(100dvh-6.5rem)] overflow-y-auto sticky top-20">
          <div className="flex items-baseline justify-between gap-2 pb-3.5 mb-4 border-b border-stone-200/80 dark:border-zinc-800">
            <h2 className="font-display text-lg font-semibold text-[#141413] dark:text-zinc-50">
              {t.definitions}
            </h2>
            <span className="text-xs font-semibold tabular-nums text-stone-500 dark:text-zinc-400">
              {evaluation.correctWordCount}/{evaluation.totalWords}
            </span>
          </div>
          <ClueListPanel
            puzzle={puzzle}
            wordStatuses={wordStatuses}
            activeWordId={activeWord?.id ?? null}
            t={t}
            onSelectWord={handleSelectWord}
          />
        </aside>
      </div>

      {/* Mobile Hamburger Menu Drawer: Collapsible Questions + Settings */}
      <MobilePuzzleDrawer
        open={mobileMenuOpen}
        puzzle={puzzle}
        puzzleTitle={themeMeta.name[language]}
        difficultyLabel={t.difficultyLabel[puzzle.difficulty]}
        correctCount={evaluation.correctWordCount}
        totalCount={evaluation.totalWords}
        wordStatuses={wordStatuses}
        activeWordId={activeWord?.id ?? null}
        activeDirection={direction}
        language={language}
        darkMode={darkMode}
        t={t}
        onClose={onCloseMobileMenu}
        onSelectWord={handleSelectWord}
        onBackToLibrary={onBackToLibrary}
        onChangeLanguage={onChangeLanguage}
        onToggleDarkMode={onToggleDarkMode}
        onRequestReset={onRequestReset}
      />

      {/* Reset Confirmation Modal */}
      {showResetConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#1B1D21] border border-stone-200 dark:border-zinc-800 p-6 shadow-xl">
            <h2
              id="reset-dialog-title"
              className="font-display text-xl font-semibold text-[#141413] dark:text-zinc-50"
            >
              {t.resetConfirmTitle}
            </h2>
            <p className="mt-2 text-sm text-stone-600 dark:text-zinc-400 leading-relaxed">
              {t.resetConfirmBody}
            </p>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onCloseResetConfirm}
                className="min-h-[44px] px-4 rounded-xl border border-stone-200 dark:border-zinc-700 text-sm font-medium text-stone-700 dark:text-zinc-200 hover:bg-stone-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetPuzzle(puzzle);
                  onCloseResetConfirm();
                }}
                className="min-h-[44px] px-4 rounded-xl bg-[#141413] dark:bg-white text-white dark:text-[#141413] text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer"
              >
                {t.confirmReset}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Victory Modal */}
      {showVictoryModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="victory-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#1B1D21] border border-stone-200 dark:border-zinc-800 p-6 shadow-2xl">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>
                {themeMeta.name[language]} · {t.difficultyLabel[puzzle.difficulty]}
              </span>
            </div>

            <h2
              id="victory-dialog-title"
              className="mt-2 font-display text-2xl font-semibold text-[#141413] dark:text-zinc-50"
            >
              {t.victoryTitle}
            </h2>

            <div className="mt-5 grid grid-cols-2 gap-4 py-4 border-y border-stone-200/80 dark:border-zinc-800">
              <div>
                <div className="text-xl font-display font-semibold tabular-nums text-[#141413] dark:text-zinc-50">
                  {puzzle.words.length}
                </div>
                <div className="text-xs text-stone-500 dark:text-zinc-400 mt-0.5">
                  {t.metricWords}
                </div>
              </div>
              <div>
                <div className="text-xl font-display font-semibold tabular-nums text-[#141413] dark:text-zinc-50">
                  {formatDuration(elapsedSeconds)}
                </div>
                <div className="text-xs text-stone-500 dark:text-zinc-400 mt-0.5">
                  {t.metricTime}
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-2.5">
              {nextDifficulty && (
                <button
                  type="button"
                  onClick={() => {
                    setShowVictoryModal(false);
                    onSelectPuzzle(puzzle.themeId, nextDifficulty);
                  }}
                  className="w-full min-h-[46px] rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  {t.nextLevel}
                </button>
              )}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setShowVictoryModal(false);
                    onBackToLibrary();
                  }}
                  className="min-h-[44px] px-4 rounded-xl border border-stone-200 dark:border-zinc-700 text-sm font-medium text-stone-800 dark:text-zinc-200 hover:bg-stone-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                >
                  {t.allThemesButton}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowVictoryModal(false);
                    onResetPuzzle(puzzle);
                  }}
                  className="min-h-[44px] px-4 rounded-xl border border-stone-200 dark:border-zinc-700 text-sm font-medium text-stone-800 dark:text-zinc-200 hover:bg-stone-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                >
                  {t.playAgain}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
