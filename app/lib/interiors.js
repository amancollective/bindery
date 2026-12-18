// Page designs. Each one draws onto a page (a PDF page or the SVG preview)
// inside a box: { x, y, w, h } in points, with y at the bottom of the box.
// Lines are mid grey so they print clearly without fighting the writing.

import { textWidth } from './pdf.js';

export const IN = 72;
export const GREY = '#8C8C8C';
export const LIGHT = '#BDBDBD';
export const INK = '#1A1A1A';

// Line spacing for lined pages, in inches.
export const RULINGS = {
  narrow: { name: 'Narrow (1/4 in)', gap: 0.25 },
  college: { name: 'College (9/32 in)', gap: 0.28125 },
  wide: { name: 'Wide (11/32 in)', gap: 0.34375 },
};

// Splits text into lines no wider than `width` points.
export function wrap(text, font, size, width) {
  const out = [];
  for (const para of String(text).split(/\n/)) {
    let line = '';
    for (const word of para.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (textWidth(next, font, size) <= width || !line) line = next;
      else { out.push(line); line = word; }
    }
    out.push(line);
  }
  return out;
}

// The largest size up to `max` at which text fits on `lines` lines.
export function fit(text, font, max, width, lines = 3, min = 8) {
  for (let size = max; size > min; size -= 1) if (wrap(text, font, size, width).length <= lines) return size;
  return min;
}

function lines(s, b, gap, from = b.y + b.h) {
  for (let y = from - gap; y >= b.y - 0.01; y -= gap) s.line(b.x, y, b.x + b.w, y, { color: GREY, width: 0.5 });
}

export const DESIGNS = {
  lined: {
    name: 'Lined',
    draw(s, b, o) { lines(s, b, (RULINGS[o.ruling] || RULINGS.college).gap * IN, b.y + b.h + 0.01); },
  },
  dotted: {
    name: 'Dot grid',
    draw(s, b) {
      const gap = 0.2 * IN;
      const nx = Math.floor(b.w / gap), ny = Math.floor(b.h / gap);
      const x0 = b.x + (b.w - nx * gap) / 2, y0 = b.y + (b.h - ny * gap) / 2;
      for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) s.circle(x0 + i * gap, y0 + j * gap, 0.55, { fill: GREY });
    },
  },
  grid: {
    name: 'Graph paper',
    draw(s, b) {
      const gap = 0.25 * IN;
      const nx = Math.floor(b.w / gap), ny = Math.floor(b.h / gap);
      const x0 = b.x + (b.w - nx * gap) / 2, y0 = b.y + (b.h - ny * gap) / 2;
      for (let i = 0; i <= nx; i++) s.line(x0 + i * gap, y0, x0 + i * gap, y0 + ny * gap, { color: LIGHT, width: 0.4 });
      for (let j = 0; j <= ny; j++) s.line(x0, y0 + j * gap, x0 + nx * gap, y0 + j * gap, { color: LIGHT, width: 0.4 });
    },
  },
  blank: { name: 'Blank', draw() {} },
  journal: {
    name: 'Journal',
    draw(s, b, o) {
      const top = b.y + b.h;
      s.text('Date', b.x, top - 12, { font: 'helvetica', size: 9, color: GREY });
      s.line(b.x + 26, top - 13, b.x + b.w * 0.55, top - 13, { color: GREY, width: 0.5 });
      lines(s, b, (RULINGS[o.ruling] || RULINGS.college).gap * IN, top - 24);
    },
  },
  planner: {
    name: 'Daily planner',
    draw(s, b) {
      const top = b.y + b.h;
      const label = (t, x, y) => s.text(t.toUpperCase(), x, y, { font: 'helvetica-bold', size: 7.5, color: INK });
      s.text('Date', b.x, top - 12, { size: 9, color: GREY });
      s.line(b.x + 26, top - 13, b.x + b.w * 0.6, top - 13, { color: GREY });
      const colW = (b.w - 14) / 2;
      const left = b.x, right = b.x + colW + 14;
      // Schedule, 6 in the morning to 9 at night.
      let y = top - 36;
      label('Schedule', left, y);
      const hours = 16, row = Math.min(22, (y - 8 - b.y) / hours);
      for (let h = 0; h < hours; h++) {
        const yy = y - 8 - (h + 1) * row;
        const hour = 6 + h;
        s.text(`${((hour + 11) % 12) + 1}${hour < 12 ? 'am' : 'pm'}`, left, yy + 3, { size: 7, color: GREY });
        s.line(left + 24, yy, left + colW, yy, { color: LIGHT });
      }
      // Top three, to do and notes.
      label('Top three', right, y);
      for (let i = 0; i < 3; i++) {
        const yy = y - 22 - i * 20;
        s.rect(right, yy, 8, 8, { color: GREY, width: 0.6 });
        s.line(right + 14, yy, right + colW, yy, { color: LIGHT });
      }
      y -= 96;
      label('To do', right, y);
      const todo = Math.max(3, Math.floor((y - b.y) / 2 / 18) - 1);
      for (let i = 0; i < todo; i++) {
        const yy = y - 20 - i * 18;
        s.rect(right, yy, 7, 7, { color: GREY, width: 0.6 });
        s.line(right + 13, yy, right + colW, yy, { color: LIGHT });
      }
      y = y - 20 - todo * 18 - 10;
      label('Notes', right, y);
      for (let yy = y - 18; yy >= b.y; yy -= 18) s.line(right, yy, right + colW, yy, { color: LIGHT });
    },
  },
  habit: {
    name: 'Habit tracker',
    draw(s, b) {
      const top = b.y + b.h;
      s.text('Month', b.x, top - 12, { size: 9, color: GREY });
      s.line(b.x + 32, top - 13, b.x + b.w * 0.5, top - 13, { color: GREY });
      const nameW = Math.min(b.w * 0.3, 1.4 * IN);
      const cell = Math.min((b.w - nameW) / 31, 18);
      const gridTop = top - 34;
      const rows = Math.min(20, Math.floor((gridTop - 14 - b.y) / Math.max(cell, 14)));
      const rowH = Math.min(Math.max(cell, 14), (gridTop - 14 - b.y) / rows);
      s.text('HABIT', b.x, gridTop - 9, { font: 'helvetica-bold', size: 7, color: INK });
      for (let d = 0; d < 31; d++) s.text(String(d + 1), b.x + nameW + d * cell + cell / 2, gridTop - 9, { size: Math.min(6.5, cell * 0.5), align: 'center', color: GREY });
      const y0 = gridTop - 14;
      for (let r = 0; r <= rows; r++) s.line(b.x, y0 - r * rowH, b.x + nameW + 31 * cell, y0 - r * rowH, { color: r === 0 ? GREY : LIGHT });
      for (let d = 0; d <= 31; d++) s.line(b.x + nameW + d * cell, y0, b.x + nameW + d * cell, y0 - rows * rowH, { color: LIGHT, width: 0.4 });
    },
  },
};

