import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeLetter, normalizeWord } from './crosswordGenerator';
import {
  cellKey,
  evaluateBoard,
  findWordAt,
  formatDuration,
  getAdjacentWord,
  getCellValidationMap,
  getNextCellInWord,
  getPrevCellInWord,
  getWordCells,
  getWordStatus,
  getWordStatusMap,
  isWordFilled,
  moveByArrow,
} from './gameLogic';
import {
  getAllPuzzlesForLanguage,
  getPuzzle,
  TARGET_WORDS_BY_DIFFICULTY,
  THEMES,
} from '../data/puzzles';
import { parseStoredState } from '../utils/storage';
import type { CrosswordPuzzle, Language } from '../types/crossword';

function verifyPuzzleIntegrity(puzzle: CrosswordPuzzle): void {
  const expectedCount = TARGET_WORDS_BY_DIFFICULTY[puzzle.difficulty];
  assert.equal(
    puzzle.words.length,
    expectedCount,
    `${puzzle.id}: expected exactly ${expectedCount} words, got ${puzzle.words.length}`,
  );
  assert.ok(puzzle.rows >= 5 && puzzle.cols >= 5, `${puzzle.id}: invalid dimensions ${puzzle.rows}x${puzzle.cols}`);

  const hasAcross = puzzle.words.some((w) => w.direction === 'across');
  const hasDown = puzzle.words.some((w) => w.direction === 'down');
  assert.ok(hasAcross && hasDown, `${puzzle.id}: must have both across and down words`);

  // 1. Every placed word matches grid cells and has valid clue text
  for (const w of puzzle.words) {
    assert.ok(w.clue.length >= 8, `${puzzle.id} ${w.word}: clue too short`);
    const coords = getWordCells(w);
    coords.forEach((coord, idx) => {
      const cell = puzzle.cells[coord.row]?.[coord.col];
      assert.ok(cell, `${puzzle.id} ${w.word}: out of bounds at ${coord.row},${coord.col}`);
      assert.equal(
        cell.letter,
        w.word[idx],
        `${puzzle.id} ${w.word}: letter mismatch at ${coord.row},${coord.col}`,
      );
    });
  }

  // 2. Every horizontal or vertical run of length >= 2 must correspond to an exact placed word
  const acrossSet = new Set(
    puzzle.words
      .filter((w) => w.direction === 'across')
      .map((w) => `${w.row},${w.col}:${w.length}:${w.word}`),
  );
  const downSet = new Set(
    puzzle.words
      .filter((w) => w.direction === 'down')
      .map((w) => `${w.row},${w.col}:${w.length}:${w.word}`),
  );

  for (let r = 0; r < puzzle.rows; r++) {
    let c = 0;
    while (c < puzzle.cols) {
      if (puzzle.cells[r][c].letter !== null) {
        const start = c;
        let run = '';
        while (c < puzzle.cols && puzzle.cells[r][c].letter !== null) {
          run += puzzle.cells[r][c].letter;
          c++;
        }
        if (run.length >= 2) {
          assert.ok(
            acrossSet.has(`${r},${start}:${run.length}:${run}`),
            `${puzzle.id}: illegal horizontal letter run "${run}" at (${r},${start})`,
          );
        }
      } else {
        c++;
      }
    }
  }

  for (let c = 0; c < puzzle.cols; c++) {
    let r = 0;
    while (r < puzzle.rows) {
      if (puzzle.cells[r][c].letter !== null) {
        const start = r;
        let run = '';
        while (r < puzzle.rows && puzzle.cells[r][c].letter !== null) {
          run += puzzle.cells[r][c].letter;
          r++;
        }
        if (run.length >= 2) {
          assert.ok(
            downSet.has(`${start},${c}:${run.length}:${run}`),
            `${puzzle.id}: illegal vertical letter run "${run}" at (${start},${c})`,
          );
        }
      } else {
        r++;
      }
    }
  }

  // 3. Single connected component via BFS
  let firstPlayable: { r: number; c: number } | null = null;
  let totalPlayable = 0;
  for (let r = 0; r < puzzle.rows; r++) {
    for (let c = 0; c < puzzle.cols; c++) {
      if (puzzle.cells[r][c].letter !== null) {
        if (!firstPlayable) firstPlayable = { r, c };
        totalPlayable++;
      }
    }
  }
  assert.equal(totalPlayable, puzzle.totalPlayableCells);
  assert.ok(firstPlayable, `${puzzle.id}: no playable cells`);

  const visited = new Set<string>();
  const queue = [firstPlayable];
  visited.add(cellKey(firstPlayable.r, firstPlayable.c));
  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (const [dr, dc] of [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ]) {
      const nr = cur.r + dr;
      const nc = cur.c + dc;
      const k = cellKey(nr, nc);
      if (
        nr >= 0 &&
        nr < puzzle.rows &&
        nc >= 0 &&
        nc < puzzle.cols &&
        puzzle.cells[nr][nc].letter !== null &&
        !visited.has(k)
      ) {
        visited.add(k);
        queue.push({ r: nr, c: nc });
      }
    }
  }
  assert.equal(visited.size, totalPlayable, `${puzzle.id}: disconnected crossword islands detected`);
}

