// Sudoku puzzles with exactly one solution.
// A grid is an array of 81 numbers, row by row, with 0 for an empty square.

// A small random number generator that gives the same numbers for the same
// seed, so a book can be made again exactly.
export function rng(seed) {
  let a = typeof seed === 'number' ? seed >>> 0 : hash(String(seed));
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function shuffle(list, rand) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

const ROW = (i) => Math.floor(i / 9);
const COL = (i) => i % 9;
const BOX = (i) => Math.floor(ROW(i) / 3) * 3 + Math.floor(COL(i) / 3);
const ALL = 0x3fe; // bits 1 to 9
const bits = (m) => { let c = 0; while (m) { m &= m - 1; c++; } return c; };

// Counts solutions, stopping at `limit`. Returns { count, solution }.
export function solve(grid, limit = 2, rand = null) {
  const g = grid.slice();
  const rows = new Array(9).fill(0), cols = new Array(9).fill(0), boxes = new Array(9).fill(0);
  for (let i = 0; i < 81; i++) {
    const v = g[i];
    if (!v) continue;
    const b = 1 << v;
    if ((rows[ROW(i)] | cols[COL(i)] | boxes[BOX(i)]) & b) return { count: 0, solution: null };
    rows[ROW(i)] |= b; cols[COL(i)] |= b; boxes[BOX(i)] |= b;
  }
  let count = 0, solution = null;
  const step = () => {
    // Fill the empty square with the fewest choices first.
    let best = -1, bestMask = 0, bestN = 10;
    for (let i = 0; i < 81; i++) {
      if (g[i]) continue;
      const m = ALL & ~(rows[ROW(i)] | cols[COL(i)] | boxes[BOX(i)]);
      const k = bits(m);
      if (k < bestN) { best = i; bestMask = m; bestN = k; if (k <= 1) break; }
    }
    if (best < 0) { count++; if (!solution) solution = g.slice(); return count >= limit; }
    if (!bestN) return false;
    let digits = [];
    for (let d = 1; d <= 9; d++) if (bestMask & (1 << d)) digits.push(d);
    if (rand) digits = shuffle(digits, rand);
    const r = ROW(best), c = COL(best), x = BOX(best);
    for (const d of digits) {
      const b = 1 << d;
      g[best] = d; rows[r] |= b; cols[c] |= b; boxes[x] |= b;
      if (step()) return true;
      g[best] = 0; rows[r] &= ~b; cols[c] &= ~b; boxes[x] &= ~b;
    }
    return false;
  };
  step();
  return { count, solution };
}

export const LEVELS = {
  easy: { name: 'Easy', clues: 40 },
  medium: { name: 'Medium', clues: 32 },
  hard: { name: 'Hard', clues: 27 },
  expert: { name: 'Expert', clues: 24 },
};

// Makes one puzzle. Squares are taken away, in mirrored pairs first and
// then one at a time, while the puzzle still has exactly one solution, until
// it has about the level's number of clues. Harder levels try a few times
// and keep the puzzle with the fewest clues.
export function generate(level = 'medium', rand = rng(1)) {
  const target = (LEVELS[level] || LEVELS.medium).clues;
  const tries = { easy: 1, medium: 2, hard: 4, expert: 10 }[level] || 2;
  let best = null;
  for (let t = 0; t < tries; t++) {
    const p = attempt(target, rand);
    if (!best || p.clues < best.clues) best = p;
    if (best.clues <= target) break;
  }
  return { ...best, level };
}

function attempt(target, rand) {
  const solution = solve(new Array(81).fill(0), 1, rand).solution;
  const puzzle = solution.slice();
  let clues = 81;
  const remove = (cells) => {
    if (clues - cells.length < target - 1) return;
    const keep = cells.map((i) => puzzle[i]);
    cells.forEach((i) => { puzzle[i] = 0; });
    if (solve(puzzle, 2).count !== 1) cells.forEach((i, k) => { puzzle[i] = keep[k]; });
    else clues -= cells.length;
  };
  for (const i of shuffle([...Array(41).keys()], rand)) {
    if (clues <= target) break;
    if (puzzle[i]) remove(i === 40 ? [40] : [i, 80 - i]);
  }
  for (const i of shuffle([...Array(81).keys()], rand)) {
    if (clues <= target) break;
    if (puzzle[i]) remove([i]);
  }
  return { puzzle, solution, clues };
}

export function isValidSolution(grid) {
  for (let k = 0; k < 9; k++) {
    const r = new Set(), c = new Set(), b = new Set();
    for (let m = 0; m < 9; m++) {
      r.add(grid[k * 9 + m]);
      c.add(grid[m * 9 + k]);
      b.add(grid[(Math.floor(k / 3) * 3 + Math.floor(m / 3)) * 9 + (k % 3) * 3 + (m % 3)]);
    }
    if ([r, c, b].some((s) => s.size !== 9 || s.has(0))) return false;
  }
  return true;
}
