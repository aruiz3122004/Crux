import { ArrowLeftRight, Delete } from 'lucide-react';
import type { UIStrings } from '../data/i18n';
import type { Direction, Language } from '../types/crossword';

interface OnScreenKeyboardProps {
  language: Language;
  direction: Direction;
  t: UIStrings;
  onKey: (letter: string) => void;
  onBackspace: () => void;
  onToggleDirection: () => void;
}

const ROW_1 = ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'];
const ROW_2_EN = ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'];
const ROW_2_ES = ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', 'Ñ'];
const ROW_3 = ['Z', 'X', 'C', 'V', 'B', 'N', 'M'];

export function OnScreenKeyboard({
  language,
  direction,
  t,
  onKey,
  onBackspace,
  onToggleDirection,
}: OnScreenKeyboardProps) {
  const row2 = language === 'es' ? ROW_2_ES : ROW_2_EN;

  return (
    <div
      data-testid="on-screen-keyboard"
      className="w-full max-w-lg mx-auto px-1.5 pt-2 pb-safe select-none"
    >
      <div className="flex flex-col gap-1.5">
        {/* Row 1 */}
        <div className="grid grid-cols-10 gap-1">
          {ROW_1.map((ch) => (
            <button
              key={ch}
              type="button"
              onClick={() => onKey(ch)}
              className="h-11 rounded-lg bg-white dark:bg-[#23262C] border border-stone-200/90 dark:border-zinc-700/80 text-sm sm:text-base font-semibold text-[#141413] dark:text-zinc-100 shadow-[0_1px_0_rgba(0,0,0,0.06)] active:scale-95 active:bg-stone-100 dark:active:bg-zinc-700 transition-transform touch-manipulation cursor-pointer"
            >
              {ch}
            </button>
          ))}
        </div>

        {/* Row 2 */}
        <div
          className={`grid gap-1 ${
            language === 'es' ? 'grid-cols-10' : 'grid-cols-9 px-3'
          }`}
        >
          {row2.map((ch) => (
            <button
              key={ch}
              type="button"
              onClick={() => onKey(ch)}
              className="h-11 rounded-lg bg-white dark:bg-[#23262C] border border-stone-200/90 dark:border-zinc-700/80 text-sm sm:text-base font-semibold text-[#141413] dark:text-zinc-100 shadow-[0_1px_0_rgba(0,0,0,0.06)] active:scale-95 active:bg-stone-100 dark:active:bg-zinc-700 transition-transform touch-manipulation cursor-pointer"
            >
              {ch}
            </button>
          ))}
        </div>

        {/* Row 3 */}
        <div className="grid grid-cols-10 gap-1">
          <button
            type="button"
            onClick={onToggleDirection}
            aria-label={t.switchDirection}
            title={t.switchDirection}
            className="col-span-2 h-11 rounded-lg bg-stone-200/90 dark:bg-zinc-800 border border-stone-300/80 dark:border-zinc-700 text-xs font-semibold text-stone-800 dark:text-zinc-200 flex items-center justify-center gap-1 active:scale-95 transition-transform touch-manipulation cursor-pointer"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{direction === 'across' ? t.dirShortAcross : t.dirShortDown}</span>
          </button>

          {ROW_3.map((ch) => (
            <button
              key={ch}
              type="button"
              onClick={() => onKey(ch)}
              className="h-11 rounded-lg bg-white dark:bg-[#23262C] border border-stone-200/90 dark:border-zinc-700/80 text-sm sm:text-base font-semibold text-[#141413] dark:text-zinc-100 shadow-[0_1px_0_rgba(0,0,0,0.06)] active:scale-95 active:bg-stone-100 dark:active:bg-zinc-700 transition-transform touch-manipulation cursor-pointer"
            >
              {ch}
            </button>
          ))}

          <button
            type="button"
            onClick={onBackspace}
            aria-label={t.backspaceAria}
            className="h-11 rounded-lg bg-stone-200/90 dark:bg-zinc-800 border border-stone-300/80 dark:border-zinc-700 text-stone-800 dark:text-zinc-200 flex items-center justify-center active:scale-95 transition-transform touch-manipulation cursor-pointer"
          >
            <Delete className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
