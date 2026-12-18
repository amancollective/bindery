// Puts a book together: the plan of pages, the interior PDF, the cover PDF,
// and SVG previews of both.

import { PDF, textWidth } from './pdf.js';
import { SVGPage } from './svg.js';
import { trimById, PAPERS, pageSize, margins, coverSize, evenPages, check, round, BLEED, SPINE_TEXT_MARGIN, COVER_SAFE, maxPages } from './kdp.js';
import { IN, DESIGNS, titlePage, belongsTo, heading, sudokuGrid, wordGrid, wordList, wrap, fit, GREY } from './interiors.js';
import * as sudoku from './sudoku.js';
import * as ws from './wordsearch.js';

export const TYPES = {
  lined: { name: 'Lined notebook', group: 'notebook' },
  dotted: { name: 'Dot grid notebook', group: 'notebook' },
  grid: { name: 'Graph paper notebook', group: 'notebook' },
  blank: { name: 'Sketchbook (blank pages)', group: 'notebook' },
  journal: { name: 'Journal', group: 'notebook' },
  planner: { name: 'Daily planner', group: 'notebook' },
  habit: { name: 'Habit tracker', group: 'notebook' },
  sudoku: { name: 'Sudoku book', group: 'puzzle' },
  wordsearch: { name: 'Word search book', group: 'puzzle' },
};

export const DEFAULTS = {
  type: 'lined', trim: '6x9', paper: 'white', bleed: false,
  pages: 120, ruling: 'college', pageNumbers: false,
  title: 'My Notebook', subtitle: '', author: '', titlePage: true, belongsTo: true,
  count: 60, level: 'medium', perPage: 1, lists: ws.THEMES, seed: 'bindery',
  cover: { bg: '#2C3E50', ink: '#F5EBD7', blurb: '' },
};

// Where the page's content may go, in points. Page 1 is a right-hand page,
// so odd pages have the spine on their left.
export function geometry(cfg, index) {
  const trim = trimById(cfg.trim);
  const size = pageSize(trim, cfg.bleed);
  const m = margins(cfg.totalPages || cfg.pages, cfg.bleed);
  const right = index % 2 === 0;
  const offX = cfg.bleed && !right ? BLEED : 0;
  const offY = cfg.bleed ? BLEED : 0;
  const left = offX + (right ? m.inside : m.outside);
  const rightEdge = offX + trim.w - (right ? m.outside : m.inside);
  return {
    width: size.w * IN, height: size.h * IN, right,
    box: { x: left * IN, y: (offY + m.bottom) * IN, w: (rightEdge - left) * IN, h: (trim.h - m.top - m.bottom) * IN },
    trimBox: [offX * IN, offY * IN, trim.w * IN, trim.h * IN],
    bottom: offY * IN, margin: m.bottom * IN,
  };
}

// How many puzzles fit on a solutions page, as [columns, rows].
function solutionGrid(cfg) {
  const t = trimById(cfg.trim);
  if (cfg.type === 'sudoku') return t.w >= 7 ? [2, 3] : [2, 2];
  return t.w >= 7 ? [2, 2] : [1, 2];
}

// Puzzles already made, so changing the title or trim doesn't remake them.
// Sudoku puzzles depend only on the seed and level, and are made in order,
// so asking for more keeps the first ones the same.
const cache = new Map();