test('normalizeLetter handles Spanish accents and Ñ properly', () => {
  assert.equal(normalizeLetter('á', 'es'), 'A');
  assert.equal(normalizeLetter('é', 'es'), 'E');
  assert.equal(normalizeLetter('ü', 'es'), 'U');
  assert.equal(normalizeLetter('ñ', 'es'), 'Ñ');
  assert.equal(normalizeLetter('ñ', 'en'), 'N');
  assert.equal(normalizeLetter('7', 'es'), null);
  assert.equal(normalizeWord('Montaña', 'es'), 'MONTAÑA');
  assert.equal(normalizeWord('Cañón', 'es'), 'CAÑON');
});

test('all 72 bilingual puzzles across 12 themes and 3 levels (10/20/30 words) pass structural checks', () => {
  const languages: Language[] = ['es', 'en'];
  let totalChecked = 0;

  assert.equal(THEMES.length, 12);
  assert.equal(THEMES[0].id, 'general');

  for (const lang of languages) {
    const puzzles = getAllPuzzlesForLanguage(lang);
    assert.equal(puzzles.length, THEMES.length * 3);
    for (const puzzle of puzzles) {
      verifyPuzzleIntegrity(puzzle);
      totalChecked++;
    }
  }

  assert.equal(totalChecked, 72);
});

test('word status, cell green/red coloring, and correct-word-only percentage work accurately', () => {
  const puzzle = getPuzzle('es', 'general', 1);
  assert.equal(puzzle.words.length, 10);

  const w0 = puzzle.words[0];
  const w1 = puzzle.words[1];

  // Empty board -> 0%
  const emptyEval = evaluateBoard(puzzle, {});
  assert.equal(emptyEval.correctWordCount, 0);
  assert.equal(emptyEval.progressPercent, 0);

  // Fill w0 CORRECTLY -> 1/10 = 10%, w0 status = 'correct', cells = 'correct'
  const entriesWithOneCorrect: Record<string, string> = {};
  getWordCells(w0).forEach((coord, i) => {
    entriesWithOneCorrect[cellKey(coord.row, coord.col)] = w0.word[i];
  });
  assert.equal(getWordStatus(w0, entriesWithOneCorrect), 'correct');
  const eval1 = evaluateBoard(puzzle, entriesWithOneCorrect);
  assert.equal(eval1.correctWordCount, 1);
  assert.equal(eval1.progressPercent, 10);

  const statusMap1 = getWordStatusMap(puzzle, entriesWithOneCorrect);
  const cellMap1 = getCellValidationMap(puzzle, statusMap1);
  assert.equal(cellMap1[cellKey(w0.row, w0.col)], 'correct');

  // Fill w1 INCORRECTLY (without clobbering w0 cells) -> progress MUST stay 10%, w1 = 'incorrect'
  const w0Keys = new Set(getWordCells(w0).map((c) => cellKey(c.row, c.col)));
  const entriesWithWrong = { ...entriesWithOneCorrect };
  let mutated = false;
  getWordCells(w1).forEach((coord, i) => {
    const k = cellKey(coord.row, coord.col);
    if (!w0Keys.has(k)) {
      const wrongChar = w1.word[i] === 'Z' ? 'A' : 'Z';
      entriesWithWrong[k] = wrongChar;
      mutated = true;
    }
  });
  assert.ok(mutated);
  assert.equal(getWordStatus(w1, entriesWithWrong), 'incorrect');
  const eval2 = evaluateBoard(puzzle, entriesWithWrong);
  assert.equal(eval2.correctWordCount, 1);
  assert.equal(eval2.incorrectWordCount, 1);
  assert.equal(eval2.progressPercent, 10);

  const statusMap2 = getWordStatusMap(puzzle, entriesWithWrong);
  const cellMap2 = getCellValidationMap(puzzle, statusMap2);
  const nonSharedW1 = getWordCells(w1).find((c) => !w0Keys.has(cellKey(c.row, c.col)))!;
  assert.equal(cellMap2[cellKey(nonSharedW1.row, nonSharedW1.col)], 'incorrect');

  // Fill ENTIRE puzzle with wrong letters -> 0% progress (NOT 100%)
  const allWrong: Record<string, string> = {};
  for (let r = 0; r < puzzle.rows; r++) {
    for (let c = 0; c < puzzle.cols; c++) {
      const expected = puzzle.cells[r][c].letter;
      if (expected) {
        allWrong[cellKey(r, c)] = expected === 'X' ? 'Y' : 'X';
      }
    }
  }
  const wrongFullEval = evaluateBoard(puzzle, allWrong);
  assert.equal(wrongFullEval.isFull, true);
  assert.equal(wrongFullEval.isSolved, false);
  assert.equal(wrongFullEval.correctWordCount, 0);
  assert.equal(wrongFullEval.progressPercent, 0);

  // Fill ENTIRE puzzle correctly -> 100% solved
  const allCorrect: Record<string, string> = {};
  for (let r = 0; r < puzzle.rows; r++) {
    for (let c = 0; c < puzzle.cols; c++) {
      const expected = puzzle.cells[r][c].letter;
      if (expected) allCorrect[cellKey(r, c)] = expected;
    }
  }
  const solvedEval = evaluateBoard(puzzle, allCorrect);
  assert.equal(solvedEval.isSolved, true);
  assert.equal(solvedEval.correctWordCount, 10);
  assert.equal(solvedEval.progressPercent, 100);
});

