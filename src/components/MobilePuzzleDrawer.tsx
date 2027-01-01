import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Moon,
  RotateCcw,
  Sun,
  X,
} from 'lucide-react';
import type { UIStrings } from '../data/i18n';
import type {
  CrosswordPuzzle,
  Direction,
  Language,
  PlacedWord,
  WordStatus,
} from '../types/crossword';

interface MobilePuzzleDrawerProps {
  open: boolean;
  puzzle: CrosswordPuzzle;
  puzzleTitle: string;
  difficultyLabel: string;
  correctCount: number;
  totalCount: number;
  wordStatuses: Record<string, WordStatus>;
  activeWordId: string | null;
  activeDirection: Direction;
  language: Language;
  darkMode: boolean;
  t: UIStrings;
  onClose: () => void;
  onSelectWord: (word: PlacedWord) => void;
  onBackToLibrary: () => void;
  onChangeLanguage: (lang: Language) => void;
  onToggleDarkMode: () => void;
  onRequestReset: () => void;
}

export function MobilePuzzleDrawer({
  open,
  puzzle,
  puzzleTitle,
  difficultyLabel,
  correctCount,
  totalCount,
  wordStatuses,
  activeWordId,
  activeDirection,
  language,
  darkMode,
  t,
  onClose,
  onSelectWord,
  onBackToLibrary,
  onChangeLanguage,
  onToggleDarkMode,
  onRequestReset,
}: MobilePuzzleDrawerProps) {
  const [openSection, setOpenSection] = useState<{ across: boolean; down: boolean }>({
    across: true,
    down: false,
  });

  // Sync default expanded group to the active word's direction when opening
  useEffect(() => {
    if (open) {
      setOpenSection({
        across: activeDirection === 'across',
        down: activeDirection === 'down',
      });
    }
  }, [open, activeDirection]);

  // Close drawer on Escape key
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const acrossWords = puzzle.words
    .filter((w) => w.direction === 'across')
    .sort((a, b) => a.number - b.number);
  const downWords = puzzle.words
    .filter((w) => w.direction === 'down')
    .sort((a, b) => a.number - b.number);

  const renderAccordionGroup = (
    key: 'across' | 'down',
    title: string,
    list: PlacedWord[],
  ) => {
    const isExpanded = openSection[key];
    const solvedInGroup = list.filter((w) => wordStatuses[w.id] === 'correct').length;

    return (
      <div className="border-b border-stone-200/80 dark:border-zinc-800/90 last:border-b-0">
        <button
          type="button"
          aria-expanded={isExpanded}
          onClick={() =>
            setOpenSection((prev) => ({
              ...prev,
              [key]: !prev[key],
            }))
          }
          className="w-full min-h-[48px] px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-stone-100/70 dark:hover:bg-zinc-800/50 transition-colors cursor-pointer"
        >
          <div className="flex items-baseline gap-2 min-w-0">
            <span className="text-sm font-semibold text-[#141413] dark:text-zinc-100">
              {title}
            </span>
            <span className="text-xs tabular-nums text-stone-400 dark:text-zinc-500">
              {solvedInGroup}/{list.length}
            </span>
          </div>
          <ChevronDown
            className={`w-4 h-4 text-stone-400 dark:text-zinc-500 shrink-0 transition-transform duration-150 ${
              isExpanded ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        {isExpanded && (
          <ul className="px-2.5 pb-3 space-y-1">
            {list.map((word) => {
              const isActive = word.id === activeWordId;
              const status = wordStatuses[word.id] ?? 'empty';

              let rowClass =
                'text-stone-700 dark:text-zinc-300 hover:bg-stone-100 dark:hover:bg-zinc-800/70';
              let numClass = 'text-stone-400 dark:text-zinc-500';

              if (status === 'correct') {
                rowClass = isActive
                  ? 'bg-emerald-200/85 dark:bg-emerald-900/75 text-emerald-950 dark:text-emerald-50 ring-1 ring-emerald-500/60'
                  : 'bg-emerald-50/90 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200';
                numClass = 'text-emerald-700 dark:text-emerald-300';
              } else if (status === 'incorrect') {
                rowClass = isActive
                  ? 'bg-rose-200/85 dark:bg-rose-900/75 text-rose-950 dark:text-rose-50 ring-1 ring-rose-500/60'
                  : 'bg-rose-50/90 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200';
                numClass = 'text-rose-700 dark:text-rose-300';
              } else if (isActive) {
                rowClass = 'bg-[#DBEAFE] dark:bg-[#1E3A5F] text-[#141413] dark:text-white';
                numClass = 'text-[#1D4ED8] dark:text-blue-200';
              }

              return (
                <li key={word.id}>
                  <button
                    type="button"
                    data-word-status={status}
                    onClick={() => {
                      onSelectWord(word);
                      onClose();
                    }}
                    className={`w-full min-h-[44px] px-3 py-2 rounded-xl text-left flex items-start gap-2.5 transition-colors cursor-pointer ${rowClass}`}
                  >
                    <span
                      className={`text-xs font-bold tabular-nums pt-0.5 w-5 shrink-0 ${numClass}`}
                    >
                      {word.number}
                    </span>
                    <span className="text-[13px] leading-snug flex-1">{word.clue}</span>
                    <span className="flex items-center gap-1 pt-0.5 shrink-0">
                      {status === 'correct' && (
                        <Check
                          className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-300 stroke-[2.5]"
                          aria-label={t.correctLabel}
                        />
                      )}
                      {status === 'incorrect' && (
                        <X
                          className="w-3.5 h-3.5 text-rose-700 dark:text-rose-300 stroke-[2.5]"
                          aria-label={t.incorrectLabel}
                        />
                      )}
                      <span className="text-[11px] tabular-nums opacity-65">({word.length})</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.definitions}
      className="fixed inset-0 z-50 lg:hidden flex bg-black/45 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <nav
        className="w-[min(86vw,340px)] h-dvh bg-white dark:bg-[#16181C] border-r border-stone-200 dark:border-zinc-800 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="px-4 pt-3.5 pb-3 border-b border-stone-200/80 dark:border-zinc-800 flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <h2 className="font-display text-base font-semibold text-[#141413] dark:text-zinc-50 truncate">
              {puzzleTitle}
            </h2>
            <p className="text-xs text-stone-500 dark:text-zinc-400 tabular-nums mt-0.5">
              {difficultyLabel} · {correctCount}/{totalCount}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeMenuAria}
            className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-xl text-stone-500 dark:text-zinc-400 hover:bg-stone-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Collapsible Questions (Horizontales / Verticales) */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
          {renderAccordionGroup('across', t.across, acrossWords)}
          {renderAccordionGroup('down', t.down, downWords)}
        </div>

        {/* Thumb-Zone Bottom Controls: Language, Dark Mode, Reset */}
        <div className="shrink-0 border-t border-stone-200/90 dark:border-zinc-800 bg-[#F7F7F5]/85 dark:bg-[#111214]/90 px-3.5 py-3 pb-safe space-y-2.5">
          <div className="flex items-center gap-2">
            {/* Language segmented control */}
            <div
              role="group"
              aria-label={t.languageSwitchAria}
              className="flex-1 grid grid-cols-2 p-0.5 rounded-xl bg-stone-200/85 dark:bg-zinc-800/90 border border-stone-300/60 dark:border-zinc-700/70"
            >
              <button
                type="button"
                onClick={() => onChangeLanguage('es')}
                aria-pressed={language === 'es'}
                className={`min-h-[40px] text-xs font-semibold rounded-[10px] transition-colors cursor-pointer ${
                  language === 'es'
                    ? 'bg-white dark:bg-zinc-950 text-[#141413] dark:text-white shadow-xs'
                    : 'text-stone-600 dark:text-zinc-400'
                }`}
              >
                ES
              </button>
              <button
                type="button"
                onClick={() => onChangeLanguage('en')}
                aria-pressed={language === 'en'}
                className={`min-h-[40px] text-xs font-semibold rounded-[10px] transition-colors cursor-pointer ${
                  language === 'en'
                    ? 'bg-white dark:bg-zinc-950 text-[#141413] dark:text-white shadow-xs'
                    : 'text-stone-600 dark:text-zinc-400'
                }`}
              >
                EN
              </button>
            </div>

            {/* Dark mode toggle */}
            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label={darkMode ? t.themeToggleLight : t.themeToggleDark}
              className="flex-1 min-h-[44px] px-3 rounded-xl bg-white dark:bg-[#1B1D21] border border-stone-200/90 dark:border-zinc-800 flex items-center justify-center gap-2 text-xs font-semibold text-stone-700 dark:text-zinc-200 hover:bg-stone-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              {darkMode ? (
                <Sun className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span>{darkMode ? t.lightModeShort : t.darkModeShort}</span>
            </button>
          </div>

          {/* Back to themes + Reset grid */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              aria-label={t.backToThemesFull}
              onClick={() => {
                onClose();
                onBackToLibrary();
              }}
              className="min-h-[44px] px-3 rounded-xl bg-white dark:bg-[#1B1D21] border border-stone-200/90 dark:border-zinc-800 flex items-center justify-center gap-1.5 text-xs font-semibold text-stone-700 dark:text-zinc-200 hover:bg-stone-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{t.backToThemes}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onRequestReset();
              }}
              className="min-h-[44px] px-3 rounded-xl bg-white dark:bg-[#1B1D21] border border-stone-200/90 dark:border-zinc-800 flex items-center justify-center gap-1.5 text-xs font-semibold text-stone-700 dark:text-zinc-200 hover:bg-stone-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{t.resetGrid}</span>
            </button>
          </div>
        </div>
      </nav>
    </div>
  );
}
