// KDP's numbers, checked against its help pages (December 2026):
// https://kdp.amazon.com/help/topic/GVBQ3CMEQW3W2VL6 (trim, bleed, margins)
// https://kdp.amazon.com/help/topic/G201953020 (cover and spine)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gutter, outsideMin, pageSize, spineWidth, coverSize, check, trimById, maxPages, evenPages, PAPERS } from '../app/lib/kdp.js';

test('inside margin grows with the page count', () => {
  assert.equal(gutter(24), 0.375);
  assert.equal(gutter(150), 0.375);
  assert.equal(gutter(151), 0.5);
  assert.equal(gutter(300), 0.5);
  assert.equal(gutter(301), 0.625);
  assert.equal(gutter(500), 0.625);
  assert.equal(gutter(501), 0.75);
  assert.equal(gutter(700), 0.75);
  assert.equal(gutter(701), 0.875);
  assert.equal(gutter(828), 0.875);
});

test('outside margin is 0.25 in, or 0.375 in with bleed', () => {
  assert.equal(outsideMin(false), 0.25);
  assert.equal(outsideMin(true), 0.375);
});

test('bleed adds 0.125 in to the width and 0.25 in to the height', () => {
  assert.deepEqual(pageSize(trimById('6x9'), true), { w: 6.125, h: 9.25 });
  assert.deepEqual(pageSize(trimById('6x9'), false), { w: 6, h: 9 });
  assert.deepEqual(pageSize(trimById('8.5x11'), true), { w: 8.625, h: 11.25 });
});

test('spine width per page for each paper', () => {
  assert.equal(PAPERS.white.perPage, 0.002252);
  assert.equal(PAPERS.cream.perPage, 0.0025);
  assert.equal(PAPERS['premium-colour'].perPage, 0.002347);
  assert.equal(PAPERS['standard-colour'].perPage, 0.002252);
  assert.ok(Math.abs(spineWidth(120, 'white') - 0.27024) < 1e-9);
  assert.ok(Math.abs(spineWidth(200, 'cream') - 0.5) < 1e-9);
});

test('cover is bleed + back + spine + front + bleed wide, and trim + 0.25 in tall', () => {
  const c = coverSize(trimById('6x9'), 120, 'white');
  assert.equal(c.w, 12.5202);
  assert.equal(c.h, 9.25);
  assert.equal(c.spineAt.x, 6.125);
  assert.equal(c.front.x, 6.3952);
  assert.equal(c.spineText, true);
});

test('spine text only from 80 pages', () => {
  assert.equal(coverSize(trimById('6x9'), 78, 'white').spineText, false);
  assert.equal(coverSize(trimById('6x9'), 80, 'white').spineText, true);
});

test('page count limits', () => {
  assert.deepEqual(check(trimById('6x9'), 24, 'white'), []);
  assert.match(check(trimById('6x9'), 22, 'white')[0], /at least 24/);
  assert.match(check(trimById('6x9'), 70, 'standard-colour')[0], /at least 72/);
  assert.match(check(trimById('6x9'), 800, 'cream')[0], /at most 776/);
  assert.equal(maxPages(trimById('8.5x11'), 'white'), 590);
  assert.equal(maxPages(trimById('6x9'), 'white'), 828);
  assert.equal(evenPages(25), 26);
  assert.equal(evenPages(24), 24);
});