test('cursor navigation, word cycling, and duration formatting behave deterministically', () => {
  const puzzle = getPuzzle('en', 'cities', 1);
  const w0 = puzzle.words[0];
  const coords = getWordCells(w0);

  assert.equal(isWordFilled(w0, {}), false);

  const next = getNextCellInWord(w0, coords[0].row, coords[0].col);
  assert.deepEqual(next, coords[1]);

  const prev = getPrevCellInWord(w0, coords[1].row, coords[1].col);
  assert.deepEqual(prev, coords[0]);

  const found = findWordAt(puzzle, coords[0].row, coords[0].col, w0.direction);
  assert.equal(found?.id, w0.id);

  const nextWord = getAdjacentWord(puzzle, w0.id, 1);
  assert.ok(nextWord && nextWord.id !== w0.id);
  const wrappedBack = getAdjacentWord(puzzle, nextWord.id, -1);
  assert.equal(wrappedBack?.id, w0.id);

  const moved = moveByArrow(
    puzzle,
    coords[0].row,
    coords[0].col,
    w0.direction === 'across' ? 'ArrowRight' : 'ArrowDown',
  );
  assert.deepEqual(moved, coords[1]);

  assert.equal(formatDuration(0), '00:00');
  assert.equal(formatDuration(125), '02:05');
});

test('storage parser safely restores v2 state with correctWords and handles malformed input', () => {
  const fallback = parseStoredState('{not-valid-json');
  assert.equal(fallback.preferences.language, 'es');
  assert.deepEqual(fallback.progress, {});

  const serialized = JSON.stringify({
    version: 2,
    preferences: { language: 'en', darkMode: true, soundEnabled: false, lastPuzzleId: 'en-general-1' },
    progress: {
      'en-general-1': {
        puzzleId: 'en-general-1',
        entries: { '0,0': 'c' },
        correctWords: 3,
        totalWords: 10,
        progressPercent: 30,
        completed: false,
        elapsedSeconds: 42,
        updatedAt: 1000,
      },
    },
  });
  const restored = parseStoredState(serialized);
  assert.equal(restored.preferences.language, 'en');
  assert.equal(restored.preferences.darkMode, true);
  assert.equal(restored.progress['en-general-1'].entries['0,0'], 'C');
  assert.equal(restored.progress['en-general-1'].correctWords, 3);
  assert.equal(restored.progress['en-general-1'].progressPercent, 30);
});

test('seeded puzzles use combined theme pool, pass integrity, and vary across seeds', () => {
  const defaultTech = getPuzzle('es', 'technology', 1, 0);
  const seed42 = getPuzzle('es', 'technology', 1, 42);
  const seed99 = getPuzzle('es', 'technology', 1, 99);
  const astro777 = getPuzzle('en', 'astronomy', 2, 777);

  verifyPuzzleIntegrity(seed42);
  verifyPuzzleIntegrity(seed99);
  verifyPuzzleIntegrity(astro777);

  const wordsOf = (p: CrosswordPuzzle) =>
    p.words
      .map((w) => w.word)
      .sort()
      .join(',');

  assert.notEqual(wordsOf(defaultTech), wordsOf(seed42));
  assert.notEqual(wordsOf(seed42), wordsOf(seed99));
  assert.equal(seed42.id, defaultTech.id);
});
