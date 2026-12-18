import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generate, solve, rng, isValidSolution, LEVELS } from '../app/lib/sudoku.js';
import { make, parseLists, find, letters, THEMES } from '../app/lib/wordsearch.js';

test('every sudoku has exactly one solution, which is a valid grid', () => {
  const r = rng('test');
  for (const level of Object.keys(LEVELS)) {
    for (let i = 0; i < 5; i++) {
      const p = generate(level, r);
      assert.equal(solve(p.puzzle, 2).count, 1, `${level} ${i}`);
      assert.ok(isValidSolution(p.solution));
      assert.deepEqual(solve(p.puzzle, 1).solution, p.solution);
      p.puzzle.forEach((v, k) => { if (v) assert.equal(v, p.solution[k]); });
      assert.ok(p.clues <= LEVELS[level].clues + 2, `${level} has ${p.clues} clues`);
    }
  }
});

test('harder sudoku levels give fewer clues', () => {
  const r = rng(7);
  const avg = (level) => [0, 1, 2, 3].map(() => generate(level, r).clues).reduce((a, b) => a + b) / 4;
  assert.ok(avg('easy') > avg('medium'));
  assert.ok(avg('medium') > avg('expert'));
});

test('the same seed makes the same puzzles', () => {
  assert.deepEqual(generate('hard', rng('abc')).puzzle, generate('hard', rng('abc')).puzzle);
});

test('word lists are read as "Theme: word, word"', () => {
  const lists = parseLists('Fruit: apple, Banana, apple, ki, rolling pin\n\njust, some, words');
  assert.equal(lists[0].title, 'Fruit');
  assert.deepEqual(lists[0].words, ['apple', 'Banana', 'rolling pin']);
  assert.equal(lists[1].title, 'Puzzle 2');
  assert.equal(parseLists(THEMES).length, 10);
});

test('every placed word can be found in its grid, along its level\'s directions', () => {
  const r = rng(3);
  for (const level of ['easy', 'medium', 'hard']) {
    const lists = parseLists(THEMES);
    for (const l of lists) {
      const p = make(l.words, level, r);
      for (const w of p.placed) {
        const hits = find(p.grid, w.key);
        assert.ok(hits.some((h) => h.r === w.r && h.c === w.c && h.dr === w.dr && h.dc === w.dc), `${w.word} in ${l.title}`);
        if (level === 'easy') assert.ok((w.dr === 0 && w.dc === 1) || (w.dr === 1 && w.dc === 0));
      }
      assert.equal(p.placed.length + p.skipped.length, l.words.length);
      assert.ok(p.grid.every((row) => row.every((ch) => /^[A-Z]$/.test(ch))));
    }
  }
});

test('words longer than the grid are left out and listed', () => {
  const p = make(['abcdefghijklmnopqrstuvwxyz', 'cat'], 'easy', rng(1));
  assert.deepEqual(p.skipped, ['abcdefghijklmnopqrstuvwxyz']);
  assert.equal(letters("Crème brûlée!"), 'CREMEBRULEE');
});
