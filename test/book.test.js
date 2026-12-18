import { test } from 'node:test';
import assert from 'node:assert/strict';
import { plan, interiorPDF, coverPDF, interiorSVG, coverSVG, geometry, summary } from '../app/lib/book.js';
import { IN } from '../app/lib/interiors.js';

const text = (bytes) => Buffer.from(bytes).toString('latin1');
const pageCount = (bytes) => Number(text(bytes).match(/\/Type \/Pages \/Kids \[[^\]]*\] \/Count (\d+)/)[1]);
const boxes = (bytes, name) => [...text(bytes).matchAll(new RegExp(`/${name} \\[([\\d. ]+)\\]`, 'g'))].map((m) => m[1].split(' ').map(Number));

test('a notebook has the pages asked for, starting with the title page', () => {
  const book = plan({ type: 'lined', pages: 120 });
  assert.equal(book.total, 120);
  assert.equal(book.pages[0].kind, 'Title page');
  assert.equal(book.pages[1].kind, 'Belongs to');
  assert.equal(book.pages[2].kind, 'Lined');
});

test('short and odd books are filled out to what KDP prints', () => {
  assert.equal(plan({ type: 'dotted', pages: 10 }).total, 24);
  assert.equal(plan({ type: 'dotted', pages: 31 }).total, 32);
  assert.equal(plan({ type: 'dotted', pages: 30, paper: 'standard-colour' }).total, 72);
});

test('puzzle books put the solutions at the back', () => {
  const book = plan({ type: 'sudoku', count: 20, perPage: 2, seed: 't' });
  const kinds = book.pages.map((p) => p.kind);
  assert.equal(kinds.filter((k) => k === 'Sudoku').length, 10);
  assert.ok(kinds.lastIndexOf('Sudoku') < kinds.indexOf('Solutions'));
  assert.equal(book.puzzles.length, 20);
  assert.equal(book.total % 2, 0);
});

test('asking for more sudoku keeps the first ones the same', () => {
  const a = plan({ type: 'sudoku', count: 3, seed: 'keep' }).puzzles;
  const b = plan({ type: 'sudoku', count: 6, seed: 'keep' }).puzzles;
  assert.deepEqual(b.slice(0, 3), a);
  assert.notDeepEqual(b[3].puzzle, b[0].puzzle);
});

test('content stays inside KDP\'s margins on both sides of the spread', () => {
  const cfg = plan({ type: 'lined', pages: 400, trim: '6x9', bleed: true }).cfg;
  const right = geometry(cfg, 0), left = geometry(cfg, 1);
  // Right-hand page: spine on the left, trim from 0 to 6 in.
  assert.ok(right.box.x >= 0.625 * IN);
  assert.ok(right.box.x + right.box.w <= (6 - 0.375) * IN + 1e-6);
  // Left-hand page: bleed on the left, trim from 0.125 to 6.125 in.
  assert.ok(left.box.x >= (0.125 + 0.375) * IN - 1e-6);
  assert.ok(left.box.x + left.box.w <= (6.125 - 0.625) * IN + 1e-6);
  assert.ok(right.box.y >= (0.125 + 0.375) * IN - 1e-6);
});

test('the interior PDF has the right number and size of pages', () => {
  const { bytes } = interiorPDF({ type: 'journal', pages: 30, trim: '5.5x8.5' });
  const t = text(bytes);
  assert.ok(t.startsWith('%PDF-1.4'));
  assert.ok(t.trimEnd().endsWith('%%EOF'));
  assert.equal(pageCount(bytes), 30);
  assert.deepEqual(boxes(bytes, 'MediaBox')[0], [0, 0, 396, 612]);
});

test('with bleed, pages are bigger and carry a trim box', () => {
  const { bytes } = interiorPDF({ type: 'grid', pages: 24, trim: '6x9', bleed: true });
  assert.deepEqual(boxes(bytes, 'MediaBox')[0], [0, 0, 441, 666]);
  assert.deepEqual(boxes(bytes, 'TrimBox')[0], [0, 9, 432, 657]);
  assert.deepEqual(boxes(bytes, 'TrimBox')[1], [9, 9, 441, 657]);
});

test('the cover PDF is the full wrap with the trim marked', () => {
  const { bytes, cover } = coverPDF({ type: 'lined', pages: 120, trim: '6x9', title: 'Morning Pages', author: 'A. Writer' });
  assert.equal(pageCount(bytes), 1);
  const [, , w, h] = boxes(bytes, 'MediaBox')[0];
  assert.ok(Math.abs(w - cover.w * IN) < 0.01);
  assert.equal(h, 666);
  assert.match(text(bytes), /\(Morning Pages   \\267   A\. Writer\) Tj/);
});

test('previews are SVG and escape the title', () => {
  const book = plan({ type: 'wordsearch', count: 3, title: '<script>x</script>' });
  const pages = interiorSVG(book, [0, 2, 99]);
  assert.equal(pages.length, 2);
  assert.match(pages[0].svg, /^<svg /);
  assert.doesNotMatch(pages[0].svg, /<script>/);
  assert.match(coverSVG(book), /Barcode area/);
  assert.equal(summary(book).pages, book.total);
});
