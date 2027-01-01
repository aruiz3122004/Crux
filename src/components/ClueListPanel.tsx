import { useEffect, useRef } from 'react';
import { Check, X } from 'lucide-react';
import type { UIStrings } from '../data/i18n';
import type { CrosswordPuzzle, PlacedWord, WordStatus } from '../types/crossword';

interface ClueListPanelProps {
  puzzle: CrosswordPuzzle;
  wordStatuses: Record<string, WordStatus>;
  activeWordId: string | null;
  t: UIStrings;
  onSelectWord: (word: PlacedWord) => void;
}

export function ClueListPanel({
  puzzle,
  wordStatuses,
  activeWordId,
  t,
  onSelectWord,
}: ClueListPanelProps) {
  const activeRef = useRef<HTMLButtonElement | null>(null);

  const acrossWords = puzzle.words.filter((w) => w.direction === 'across');
  const downWords = puzzle.words.filter((w) => w.direction === 'down');

  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [activeWordId]);

  const renderGroup = (title: string, list: PlacedWord[]) => (
    <div>
      <h2 className="text-xs font-semibold tracking-wide text-stone-500 dark:text-zinc-400 px-3 pb-2 border-b border-stone-200/80 dark:border-zinc-800">
        {title}
      </h2>
      <ul className="mt-1.5 space-y-1">
        {list.map((word) => {
          const isActive = word.id === activeWordId;
          const status = wordStatuses[word.id] ?? 'empty';

          let rowClass =
            'text-stone-700 dark:text-zinc-300 hover:bg-stone-100 dark:hover:bg-zinc-800/70';
          let numClass = 'text-stone-400 dark:text-zinc-500';

          if (status === 'correct') {
            rowClass = isActive
              ? 'bg-emerald-200/85 dark:bg-emerald-900/75 text-emerald-950 dark:text-emerald-50 ring-1 ring-emerald-500/60'
              : 'bg-emerald-50/90 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 hover:bg-emerald-100/80 dark:hover:bg-emerald-950/60';
            numClass = 'text-emerald-700 dark:text-emerald-300';
          } else if (status === 'incorrect') {
            rowClass = isActive
              ? 'bg-rose-200/85 dark:bg-rose-900/75 text-rose-950 dark:text-rose-50 ring-1 ring-rose-500/60'
              : 'bg-rose-50/90 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200 hover:bg-rose-100/80 dark:hover:bg-rose-950/60';
            numClass = 'text-rose-700 dark:text-rose-300';
          } else if (isActive) {
            rowClass = 'bg-[#DBEAFE] dark:bg-[#1E3A5F] text-[#141413] dark:text-white';
            numClass = 'text-[#1D4ED8] dark:text-blue-200';
          }

          return (
            <li key={word.id}>
              <button
                ref={isActive ? activeRef : undefined}
                type="button"
                data-word-status={status}
                onClick={() => onSelectWord(word)}
                className={`w-full min-h-[42px] px-3 py-2 rounded-xl text-left flex items-start gap-2.5 transition-colors cursor-pointer ${rowClass}`}
              >
                <span className={`text-xs font-bold tabular-nums pt-0.5 w-5 shrink-0 ${numClass}`}>
                  {word.number}
                </span>
                <span className="text-sm leading-snug flex-1">{word.clue}</span>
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
    </div>
  );

  return (
    <div className="space-y-6">
      {renderGroup(t.across, acrossWords)}
      {renderGroup(t.down, downWords)}
    </div>
  );
}