// Every page of the book, in order. Each page is { kind, draw(s, box) }.
export function plan(input) {
  const cfg = { ...DEFAULTS, ...input };
  const trim = trimById(cfg.trim);
  const notes = [];
  const pages = [];
  if (cfg.titlePage && cfg.title) pages.push({ kind: 'Title page', draw: (s, b) => titlePage(s, b, cfg) });
  if (cfg.belongsTo) pages.push({ kind: 'Belongs to', draw: (s, b) => belongsTo(s, b) });
  const front = pages.length;
  const rand = sudoku.rng(`${cfg.seed}|${cfg.type}|${cfg.level}`);
  let puzzles = [];

  if (TYPES[cfg.type]?.group === 'notebook') {
    const want = Math.max(1, Math.round(cfg.pages)) - front;
    const d = DESIGNS[cfg.type];
    for (let i = 0; i < want; i++) pages.push({ kind: d.name, draw: (s, b) => d.draw(s, b, cfg) });
  } else if (cfg.type === 'sudoku') {
    const count = Math.max(1, Math.min(600, Math.round(cfg.count)));
    const key = `s|${cfg.seed}|${cfg.level}`;
    const c = cache.get(key) || { made: [], rand };
    while (c.made.length < count) c.made.push(sudoku.generate(cfg.level, c.rand));
    cache.set(key, c);
    puzzles = c.made.slice(0, count);
    const per = [1, 2, 4].includes(+cfg.perPage) ? +cfg.perPage : 1;
    for (let i = 0; i < count; i += per) {
      const group = puzzles.slice(i, i + per).map((p, k) => ({ p, n: i + k + 1 }));
      pages.push({ kind: 'Sudoku', draw: (s, b) => sudokuPage(s, b, group, per) });
    }
  } else if (cfg.type === 'wordsearch') {
    const lists = ws.parseLists(cfg.lists, ws.LEVELS[cfg.level]?.size || 15);
    if (!lists.length) notes.push('Add at least one word list to make a word search book.');
    const count = Math.max(0, Math.min(400, Math.round(cfg.count)));
    for (let i = 0; i < count && lists.length; i++) {
      const l = lists[i % lists.length];
      const p = ws.make(ws.shuffle(l.words, rand).slice(0, 18), cfg.level, rand);
      p.title = lists.length < count && i >= lists.length ? `${l.title} ${Math.floor(i / lists.length) + 1}` : l.title;
      if (p.skipped.length) notes.push(`${p.title}: left out ${p.skipped.join(', ')}, which didn't fit.`);
      puzzles.push(p);
      const n = i + 1;
      pages.push({ kind: 'Word search', draw: (s, b) => wordPage(s, b, p, n) });
    }
  }

  if (puzzles.length) {
    const [cols, rows] = solutionGrid(cfg);
    const per = cols * rows;
    for (let i = 0; i < puzzles.length; i += per) {
      const group = puzzles.slice(i, i + per).map((p, k) => ({ p, n: i + k + 1 }));
      const first = i === 0;
      pages.push({ kind: 'Solutions', draw: (s, b) => solutionPage(s, b, cfg.type, group, cols, rows, first) });
    }
  }

  // Fill up to KDP's minimum with note pages, and to an even number.
  const min = PAPERS[cfg.paper]?.min || 24;
  let added = 0;
  while (pages.length < min || pages.length % 2) {
    pages.push({ kind: 'Notes', draw: (s, b) => { const h = heading(s, b, 'Notes'); DESIGNS.lined.draw(s, { ...b, h: b.h - h }, cfg); } });
    added++;
  }
  if (added > 1) notes.push(`Added ${added} note pages to reach ${pages.length} pages: KDP prints at least ${min}, in pairs.`);
  else if (added === 1) notes.push('Added one note page at the end: KDP prints pages in pairs.');

  const total = pages.length;
  const problems = trim ? check(trim, total, cfg.paper) : ['Choose a trim size.'];
  return { cfg: { ...cfg, totalPages: total }, pages, puzzles, notes, problems, total };
}

function sudokuPage(s, b, group, per) {
  const cols = per >= 4 ? 2 : 1, rows = per >= 2 ? 2 : 1;
  const gap = 18, label = 16;
  const cellW = (b.w - (cols - 1) * gap) / cols;
  const cellH = (b.h - (rows - 1) * gap) / rows;
  const size = Math.min(cellW, cellH - label);
  group.forEach(({ p, n }, i) => {
    const col = i % cols, row = Math.floor(i / cols);
    const x = b.x + col * (cellW + gap) + (cellW - size) / 2;
    const top = b.y + b.h - row * (cellH + gap) - (cellH - size - label) / 2;
    s.text(`Puzzle ${n}`, x, top - 10, { font: 'times-bold', size: per === 1 ? 15 : 12 });
    s.text(sudoku.LEVELS[p.level].name, x + size, top - 10, { size: 8.5, align: 'right', color: GREY });
    sudokuGrid(s, x, top - label, size, p.puzzle);
  });
}