// A title page, with the title in the upper half of the page.
export function titlePage(s, b, { title = '', subtitle = '', author = '' }) {
  const cx = b.x + b.w / 2;
  let y = b.y + b.h * 0.68;
  const size = fit(title, 'times-bold', 30, b.w * 0.9, 3, 14);
  for (const l of wrap(title, 'times-bold', size, b.w * 0.9)) { s.text(l, cx, y, { font: 'times-bold', size, align: 'center', color: INK }); y -= size * 1.2; }
  if (subtitle) {
    y -= 6;
    for (const l of wrap(subtitle, 'times-italic', 13, b.w * 0.8)) { s.text(l, cx, y, { font: 'times-italic', size: 13, align: 'center', color: INK }); y -= 16; }
  }
  if (author) s.text(author, cx, b.y + b.h * 0.2, { font: 'times', size: 13, align: 'center', color: INK });
}

export function belongsTo(s, b) {
  const cx = b.x + b.w / 2, y = b.y + b.h * 0.6;
  s.text('This book belongs to', cx, y, { font: 'times-italic', size: 15, align: 'center', color: INK });
  s.line(b.x + b.w * 0.15, y - 40, b.x + b.w * 0.85, y - 40, { color: GREY, width: 0.75 });
}

// A heading at the top of a page; returns the space it took.
export function heading(s, b, text, right = '') {
  const top = b.y + b.h;
  s.text(text, b.x, top - 14, { font: 'times-bold', size: 15, color: INK });
  if (right) s.text(right, b.x + b.w, top - 14, { font: 'helvetica', size: 9, align: 'right', color: GREY });
  return 28;
}

// A sudoku grid with its top left corner at (x, top), `size` points wide.
export function sudokuGrid(s, x, top, size, puzzle, solution = null) {
  const c = size / 9;
  const digit = c * 0.58;
  for (let i = 0; i < 81; i++) {
    const v = solution ? solution[i] : puzzle[i];
    if (!v) continue;
    const given = puzzle[i] !== 0;
    s.text(String(v), x + (i % 9) * c + c / 2, top - Math.floor(i / 9) * c - c / 2 - digit * 0.36, {
      font: given ? 'helvetica-bold' : 'helvetica', size: digit, align: 'center', color: given ? INK : '#6E6E6E',
    });
  }
  for (let k = 0; k <= 9; k++) {
    const w = k % 3 === 0 ? Math.max(1, size / 150) : 0.4;
    const col = k % 3 === 0 ? INK : GREY;
    s.line(x + k * c, top, x + k * c, top - size, { color: col, width: w });
    s.line(x, top - k * c, x + size, top - k * c, { color: col, width: w });
  }
}

// A word search grid with its top left corner at (x, top).
export function wordGrid(s, x, top, size, p, solution = false) {
  const c = size / p.size;
  if (solution) {
    for (const w of p.placed) {
      const x1 = x + w.c * c + c / 2, y1 = top - w.r * c - c / 2;
      const n = w.key.length - 1;
      s.line(x1, y1, x1 + w.dc * n * c, y1 - w.dr * n * c, { color: '#D6D6D6', width: c * 0.72, cap: 'round' });
    }
  }
  const f = c * 0.56;
  for (let r = 0; r < p.size; r++) for (let k = 0; k < p.size; k++) {
    s.text(p.grid[r][k], x + k * c + c / 2, top - r * c - c / 2 - f * 0.36, { font: 'helvetica', size: f, align: 'center', color: INK });
  }
  s.rect(x - 4, top - size - 4, size + 8, size + 8, { color: GREY, width: 0.75 });
}

// The words to find, in columns under a word search.
export function wordList(s, x, top, width, words, size = 9) {
  const cols = width > 4 * IN ? 3 : 2;
  const colW = width / cols;
  const per = Math.ceil(words.length / cols);
  words.forEach((w, i) => {
    const col = Math.floor(i / per), row = i % per;
    s.text(w.toUpperCase(), x + col * colW, top - row * (size + 4), { font: 'helvetica', size, color: INK });
  });
  return per * (size + 4);
}
