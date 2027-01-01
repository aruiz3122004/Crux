import type {
  CrosswordCell,
  CrosswordPuzzle,
  Difficulty,
  Direction,
  Language,
  PlacedWord,
  ThemeId,
  WordEntry,
} from '../types/crossword';

const DIACRITIC_MAP: Record<string, string> = {
  Á: 'A',
  À: 'A',
  Ä: 'A',
  Â: 'A',
  É: 'E',
  È: 'E',
  Ë: 'E',
  Ê: 'E',
  Í: 'I',
  Ì: 'I',
  Ï: 'I',
  Î: 'I',
  Ó: 'O',
  Ò: 'O',
  Ö: 'O',
  Ô: 'O',
  Ú: 'U',
  Ù: 'U',
  Ü: 'U',
  Û: 'U',
};

/**
 * Normalizes a single letter input for crossword play.
 * Strips accents while preserving Ñ in Spanish.
 */
export function normalizeLetter(input: string, language: Language): string | null {
  if (!input) return null;
  const trimmed = input.trim().toUpperCase();
  if (!trimmed) return null;
  const ch = trimmed[0];
  if (ch === 'Ñ') {
    return language === 'es' ? 'Ñ' : 'N';
  }
  const mapped = DIACRITIC_MAP[ch] ?? ch;
  if (/^[A-Z]$/.test(mapped)) {
    return mapped;
  }
  return null;
}

export function normalizeWord(word: string, language: Language): string {
  let out = '';
  for (const ch of word.toUpperCase()) {
    const norm = normalizeLetter(ch, language);
    if (norm) out += norm;
  }
  return out;
}

interface CandidatePlacement {
  word: string;
  clue: string;
  row: number;
  col: number;
  direction: Direction;
}

interface LayoutCandidate {
  placements: CandidatePlacement[];
  intersections: number;
  area: number;
  aspectPenalty: number;
}

interface Bounds {
  minR: number;
  maxR: number;
  minC: number;
  maxC: number;
}

function keyOf(r: number, c: number): string {
  return `${r},${c}`;
}

function canPlaceWord(
  board: Map<string, string>,
  dirMap: Map<string, Set<Direction>>,
  word: string,
  row: number,
  col: number,
  direction: Direction,
  requireIntersection: boolean,
): { valid: boolean; intersections: number } {
  const dr = direction === 'down' ? 1 : 0;
  const dc = direction === 'across' ? 1 : 0;

  if (board.has(keyOf(row - dr, col - dc))) {
    return { valid: false, intersections: 0 };
  }
  if (board.has(keyOf(row + dr * word.length, col + dc * word.length))) {
    return { valid: false, intersections: 0 };
  }

  let intersections = 0;

  for (let i = 0; i < word.length; i++) {
    const r = row + dr * i;
    const c = col + dc * i;
    const k = keyOf(r, c);
    const existing = board.get(k);

    if (existing !== undefined) {
      if (existing !== word[i]) {
        return { valid: false, intersections: 0 };
      }
      const existingDirs = dirMap.get(k);
      if (existingDirs?.has(direction)) {
        return { valid: false, intersections: 0 };
      }
      intersections += 1;
    } else {
      const perp1 = keyOf(
        r + (direction === 'across' ? -1 : 0),
        c + (direction === 'down' ? -1 : 0),
      );
      const perp2 = keyOf(
        r + (direction === 'across' ? 1 : 0),
        c + (direction === 'down' ? 1 : 0),
      );
      if (board.has(perp1) || board.has(perp2)) {
        return { valid: false, intersections: 0 };
      }
    }
  }

  if (requireIntersection && intersections === 0) {
    return { valid: false, intersections: 0 };
  }

  return { valid: true, intersections };
}

function applyPlacement(
  board: Map<string, string>,
  dirMap: Map<string, Set<Direction>>,
  letterIndex: Map<string, Array<{ r: number; c: number }>>,
  bounds: Bounds,
  p: CandidatePlacement,
): void {
  const dr = p.direction === 'down' ? 1 : 0;
  const dc = p.direction === 'across' ? 1 : 0;
  for (let i = 0; i < p.word.length; i++) {
    const r = p.row + dr * i;
    const c = p.col + dc * i;
    const k = keyOf(r, c);
    const isNew = !board.has(k);
    board.set(k, p.word[i]);

    if (isNew) {
      let coords = letterIndex.get(p.word[i]);
      if (!coords) {
        coords = [];
        letterIndex.set(p.word[i], coords);
      }
      coords.push({ r, c });
      if (r < bounds.minR) bounds.minR = r;
      if (r > bounds.maxR) bounds.maxR = r;
      if (c < bounds.minC) bounds.minC = c;
      if (c > bounds.maxC) bounds.maxC = c;
    }

    let set = dirMap.get(k);
    if (!set) {
      set = new Set<Direction>();
      dirMap.set(k, set);
    }
    set.add(p.direction);
  }
}

