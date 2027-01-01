import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Check, Play } from 'lucide-react';
import type { UIStrings } from '../data/i18n';
import {
  getThemeMeta,
  makePuzzleId,
  TARGET_WORDS_BY_DIFFICULTY,
  THEMES,
} from '../data/puzzles';
import type { Difficulty, Language, PuzzleProgress, ThemeId } from '../types/crossword';

interface LibraryViewProps {
  t: UIStrings;
  language: Language;
  progress: Record<string, PuzzleProgress>;
  lastPuzzleId: string | null;
  onSelectPuzzle: (themeId: ThemeId, difficulty: Difficulty) => void;
}

type DifficultyFilter = 'all' | Difficulty;

export function LibraryView({
  t,
  language,
  progress,
  lastPuzzleId,
  onSelectPuzzle,
}: LibraryViewProps) {
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyFilter>('all');
  const [isSmallScreen, setIsSmallScreen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false,
  );

  useEffect(() => {
    const onResize = () => setIsSmallScreen(window.innerWidth < 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const stats = useMemo(() => {
    let completed = 0;
    const total = THEMES.length * 3;
    for (const theme of THEMES) {
      for (const diff of [1, 2, 3] as Difficulty[]) {
        const id = makePuzzleId(language, theme.id, diff);
        if (progress[id]?.completed) completed += 1;
      }
    }
    return { completed, total };
  }, [language, progress]);

  // Most recent in-progress puzzle in current language
  const resumable = useMemo(() => {
    const candidates: Array<{
      themeId: ThemeId;
      difficulty: Difficulty;
      prog: PuzzleProgress;
    }> = [];

    for (const theme of THEMES) {
      for (const diff of [1, 2, 3] as Difficulty[]) {
        const id = makePuzzleId(language, theme.id, diff);
        const prog = progress[id];
        if (!prog || prog.completed) continue;
        if (Object.keys(prog.entries).length === 0) continue;
        candidates.push({ themeId: theme.id, difficulty: diff, prog });
      }
    }

    candidates.sort((a, b) => {
      if (a.prog.puzzleId === lastPuzzleId) return -1;
      if (b.prog.puzzleId === lastPuzzleId) return 1;
      return b.prog.updatedAt - a.prog.updatedAt;
    });

    return candidates[0] ?? null;
  }, [language, progress, lastPuzzleId]);

  const effectiveFilter: DifficultyFilter = isSmallScreen ? 'all' : difficultyFilter;
  const visibleDifficulties: Difficulty[] =
    effectiveFilter === 'all' ? [1, 2, 3] : [effectiveFilter];

  return (
    <main className="max-w-6xl mx-auto px-3.5 sm:px-6 pt-3.5 pb-12 md:pt-7 md:pb-16">
      {/* Desktop/Tablet toolbar: Difficulty segmented filter + count (hidden on mobile) */}
      <div className="hidden md:flex items-center justify-between gap-3 mb-5">
        <div
          role="tablist"
          aria-label={t.filterAll}
          className="inline-flex items-center p-1 rounded-xl bg-stone-200/80 dark:bg-zinc-900 border border-stone-200/90 dark:border-zinc-800 overflow-x-auto max-w-full"
        >
          {(['all', 1, 2, 3] as DifficultyFilter[]).map((item) => {
            const active = difficultyFilter === item;
            const label = item === 'all' ? t.filterAll : t.difficultyLabel[item];
            return (
              <button
                key={String(item)}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setDifficultyFilter(item)}
                className={`min-h-[38px] px-3.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-[#1B1D21] text-[#141413] dark:text-white shadow-xs'
                    : 'text-stone-600 dark:text-zinc-400 hover:text-[#141413] dark:hover:text-zinc-200'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="text-sm font-display font-semibold tabular-nums text-stone-700 dark:text-zinc-300 shrink-0">
          {stats.completed}
          <span className="text-stone-400 dark:text-zinc-600 font-normal">/{stats.total}</span>
        </div>
      </div>

      {/* Minimal Continue Bar (only when a puzzle is actively in progress) */}
      {resumable && (
        <div className="mb-5">
          <button
            type="button"
            onClick={() => onSelectPuzzle(resumable.themeId, resumable.difficulty)}
            className="w-full min-h-[56px] rounded-2xl bg-white dark:bg-[#1B1D21] border border-stone-200/90 dark:border-zinc-800 px-4 sm:px-5 py-3 flex items-center justify-between gap-3 text-left hover:border-stone-300 dark:hover:border-zinc-700 active:scale-[0.995] transition-all cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-[#1D4ED8] dark:bg-[#2563EB] text-white flex items-center justify-center shrink-0">
                <Play className="w-4 h-4 fill-current" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <div className="font-display text-base font-semibold text-[#141413] dark:text-zinc-50 truncate">
                  {getThemeMeta(resumable.themeId).name[language]}
                </div>
                <div className="text-xs text-stone-500 dark:text-zinc-400 tabular-nums">
                  {t.difficultyLabel[resumable.difficulty]} · {resumable.prog.progressPercent}%
                </div>
              </div>
            </div>
            <span className="text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] whitespace-nowrap shrink-0">
              {t.continuePlaying}
            </span>
          </button>
        </div>
      )}

      {/* 10 Category Cards — clean native list ergonomics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
        {THEMES.map((theme) => {
          const solvedInTheme = ([1, 2, 3] as Difficulty[]).filter(
            (d) => progress[makePuzzleId(language, theme.id, d)]?.completed,
          ).length;

          return (
            <article
              key={theme.id}
              className="flex flex-col rounded-2xl bg-white dark:bg-[#1B1D21] border border-stone-200/85 dark:border-zinc-800 overflow-hidden"
            >
              {/* Minimal header: Title + completion ratio only */}
              <div className="px-4 sm:px-5 py-3.5 flex items-baseline justify-between gap-2">
                <h2 className="font-display text-lg font-semibold text-[#141413] dark:text-zinc-50 truncate">
                  {theme.name[language]}
                </h2>
                <span className="text-xs font-medium tabular-nums text-stone-400 dark:text-zinc-500 shrink-0">
                  {solvedInTheme}/3
                </span>
              </div>

              {/* Level rows: Fácil (10) / Medio (20) / Avanzado (30) */}
              <div className="border-t border-stone-100 dark:border-zinc-800/90 divide-y divide-stone-100 dark:divide-zinc-800/90">
                {visibleDifficulties.map((diff) => {
                  const puzzleId = makePuzzleId(language, theme.id, diff);
                  const prog = progress[puzzleId];
                  const isCompleted = Boolean(prog?.completed);
                  const hasStarted = Boolean(prog && Object.keys(prog.entries).length > 0);
                  const pct = isCompleted ? 100 : (prog?.progressPercent ?? 0);
                  const wordCount = TARGET_WORDS_BY_DIFFICULTY[diff];

                  return (
                    <button
                      key={diff}
                      type="button"
                      onClick={() => onSelectPuzzle(theme.id, diff)}
                      className="w-full min-h-[50px] px-4 sm:px-5 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-stone-50 dark:hover:bg-zinc-800/50 active:bg-stone-100 dark:active:bg-zinc-800 transition-colors group cursor-pointer"
                    >
                      <div className="flex items-baseline gap-2 min-w-0">
                        <span className="text-sm font-semibold text-[#141413] dark:text-zinc-100">
                          {t.difficultyLabel[diff]}
                        </span>
                        <span className="text-stone-300 dark:text-zinc-700" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-xs text-stone-500 dark:text-zinc-400 tabular-nums">
                          {t.wordsCount(wordCount)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {isCompleted ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                            <Check className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
                            <span>{t.completedTag}</span>
                          </span>
                        ) : hasStarted ? (
                          <span
                            className={`text-xs font-semibold tabular-nums ${
                              pct > 0
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-stone-500 dark:text-zinc-400'
                            }`}
                          >
                            {pct}%
                          </span>
                        ) : (
                          <ArrowRight
                            className="w-4 h-4 text-stone-400 dark:text-zinc-500 group-hover:text-[#141413] dark:group-hover:text-zinc-200 group-hover:translate-x-0.5 transition-transform"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </article>
          );
        })}
      </div>
    </main>
  );
}