function wordPage(s, b, p, n) {
  const h = heading(s, b, p.title, `Puzzle ${n}`);
  const listH = Math.ceil(p.placed.length / (b.w > 4 * IN ? 3 : 2)) * 13 + 14;
  const size = Math.min(b.w - 8, b.h - h - listH - 12);
  const x = b.x + (b.w - size) / 2, top = b.y + b.h - h - 6;
  wordGrid(s, x, top, size, p);
  wordList(s, b.x, top - size - 22, b.w, p.placed.map((w) => w.word));
}

function solutionPage(s, b, type, group, cols, rows, first) {
  const h = heading(s, b, first ? 'Solutions' : 'Solutions, continued');
  const gap = 16, label = 13;
  const cellW = (b.w - (cols - 1) * gap) / cols;
  const cellH = (b.h - h - (rows - 1) * gap) / rows;
  const size = Math.min(cellW, cellH - label) - 8;
  group.forEach(({ p, n }, i) => {
    const col = i % cols, row = Math.floor(i / cols);
    const x = b.x + col * (cellW + gap) + (cellW - size) / 2;
    const top = b.y + b.h - h - row * (cellH + gap);
    s.text(type === 'sudoku' ? `Puzzle ${n}` : `${n}. ${p.title}`, x, top - 9, { font: 'helvetica-bold', size: 8.5 });
    if (type === 'sudoku') sudokuGrid(s, x, top - label, size, p.puzzle, p.solution);
    else wordGrid(s, x + 4, top - label - 4, size - 8, p, true);
  });
}

function pageNumber(s, g, n) {
  const y = g.bottom + g.margin / 2 - 3;
  const x = g.right ? g.box.x + g.box.w : g.box.x;
  s.text(String(n), x, y, { size: 8, align: g.right ? 'right' : 'left', color: GREY });
}

// The interior as PDF bytes.
export function interiorPDF(input) {
  const book = plan(input);
  const pdf = new PDF({ title: book.cfg.title || 'Book interior', producer: 'Bindery' });
  book.pages.forEach((p, i) => {
    const g = geometry(book.cfg, i);
    const page = pdf.addPage(g.width, g.height, book.cfg.bleed ? { trim: g.trimBox } : {});
    p.draw(page, g.box);
    if (book.cfg.pageNumbers && p.kind !== 'Title page' && p.kind !== 'Belongs to') pageNumber(page, g, i + 1);
  });
  return { bytes: pdf.toBytes(), book };
}

// SVG previews of some interior pages, by index.
export function interiorSVG(book, indices) {
  return indices.filter((i) => i >= 0 && i < book.pages.length).map((i) => {
    const g = geometry(book.cfg, i);
    const s = new SVGPage(g.width, g.height);
    book.pages[i].draw(s, g.box);
    if (book.cfg.pageNumbers && !['Title page', 'Belongs to'].includes(book.pages[i].kind)) pageNumber(s, g, i + 1);
    if (book.cfg.bleed) { const [x, y, w, h] = g.trimBox; s.rect(x, y, w, h, { color: '#E08A8A', width: 0.6, dash: [3, 3] }); }
    return { index: i, kind: book.pages[i].kind, svg: s.toString() };
  });
}

