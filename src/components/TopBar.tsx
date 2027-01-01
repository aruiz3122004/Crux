import { ArrowLeft, Menu, Moon, RotateCcw, Shuffle, Sun } from 'lucide-react';
import type { UIStrings } from '../data/i18n';
import type { Language } from '../types/crossword';
import { PWAInstallButton } from './PWAInstallButton';

interface TopBarProps {
  t: UIStrings;
  language: Language;
  darkMode: boolean;
  mode: 'library' | 'puzzle';
  puzzleTitle?: string;
  puzzleDifficultyLabel?: string;
  puzzlePercent?: number;
  mobileMenuOpen?: boolean;
  onOpenMobileMenu?: () => void;
  onBack?: () => void;
  onRequestReset?: () => void;
  onShufflePuzzle?: () => void;
  onChangeLanguage: (lang: Language) => void;
  onToggleDarkMode: () => void;
}

export function TopBar({
  t,
  language,
  darkMode,
  mode,
  puzzleTitle,
  puzzleDifficultyLabel,
  puzzlePercent = 0,
  mobileMenuOpen = false,
  onOpenMobileMenu,
  onBack,
  onRequestReset,
  onShufflePuzzle,
  onChangeLanguage,
  onToggleDarkMode,
}: TopBarProps) {
  const isPuzzle = mode === 'puzzle';

  return (
    <header className="sticky top-0 z-30 pt-safe bg-[#F7F7F5]/95 dark:bg-[#111214]/95 backdrop-blur-md border-b border-stone-200/80 dark:border-zinc-800/90 shrink-0">
      <div className="max-w-6xl mx-auto h-14 px-3 sm:px-6 flex items-center justify-between gap-2">
        {/* Left zone */}
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
          {isPuzzle ? (
            <>
              {/* Mobile / small screens: Hamburger menu button */}
              {onOpenMobileMenu && (
                <button
                  type="button"
                  onClick={onOpenMobileMenu}
                  aria-label={t.menuAria}
                  aria-expanded={mobileMenuOpen}
                  className="lg:hidden inline-flex items-center justify-center min-w-[44px] min-h-[44px] -ml-1.5 rounded-xl text-stone-700 dark:text-zinc-200 hover:bg-stone-200/60 dark:hover:bg-zinc-800 active:bg-stone-200 dark:active:bg-zinc-800 transition-colors shrink-0 cursor-pointer"
                >
                  <Menu className="w-5 h-5" aria-hidden="true" />
                </button>
              )}

              {/* Desktop: Back arrow button */}
              {onBack && (
                <button
                  type="button"
                  onClick={onBack}
                  aria-label={t.backToThemes}
                  className="hidden lg:inline-flex items-center gap-1.5 min-w-[40px] min-h-[40px] -ml-1 px-2 rounded-xl text-sm font-medium text-stone-700 dark:text-zinc-200 hover:bg-stone-200/60 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t.backToThemes}</span>
                </button>
              )}
            </>
          ) : (
            <div className="flex items-center gap-2 whitespace-nowrap shrink-0">
              <svg viewBox="0 0 28 28" className="w-7 h-7 shrink-0" aria-hidden="true">
                <rect width="28" height="28" rx="6" className="fill-[#141413] dark:fill-zinc-100" />
                <rect x="4" y="4" width="6" height="6" rx="1" className="fill-[#F7F7F5] dark:fill-[#111214]" />
                <rect x="11" y="4" width="6" height="6" rx="1" className="fill-[#1D4ED8] dark:fill-[#3B82F6]" />
                <rect x="18" y="4" width="6" height="6" rx="1" className="fill-[#F7F7F5] dark:fill-[#111214]" />
                <rect x="11" y="11" width="6" height="6" rx="1" className="fill-[#F7F7F5] dark:fill-[#111214]" />
                <rect x="4" y="18" width="6" height="6" rx="1" className="fill-[#F7F7F5] dark:fill-[#111214]" />
                <rect x="11" y="18" width="6" height="6" rx="1" className="fill-[#F7F7F5] dark:fill-[#111214]" />
              </svg>
              <span className="font-display text-xl font-semibold tracking-tight text-[#141413] dark:text-zinc-50">
                {t.appName}
              </span>
            </div>
          )}

          {isPuzzle && puzzleTitle && (
            <div className="flex flex-col lg:flex-row lg:items-baseline lg:gap-2 min-w-0 leading-tight">
              <h1 className="font-display text-[16px] lg:text-lg font-semibold text-[#141413] dark:text-zinc-50 truncate">
                {puzzleTitle}
              </h1>
              {puzzleDifficultyLabel && (
                <span className="text-[11px] lg:text-xs text-stone-500 dark:text-zinc-400 tabular-nums truncate">
                  <span className="lg:hidden">{puzzleDifficultyLabel}</span>
                  <span className="hidden lg:inline">
                    {puzzleDifficultyLabel} · {puzzlePercent}%
                  </span>
                </span>
              )}
            </div>
          )}
        </div>

        {/* Right zone */}
        {isPuzzle && (
          <div className="lg:hidden flex items-center gap-1 shrink-0">
            {onShufflePuzzle && (
              <button
                type="button"
                onClick={onShufflePuzzle}
                aria-label={t.shufflePuzzle}
                title={t.shufflePuzzle}
                className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg text-stone-600 dark:text-zinc-300 hover:bg-stone-200/70 dark:hover:bg-zinc-800 active:bg-stone-200 dark:active:bg-zinc-800 transition-colors cursor-pointer"
              >
                <Shuffle className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
            <span className="text-sm font-display font-semibold tabular-nums text-stone-600 dark:text-zinc-300 pr-1 shrink-0">
              {puzzlePercent}%
            </span>
          </div>
        )}

        <div
          className={`${
            isPuzzle ? 'hidden lg:flex' : 'flex'
          } items-center gap-1 sm:gap-1.5 shrink-0`}
        >
          <div
            role="group"
            aria-label={t.languageSwitchAria}
            className="inline-flex items-center p-0.5 rounded-lg bg-stone-200/80 dark:bg-zinc-800/90 border border-stone-300/60 dark:border-zinc-700/70"
          >
            <button
              type="button"
              onClick={() => onChangeLanguage('es')}
              aria-pressed={language === 'es'}
              className={`min-h-[32px] px-2.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                language === 'es'
                  ? 'bg-white dark:bg-zinc-950 text-[#141413] dark:text-white shadow-xs'
                  : 'text-stone-600 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-zinc-100'
              }`}
            >
              ES
            </button>
            <button
              type="button"
              onClick={() => onChangeLanguage('en')}
              aria-pressed={language === 'en'}
              className={`min-h-[32px] px-2.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                language === 'en'
                  ? 'bg-white dark:bg-zinc-950 text-[#141413] dark:text-white shadow-xs'
                  : 'text-stone-600 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-zinc-100'
              }`}
            >
              EN
            </button>
          </div>

          {isPuzzle && onRequestReset && (
            <button
              type="button"
              onClick={onRequestReset}
              aria-label={t.resetGrid}
              title={t.resetGrid}
              className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg text-stone-600 dark:text-zinc-300 hover:bg-stone-200/70 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
            </button>
          )}

          {isPuzzle && onShufflePuzzle && (
            <button
              type="button"
              onClick={onShufflePuzzle}
              aria-label={t.shufflePuzzle}
              title={t.shufflePuzzle}
              className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg text-stone-600 dark:text-zinc-300 hover:bg-stone-200/70 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <Shuffle className="w-4 h-4" aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            onClick={onToggleDarkMode}
            aria-label={darkMode ? t.themeToggleLight : t.themeToggleDark}
            title={darkMode ? t.themeToggleLight : t.themeToggleDark}
            className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg text-stone-600 dark:text-zinc-300 hover:bg-stone-200/70 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            {darkMode ? (
              <Sun className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4" aria-hidden="true" />
            )}
          </button>

          {mode === 'library' && <PWAInstallButton t={t} />}
        </div>
      </div>
    </header>
  );
}
