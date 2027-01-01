import type {
  CrosswordPuzzle,
  Direction,
  PlacedWord,
  WordStatus,
} from '../types/crossword';

export function cellKey(row: number, col: number): string {
  return `${row},${col}`;
}

export function getWordCells(word: PlacedWord): Array<{ row: number; col: number }> {
  const dr = word.direction === 'down' ? 1 : 0;
  const dc = word.direction === 'across' ? 1 : 0;
  return Array.from({ length: word.length }, (_, i) => ({
    row: word.row + dr * i,
    col: word.col + dc * i,
  }));
}

export function getWordById(puzzle: CrosswordPuzzle, wordId: string | null): PlacedWord | null {
  if (!wordId) return null;
  return puzzle.words.find((w) => w.id === wordId) ?? null;
}

export function findWordAt(
  puzzle: CrosswordPuzzle,
  row: number,
  col: number,
  preferredDirection: Direction,
): PlacedWord | null {
  const cell = puzzle.cells[row]?.[col];
  if (!cell || cell.letter === null) return null;

  const preferredId = preferredDirection === 'across' ? cell.acrossId : cell.downId;
  if (preferredId) return getWordById(puzzle, preferredId);

  const fallbackId = preferredDirection === 'across' ? cell.downId : cell.acrossId;
  return getWordById(puzzle, fallbackId);
}

/**
 * Returns the next sequential cell inside the active word so typing a full word
 * across already-filled intersections stays naturally aligned letter-for-letter.
 */
export function getNextCellInWord(
  word: PlacedWord,
  currentRow: number,
  currentCol: number,
): { row: number; col: number } {
  const coords = getWordCells(word);
  const idx = coords.findIndex((c) => c.row === currentRow && c.col === currentCol);
  if (idx === -1) return coords[0];
  if (idx + 1 < coords.length) {
    return coords[idx + 1];
  }
  return coords[idx];
}

export function getPrevCellInWord(
  word: PlacedWord,
  currentRow: number,
  currentCol: number,
): { row: number; col: number } {
  const coords = getWordCells(word);
  const idx = coords.findIndex((c) => c.row === currentRow && c.col === currentCol);
  if (idx <= 0) return coords[0];
  return coords[idx - 1];
}

export function moveByArrow(
  puzzle: CrosswordPuzzle,
  row: number,
  col: number,
  arrow: 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight',
): { row: number; col: number } {
  const dr = arrow === 'ArrowDown' ? 1 : arrow === 'ArrowUp' ? -1 : 0;
  const dc = arrow === 'ArrowRight' ? 1 : arrow === 'ArrowLeft' ? -1 : 0;

  let r = row + dr;
  let c = col + dc;

  while (r >= 0 && r < puzzle.rows && c >= 0 && c < puzzle.cols) {
    if (puzzle.cells[r][c].letter !== null) {
      return { row: r, col: c };
    }
    r += dr;
    c += dc;
  }

  return { row, col };
}

export function getAdjacentWord(
  puzzle: CrosswordPuzzle,
  currentWordId: string | null,
  delta: 1 | -1,
): PlacedWord | null {
  if (puzzle.words.length === 0) return null;
  const idx = puzzle.words.findIndex((w) => w.id === currentWordId);
  if (idx === -1) return puzzle.words[0];
  const nextIdx = (idx + delta + puzzle.words.length) % puzzle.words.length;
  return puzzle.words[nextIdx];
}

export function isWordFilled(word: PlacedWord, entries: Record<string, string>): boolean {
  return getWordCells(word).every((c) => Boolean(entries[cellKey(c.row, c.col)]));
}

/**
 * Evaluates a single word:
 * - 'empty': no letters entered
 * - 'incomplete': some letters entered, not all cells filled
 * - 'correct': all cells filled and every letter matches
 * - 'incorrect': all cells filled and at least one letter does not match
 */
export function getWordStatus(word: PlacedWord, entries: Record<string, string>): WordStatus {
  const coords = getWordCells(word);
  let filled = 0;
  let exact = 0;

  for (let i = 0; i < coords.length; i++) {
    const val = entries[cellKey(coords[i].row, coords[i].col)];
    if (val) {
      filled += 1;
      if (val === word.word[i]) {
        exact += 1;
      }
    }
  }

  if (filled === 0) return 'empty';
  if (filled < coords.length) return 'incomplete';
  return exact === coords.length ? 'correct' : 'incorrect';
}

export function getWordStatusMap(
  puzzle: CrosswordPuzzle,
  entries: Record<string, string>,
): Record<string, WordStatus> {
  const map: Record<string, WordStatus> = {};
  for (const w of puzzle.words) {
    map[w.id] = getWordStatus(w, entries);
  }
  return map;
}

export type CellValidationState = 'neutral' | 'correct' | 'incorrect';

/**
 * Determines cell background validation state based on completed words passing through it.
 * - If any completed word containing this cell is incorrect -> 'incorrect' (red)
 * - Else if any completed word containing this cell is correct -> 'correct' (green)
 * - Otherwise -> 'neutral'
 */
export function getCellValidationMap(
  puzzle: CrosswordPuzzle,
  wordStatuses: Record<string, WordStatus>,
): Record<string, CellValidationState> {
  const cellStates: Record<string, CellValidationState> = {};

  for (const w of puzzle.words) {
    const status = wordStatuses[w.id];
    if (status !== 'correct' && status !== 'incorrect') continue;

    for (const coord of getWordCells(w)) {
      const k = cellKey(coord.row, coord.col);
      if (status === 'incorrect') {
        cellStates[k] = 'incorrect';
      } else if (cellStates[k] !== 'incorrect') {
        cellStates[k] = 'correct';
      }
    }
  }

  return cellStates;
}

export interface BoardEvaluation {
  filledCount: number;
  totalCount: number;
  correctWordCount: number;
  incorrectWordCount: number;
  totalWords: number;
  progressPercent: number;
  isFull: boolean;
  isSolved: boolean;
}

/**
 * Evaluates current grid progress.
 * progressPercent is strictly based on the ratio of CORRECT words to total words.
 */
export function evaluateBoard(
  puzzle: CrosswordPuzzle,
  entries: Record<string, string>,
): BoardEvaluation {
  let filledCount = 0;
  let exactMatches = 0;

  for (let r = 0; r < puzzle.rows; r++) {
    for (let c = 0; c < puzzle.cols; c++) {
      const expected = puzzle.cells[r][c].letter;
      if (expected === null) continue;
      const actual = entries[cellKey(r, c)];
      if (actual) {
        filledCount += 1;
        if (actual === expected) {
          exactMatches += 1;
        }
      }
    }
  }

  let correctWordCount = 0;
  let incorrectWordCount = 0;

  for (const w of puzzle.words) {
    const status = getWordStatus(w, entries);
    if (status === 'correct') {
      correctWordCount += 1;
    } else if (status === 'incorrect') {
      incorrectWordCount += 1;
    }
  }

  const totalCount = puzzle.totalPlayableCells;
  const totalWords = puzzle.words.length;
  const isFull = totalCount > 0 && filledCount === totalCount;
  const isSolved = totalWords > 0 && correctWordCount === totalWords && exactMatches === totalCount;
  const progressPercent =
    totalWords > 0 ? Math.round((correctWordCount / totalWords) * 100) : 0;

  return {
    filledCount,
    totalCount,
    correctWordCount,
    incorrectWordCount,
    totalWords,
    progressPercent,
    isFull,
    isSolved,
  };
}

export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