// The wrap-around cover. With `guides`, it also shows the trim, folds, safe
// area and barcode space; the PDF for KDP is made without them.
function drawCover(s, cfg, total, guides) {
  const trim = trimById(cfg.trim);
  const c = coverSize(trim, total, cfg.paper);
  const H = c.h * IN;
  const cv = { bg: '#2C3E50', ink: '#F5EBD7', blurb: '', ...cfg.cover };
  s.rect(0, 0, c.w * IN, H, { fill: cv.bg, stroke: false });
  const inset = (BLEED + COVER_SAFE + 0.25) * IN;
  // Front
  const fx = c.front.x * IN, fw = trim.w * IN;
  s.rect(fx + 0.375 * IN, BLEED * IN + 0.375 * IN, fw - 0.75 * IN, (trim.h - 0.75) * IN, { color: cv.ink, width: 1 });
  const tw = fw - 1.2 * IN;
  const tsize = fit(cfg.title || 'Untitled', 'times-bold', 40, tw, 3, 16);
  let y = H * 0.66;
  for (const l of wrap(cfg.title || 'Untitled', 'times-bold', tsize, tw)) { s.text(l, fx + fw / 2, y, { font: 'times-bold', size: tsize, align: 'center', color: cv.ink }); y -= tsize * 1.15; }
  if (cfg.subtitle) {
    y -= 8;
    for (const l of wrap(cfg.subtitle, 'times-italic', 14, tw)) { s.text(l, fx + fw / 2, y, { font: 'times-italic', size: 14, align: 'center', color: cv.ink }); y -= 17; }
  }
  if (cfg.author) s.text(cfg.author, fx + fw / 2, BLEED * IN + 0.85 * IN, { font: 'times', size: 14, align: 'center', color: cv.ink });
  // Spine
  if (c.spineText) {
    const sx = c.spineAt.x * IN, sw = c.spine * IN;
    const room = sw - 2 * SPINE_TEXT_MARGIN * IN;
    const size = Math.min(13, room / 0.75);
    if (size >= 5) {
      const text = [cfg.title, cfg.author].filter(Boolean).join('   ·   ');
      const fitSize = Math.min(size, (size * (trim.h - 1) * IN) / textWidth(text, 'times-bold', size));
      s.text(text, sx + sw / 2 - fitSize * 0.33, H / 2, { font: 'times-bold', size: fitSize, align: 'center', color: cv.ink, rotate: -90 });
    }
  }
  // Back
  if (cv.blurb) {
    const bx = c.back.x * IN + 0.6 * IN, bw = trim.w * IN - 1.2 * IN;
    let by = H - inset - 0.4 * IN;
    for (const l of wrap(cv.blurb, 'times', 11.5, bw).slice(0, 26)) { s.text(l, bx, by, { font: 'times', size: 11.5, color: cv.ink }); by -= 15; }
  }
  if (guides) {
    const red = { color: '#E05A5A', width: 0.8, dash: [4, 3] };
    s.rect(BLEED * IN, BLEED * IN, (c.w - 2 * BLEED) * IN, trim.h * IN, red);
    s.line(c.spineAt.x * IN, 0, c.spineAt.x * IN, H, red);
    s.line((c.spineAt.x + c.spine) * IN, 0, (c.spineAt.x + c.spine) * IN, H, red);
    const blue = { color: '#4A90D9', width: 0.6, dash: [2, 3] };
    for (const p of [c.back, c.front]) s.rect((p.x + COVER_SAFE) * IN, (BLEED + COVER_SAFE) * IN, (trim.w - 2 * COVER_SAFE) * IN, (trim.h - 2 * COVER_SAFE) * IN, blue);
    // KDP prints the barcode in a 2 × 1.2 in space at the bottom right of the back cover.
    const bx = (c.back.x + trim.w - 0.25 - 2) * IN, byy = (BLEED + 0.25) * IN;
    s.rect(bx, byy, 2 * IN, 1.2 * IN, { fill: '#FFFFFF', color: '#4A90D9', width: 0.6 });
    s.text('Barcode area', bx + IN, byy + 0.55 * IN, { size: 8, align: 'center', color: '#4A90D9' });
  }
  return c;
}

export function coverPDF(input) {
  const book = plan(input);
  const trim = trimById(book.cfg.trim);
  const c = coverSize(trim, book.total, book.cfg.paper);
  const pdf = new PDF({ title: `${book.cfg.title || 'Book'} cover`, producer: 'Bindery' });
  const page = pdf.addPage(c.w * IN, c.h * IN, { trim: [BLEED * IN, BLEED * IN, (c.w - 2 * BLEED) * IN, trim.h * IN] });
  drawCover(page, book.cfg, book.total, false);
  return { bytes: pdf.toBytes(), cover: c, book };
}

export function coverSVG(book) {
  const trim = trimById(book.cfg.trim);
  const c = coverSize(trim, book.total, book.cfg.paper);
  const s = new SVGPage(c.w * IN, c.h * IN);
  drawCover(s, book.cfg, book.total, true);
  return s.toString();
}

// A one-line summary like KDP's cover calculator gives.
export function summary(book) {
  const trim = trimById(book.cfg.trim);
  const c = coverSize(trim, book.total, book.cfg.paper);
  return {
    trim: `${trim.w} × ${trim.h} in`, pages: book.total, paper: PAPERS[book.cfg.paper].name,
    spine: round(c.spine, 3), cover: `${round(c.w, 3)} × ${round(c.h, 3)} in`,
    spineText: c.spineText, max: maxPages(trim, book.cfg.paper),
  };
}
