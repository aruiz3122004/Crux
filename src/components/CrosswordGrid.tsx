import { useEffect, useMemo, useRef } from 'react';
import { cellKey, getWordCells, type CellValidationState } from '../engine/gameLogic';
import type { CrosswordPuzzle, Language, PlacedWord } from '../types/crossword';

interface CrosswordGridProps {
  puzzle: CrosswordPuzzle;
  entries: Record<string, string>;
  cellValidationMap: Record<string, CellValidationState>;
  focusedCell: { row: number; col: number };
  activeWord: PlacedWord | null;
  language: Language;
  tileSizePx: number | null;
  onSelectCell: (row: number, col: number) => void;
}

export function CrosswordGrid({
  puzzle,
  entries,
  cellValidationMap,
  focusedCell,
  activeWord,
  language,
  tileSizePx,
  onSelectCell,
}: CrosswordGridProps) {
  const focusedRef = useRef<HTMLButtonElement | null>(null);

  const activeCellKeys = useMemo(() => {
    const set = new Set<string>();
    if (activeWord) {
      for (const coord of getWordCells(activeWord)) {
        set.add(cellKey(coord.row, coord.col));
      }
    }
    return set;
  }, [activeWord]);

  // Smoothly auto-center focused tile when panning larger 20/30-word grids
  useEffect(() => {
    if (tileSizePx !== null && focusedRef.current) {
      focusedRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
        inline: 'center',
      });
    }
  }, [focusedCell.row, focusedCell.col, tileSizePx]);

  const maxDim = Math.max(puzzle.rows, puzzle.cols);
  const gapPx = maxDim >= 18 ? 2 : 3;

  const letterTextClass =
    tileSizePx !== null
      ? tileSizePx >= 36
        ? 'text-base'
        : tileSizePx >= 30
          ? 'text-sm'
          : 'text-xs'
      : maxDim >= 18
        ? 'text-[11px] sm:text-sm'
        : maxDim >= 13
          ? 'text-[13px] sm:text-base'
          : 'text-base sm:text-xl';

  const numberTextClass =
    tileSizePx !== null
      ? tileSizePx >= 34
        ? 'text-[9px]'
        : 'text-[8px]'
      : maxDim >= 15
        ? 'text-[7px] sm:text-[8px]'
        : 'text-[9px] sm:text-[10px]';

  const gridStyle =
    tileSizePx !== null
      ? {
          gridTemplateColumns: `repeat(${puzzle.cols}, ${tileSizePx}px)`,
          gap: `${gapPx}px`,
          width: 'max-content',
        }
      : {
          gridTemplateColumns: `repeat(${puzzle.cols}, minmax(0, 1fr))`,
          gap: `${gapPx}px`,
        };

  const wrapperStyle =
    tileSizePx !== null
      ? undefined
      : {
          maxWidth: `min(100%, ${Math.min(580, Math.max(330, puzzle.cols * 44))}px)`,
        };

  return (
    <div
      data-testid="crossword-grid"
      className={`${tileSizePx !== null ? 'w-max mx-auto p-2' : 'w-full mx-auto'} select-none`}
      style={wrapperStyle}
    >
      <div className="grid" style={gridStyle}>
        {puzzle.cells.map((rowArr, r) =>
          rowArr.map((cell, c) => {
            const key = cellKey(r, c);
            if (cell.letter === null) {
              return (
                <div
                  key={key}
                  aria-hidden="true"
                  className="aspect-square pointer-events-none"
                />
              );
            }

            const value = entries[key] ?? '';
            const isFocused = focusedCell.row === r && focusedCell.col === c;
            const isInActiveWord = activeCellKeys.has(key);
            const validation = cellValidationMap[key] ?? 'neutral';

            const ariaLabel =
              language === 'es'
                ? `Fila ${r + 1}, columna ${c + 1}${cell.number ? `, número ${cell.number}` : ''}, ${value ? `letra ${value}` : 'vacía'}`
                : `Row ${r + 1}, column ${c + 1}${cell.number ? `, number ${cell.number}` : ''}, ${value ? `letter ${value}` : 'empty'}`;

            let tileClass =
              'bg-white dark:bg-[#1B1D21] border-stone-300/90 dark:border-zinc-700 text-[#141413] dark:text-zinc-100 hover:border-stone-400 dark:hover:border-zinc-500 shadow-[0_1px_1px_rgba(0,0,0,0.04)]';
            let numClass = 'text-stone-400 dark:text-zinc-500';

            if (isFocused) {
              if (validation === 'correct') {
                tileClass =
                  'bg-emerald-600 dark:bg-emerald-600 border-emerald-700 text-white z-10 ring-2 ring-[#1D4ED8]/70 dark:ring-blue-400/80 shadow-sm';
                numClass = 'text-emerald-100';
              } else if (validation === 'incorrect') {
                tileClass =
                  'bg-rose-600 dark:bg-rose-600 border-rose-700 text-white z-10 ring-2 ring-[#1D4ED8]/70 dark:ring-blue-400/80 shadow-sm';
                numClass = 'text-rose-100';
              } else {
                tileClass =
                  'bg-[#1D4ED8] dark:bg-[#2563EB] border-[#1D4ED8] dark:border-[#3B82F6] text-white z-10 shadow-sm';
                numClass = 'text-blue-100';
              }
            } else if (validation === 'correct') {
              tileClass = isInActiveWord
                ? 'bg-emerald-200/90 dark:bg-emerald-900/80 border-emerald-500 dark:border-emerald-500 text-emerald-950 dark:text-emerald-50'
                : 'bg-emerald-100 dark:bg-emerald-950/75 border-emerald-300 dark:border-emerald-700/80 text-emerald-950 dark:text-emerald-100';
              numClass = 'text-emerald-700/80 dark:text-emerald-300/80';
            } else if (validation === 'incorrect') {
              tileClass = isInActiveWord
                ? 'bg-rose-200/90 dark:bg-rose-900/80 border-rose-500 dark:border-rose-500 text-rose-950 dark:text-rose-50'
                : 'bg-rose-100 dark:bg-rose-950/75 border-rose-300 dark:border-rose-700/80 text-rose-950 dark:text-rose-100';
              numClass = 'text-rose-700/80 dark:text-rose-300/80';
            } else if (isInActiveWord) {
              tileClass =
                'bg-[#DBEAFE] dark:bg-[#1E3A5F] border-[#93C5FD] dark:border-[#3B82F6]/60 text-[#141413] dark:text-white';
              numClass = 'text-blue-700/80 dark:text-blue-200/80';
            }

            return (
              <button
                key={key}
                ref={isFocused ? focusedRef : undefined}
                type="button"
                data-cell={`${r}-${c}`}
                data-status={validation}
                aria-label={ariaLabel}
                aria-pressed={isFocused}
                onClick={() => onSelectCell(r, c)}
                className={`relative aspect-square rounded-[5px] border flex items-center justify-center font-sans font-bold uppercase leading-none transition-colors duration-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] cursor-pointer touch-manipulation ${tileClass}`}
              >
                {cell.number !== null && (
                  <span
                    className={`absolute top-[2px] left-[3px] font-semibold tabular-nums leading-none pointer-events-none ${numberTextClass} ${numClass}`}
                  >
                    {cell.number}
                  </span>
                )}
                <span
                  key={value || 'empty'}
                  className={`${letterTextClass} ${value ? 'animate-cell-pop' : ''} pt-[3px]`}
                >
                  {value}
                </span>
              </button>
            );
          }),
        )}
      </div>
    </div>
  );
}