function runGreedyPass(
  orderedEntries: { word: string; clue: string }[],
  maxWords: number,
  maxSpan: number,
  firstDir: Direction,
): LayoutCandidate {
  const board = new Map<string, string>();
  const dirMap = new Map<string, Set<Direction>>();
  const letterIndex = new Map<string, Array<{ r: number; c: number }>>();
  const bounds: Bounds = { minR: Infinity, maxR: -Infinity, minC: Infinity, maxC: -Infinity };
  const placements: CandidatePlacement[] = [];
  let totalIntersections = 0;

  if (orderedEntries.length === 0) {
    return { placements: [], intersections: 0, area: 0, aspectPenalty: 0 };
  }

  const first = orderedEntries[0];
  const initial: CandidatePlacement = {
    word: first.word,
    clue: first.clue,
    row: 0,
    col: 0,
    direction: firstDir,
  };
  applyPlacement(board, dirMap, letterIndex, bounds, initial);
  placements.push(initial);

  const remaining = orderedEntries.slice(1);
  let progressed = true;

  while (progressed && placements.length < maxWords && remaining.length > 0) {
    progressed = false;

    for (let idx = 0; idx < remaining.length; idx++) {
      if (placements.length >= maxWords) break;
      const entry = remaining[idx];

      let bestMove: {
        row: number;
        col: number;
        direction: Direction;
        score: number;
        intersections: number;
      } | null = null;

      const tried = new Set<string>();

      for (let i = 0; i < entry.word.length; i++) {
        const ch = entry.word[i];
        const positions = letterIndex.get(ch);
        if (!positions) continue;

        for (let pIdx = 0; pIdx < positions.length; pIdx++) {
          const { r: br, c: bc } = positions[pIdx];

          for (const dir of ['across', 'down'] as Direction[]) {
            const startR = dir === 'down' ? br - i : br;
            const startC = dir === 'across' ? bc - i : bc;
            const moveKey = `${startR},${startC},${dir}`;
            if (tried.has(moveKey)) continue;
            tried.add(moveKey);

            const endR = startR + (dir === 'down' ? entry.word.length - 1 : 0);
            const endC = startC + (dir === 'across' ? entry.word.length - 1 : 0);
            const minR = startR < bounds.minR ? startR : bounds.minR;
            const maxR = endR > bounds.maxR ? endR : bounds.maxR;
            const minC = startC < bounds.minC ? startC : bounds.minC;
            const maxC = endC > bounds.maxC ? endC : bounds.maxC;
            const height = maxR - minR + 1;
            const width = maxC - minC + 1;

            if (height > maxSpan || width > maxSpan) continue;

            const check = canPlaceWord(board, dirMap, entry.word, startR, startC, dir, true);
            if (!check.valid) continue;

            const area = height * width;
            const aspectDiff = Math.abs(height - width);
            const score = check.intersections * 85 - area * 0.9 - aspectDiff * 4;

            if (!bestMove || score > bestMove.score) {
              bestMove = {
                row: startR,
                col: startC,
                direction: dir,
                score,
                intersections: check.intersections,
              };
            }
          }
        }
      }

      if (bestMove) {
        const placed: CandidatePlacement = {
          word: entry.word,
          clue: entry.clue,
          row: bestMove.row,
          col: bestMove.col,
          direction: bestMove.direction,
        };
        applyPlacement(board, dirMap, letterIndex, bounds, placed);
        placements.push(placed);
        totalIntersections += bestMove.intersections;
        remaining.splice(idx, 1);
        progressed = true;
        break;
      }
    }
  }

  const height = bounds.maxR - bounds.minR + 1;
  const width = bounds.maxC - bounds.minC + 1;

  return {
    placements,
    intersections: totalIntersections,
    area: height * width,
    aspectPenalty: Math.abs(height - width),
  };
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWithSeed<T>(items: T[], seed: number): T[] {
  const arr = [...items];
  const rand = mulberry32(seed);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Deterministically builds an optimal, conflict-free, single-component crossword grid.
 * When a positive seed is supplied, shuffles candidate words deterministically for variety.
 * Automatically relaxes maxSpan slightly only if needed to guarantee exact targetWords.
 */
export function generateCrossword(params: {
  id: string;
  themeId: ThemeId;
  difficulty: Difficulty;
  language: Language;
  entries: WordEntry[];
  targetWords: number;
  maxSpan: number;
  seed?: number;
}): CrosswordPuzzle {
  const { id, themeId, difficulty, language, entries, targetWords, maxSpan, seed = 0 } = params;

  const cleaned = entries
    .map((e) => ({
      word: normalizeWord(e.word, language),
      clue: e.clue.trim(),
    }))
    .filter((e) => e.word.length >= 3);

  const seen = new Set<string>();
  const unique = cleaned.filter((e) => {
    if (seen.has(e.word)) return false;
    seen.add(e.word);
    return true;
  });

  // Default (seed <= 0): sort longest first for strong crossword spines.
  // Seeded (seed > 0): shuffle deterministically so each seed builds a distinct grid.
  const baseOrder =
    seed > 0
      ? shuffleWithSeed(unique, seed)
      : [...unique].sort(
          (a, b) => b.word.length - a.word.length || a.word.localeCompare(b.word),
        );

  let best: LayoutCandidate | null = null as LayoutCandidate | null;
  const spanCandidates = [maxSpan, maxSpan + 4, maxSpan + 8];
  const anchorCount = Math.min(baseOrder.length, 4);

  for (const span of spanCandidates) {
    for (let startIdx = 0; startIdx < anchorCount; startIdx++) {
      const ordered = [
        baseOrder[startIdx],
        ...baseOrder.slice(0, startIdx),
        ...baseOrder.slice(startIdx + 1),
      ];

      for (const firstDir of ['across', 'down'] as Direction[]) {
        const candidate = runGreedyPass(ordered, targetWords, span, firstDir);
        if (best === null) {
          best = candidate;
        } else {
          const betterCount = candidate.placements.length > best.placements.length;
          const sameCount = candidate.placements.length === best.placements.length;
          const betterQuality =
            sameCount &&
            candidate.intersections * 50 - candidate.area - candidate.aspectPenalty * 4 >
              best.intersections * 50 - best.area - best.aspectPenalty * 4;
          if (betterCount || betterQuality) {
            best = candidate;
          }
        }
      }
    }
    if (best !== null && best.placements.length >= targetWords) {
      break;
    }
  }

  const chosen: CandidatePlacement[] = best ? best.placements : [];

  let minR = Infinity;
  let maxR = -Infinity;
  let minC = Infinity;
  let maxC = -Infinity;

  for (const p of chosen) {
    const endR = p.row + (p.direction === 'down' ? p.word.length - 1 : 0);
    const endC = p.col + (p.direction === 'across' ? p.word.length - 1 : 0);
    minR = Math.min(minR, p.row);
    maxR = Math.max(maxR, endR);
    minC = Math.min(minC, p.col);
    maxC = Math.max(maxC, endC);
  }

  const rows = chosen.length > 0 ? maxR - minR + 1 : 0;
  const cols = chosen.length > 0 ? maxC - minC + 1 : 0;

  const cells: CrosswordCell[][] = Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => ({
      row: r,
      col: c,
      letter: null,
      number: null,
      acrossId: null,
      downId: null,
    })),
  );

  const normalizedPlacements = chosen.map((p) => ({
    ...p,
    row: p.row - minR,
    col: p.col - minC,
  }));

  const startPositions = new Map<string, number>();
  let nextNumber = 1;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const startsHere = normalizedPlacements.some((p) => p.row === r && p.col === c);
      if (startsHere) {
        startPositions.set(keyOf(r, c), nextNumber);
        cells[r][c].number = nextNumber;
        nextNumber += 1;
      }
    }
  }

  const words: PlacedWord[] = normalizedPlacements
    .map((p) => {
      const num = startPositions.get(keyOf(p.row, p.col))!;
      const wordId = `${num}-${p.direction}`;
      const dr = p.direction === 'down' ? 1 : 0;
      const dc = p.direction === 'across' ? 1 : 0;
      for (let i = 0; i < p.word.length; i++) {
        const r = p.row + dr * i;
        const c = p.col + dc * i;
        cells[r][c].letter = p.word[i];
        if (p.direction === 'across') {
          cells[r][c].acrossId = wordId;
        } else {
          cells[r][c].downId = wordId;
        }
      }
      return {
        id: wordId,
        number: num,
        direction: p.direction,
        word: p.word,
        clue: p.clue,
        row: p.row,
        col: p.col,
        length: p.word.length,
      };
    })
    .sort((a, b) => {
      if (a.direction !== b.direction) return a.direction === 'across' ? -1 : 1;
      return a.number - b.number;
    });

  let totalPlayableCells = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (cells[r][c].letter !== null) totalPlayableCells += 1;
    }
  }

  return {
    id,
    themeId,
    difficulty,
    language,
    rows,
    cols,
    cells,
    words,
    totalPlayableCells,
  };
}
