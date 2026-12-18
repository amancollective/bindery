// Word search puzzles made from your own word lists.

import { shuffle } from './sudoku.js';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

// Directions words may run in, by level: [row step, column step].
export const LEVELS = {
  easy: { name: 'Easy', size: 12, dirs: [[0, 1], [1, 0]] },
  medium: { name: 'Medium', size: 15, dirs: [[0, 1], [1, 0], [1, 1], [-1, 1]] },
  hard: { name: 'Hard', size: 17, dirs: [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]] },
};

// Ready-made themes, so a book can be made before writing any lists.
export const THEMES = `Animals: elephant, giraffe, zebra, kangaroo, penguin, dolphin, tiger, rabbit, squirrel, hedgehog, otter, panda, koala, beaver, falcon
Fruit: apple, banana, cherry, mango, papaya, peach, plum, kiwi, lemon, orange, grape, melon, apricot, guava, lychee
Weather: sunshine, rainbow, thunder, drizzle, breeze, cloudy, frost, hail, storm, mist, monsoon, humid, snowfall, gale, forecast
Kitchen: spatula, whisk, ladle, kettle, toaster, oven, blender, colander, skillet, grater, teapot, napkin, saucepan, rolling pin, fork
Ocean: coral, seaweed, octopus, jellyfish, starfish, whale, shark, tide, current, lagoon, reef, oyster, sailor, harbour, plankton
Garden: tulip, daisy, rose, shovel, compost, seedling, watering can, hedge, lavender, sunflower, trowel, greenhouse, bulb, ivy, orchid
Travel: passport, suitcase, airport, ticket, journey, hotel, compass, postcard, luggage, cruise, ferry, station, souvenir, map, holiday
Space: planet, comet, galaxy, orbit, rocket, nebula, asteroid, meteor, saturn, jupiter, mercury, astronaut, telescope, moon, eclipse
Music: guitar, violin, piano, trumpet, melody, rhythm, chorus, drum, flute, harmony, cello, tempo, ballad, concert, lyrics
Sports: tennis, cricket, football, hockey, cycling, rowing, archery, karate, sprint, marathon, golf, rugby, skiing, boxing, netball`;

// Reads lists written one per line as "Theme: word, word, word".
// Words keep letters only; spaces inside a word are taken out in the grid
// but kept in the word list.
export function parseLists(text, maxLen = 17) {
  const out = [];
  for (const line of String(text).split(/\r?\n/)) {
    if (!line.trim()) continue;
    const m = line.match(/^\s*([^:]{1,60}):(.*)$/);
    const title = m ? m[1].trim() : `Puzzle ${out.length + 1}`;
    const seen = new Set();
    const words = [];
    for (const raw of (m ? m[2] : line).split(/[,;]/)) {
      const label = raw.trim().replace(/\s+/g, ' ').slice(0, 40);
      const key = letters(label);
      if (key.length < 3 || key.length > maxLen || seen.has(key)) continue;
      seen.add(key);
      words.push(label);
    }
    if (words.length) out.push({ title, words });
  }
  return out;
}

export const letters = (w) => String(w).toUpperCase().normalize('NFD').replace(/[^A-Z]/g, '');

// Makes one puzzle. Longer words are placed first. Words may cross where
// their letters match. Words that won't fit are listed in `skipped`.
export function make(words, level = 'medium', rand = Math.random, size = (LEVELS[level] || LEVELS.medium).size) {
  const dirs = (LEVELS[level] || LEVELS.medium).dirs;
  const grid = Array.from({ length: size }, () => new Array(size).fill(''));
  const placed = [], skipped = [];
  const list = words.map((label) => ({ label, key: letters(label) })).sort((a, b) => b.key.length - a.key.length);
  for (const w of list) {
    if (w.key.length > size) { skipped.push(w.label); continue; }
    let done = false;
    for (let t = 0; t < 300 && !done; t++) {
      const [dr, dc] = dirs[Math.floor(rand() * dirs.length)];
      const r = Math.floor(rand() * size), c = Math.floor(rand() * size);
      const er = r + dr * (w.key.length - 1), ec = c + dc * (w.key.length - 1);
      if (er < 0 || er >= size || ec < 0 || ec >= size) continue;
      let ok = true;
      for (let k = 0; k < w.key.length && ok; k++) {
        const cell = grid[r + dr * k][c + dc * k];
        if (cell && cell !== w.key[k]) ok = false;
      }
      if (!ok) continue;
      for (let k = 0; k < w.key.length; k++) grid[r + dr * k][c + dc * k] = w.key[k];
      placed.push({ word: w.label, key: w.key, r, c, dr, dc });
      done = true;
    }
    if (!done) skipped.push(w.label);
  }
  for (const row of grid) for (let c = 0; c < size; c++) if (!row[c]) row[c] = ALPHABET[Math.floor(rand() * 26)];
  placed.sort((a, b) => a.word.localeCompare(b.word));
  return { grid, placed, skipped, size, level };
}

// Finds every place a word appears in a grid, in any direction. Used by the
// tests to check that each word is there.
export function find(grid, key) {
  const n = grid.length, hits = [];
  const all = LEVELS.hard.dirs;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) for (const [dr, dc] of all) {
    let k = 0;
    while (k < key.length) {
      const rr = r + dr * k, cc = c + dc * k;
      if (rr < 0 || rr >= n || cc < 0 || cc >= n || grid[rr][cc] !== key[k]) break;
      k++;
    }
    if (k === key.length) hits.push({ r, c, dr, dc });
  }
  return hits;
}

export { shuffle };
