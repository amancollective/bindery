// Amazon KDP's paperback rules: trim sizes, paper, page counts, margins,
// bleed and cover size. All sizes are in inches, as KDP gives them.
//
// Sources (checked December 2026):
//   Set trim size, bleed and margins: https://kdp.amazon.com/help/topic/GVBQ3CMEQW3W2VL6
//   Cover size and spine width:       https://kdp.amazon.com/help/topic/G201953020
// If KDP changes a number, change it here and in test/kdp.test.js together.

export const TRIMS = [
  { id: '5x8', w: 5, h: 8 },
  { id: '5.06x7.81', w: 5.06, h: 7.81 },
  { id: '5.25x8', w: 5.25, h: 8 },
  { id: '5.5x8.5', w: 5.5, h: 8.5 },
  { id: '6x9', w: 6, h: 9 },
  { id: '6.14x9.21', w: 6.14, h: 9.21 },
  { id: '6.69x9.61', w: 6.69, h: 9.61 },
  { id: '7x10', w: 7, h: 10 },
  { id: '7.44x9.69', w: 7.44, h: 9.69 },
  { id: '7.5x9.25', w: 7.5, h: 9.25 },
  { id: '8x10', w: 8, h: 10 },
  { id: '8.25x6', w: 8.25, h: 6 },
  { id: '8.25x8.25', w: 8.25, h: 8.25 },
  { id: '8.5x8.5', w: 8.5, h: 8.5 },
  { id: '8.5x11', w: 8.5, h: 11 },
  { id: '8.27x11.69', w: 8.27, h: 11.69, name: 'A4' },
];

// Spine width per page, and the page counts KDP accepts for each paper.
export const PAPERS = {
  white: { name: 'Black ink, white paper', perPage: 0.002252, min: 24, max: 828 },
  cream: { name: 'Black ink, cream paper', perPage: 0.0025, min: 24, max: 776 },
  'premium-colour': { name: 'Premium colour, white paper', perPage: 0.002347, min: 24, max: 828 },
  'standard-colour': { name: 'Standard colour, white paper', perPage: 0.002252, min: 72, max: 600 },
};

// The two largest square and letter sizes take fewer pages.
const LARGE = new Set(['8.5x8.5', '8.5x11']);
const LARGE_MAX = 590;

export const BLEED = 0.125;
export const SPINE_TEXT_MIN_PAGES = 80; // KDP: spine text only on books over 79 pages
export const SPINE_TEXT_MARGIN = 0.0625; // keep spine text this far from each fold
export const COVER_SAFE = 0.125; // keep cover text this far inside the trim

export const trimById = (id) => TRIMS.find((t) => t.id === id) || null;
export const trimName = (t) => t.name ? `${t.name} (${t.w} × ${t.h} in)` : `${t.w} × ${t.h} in`;
export const round = (n, d = 3) => Math.round(n * 10 ** d) / 10 ** d;

// The inside (gutter) margin KDP asks for, which grows with the page count
// because thicker books curve more at the spine.
export function gutter(pages) {
  if (pages <= 150) return 0.375;
  if (pages <= 300) return 0.5;
  if (pages <= 500) return 0.625;
  if (pages <= 700) return 0.75;
  return 0.875;
}

// The smallest outside, top and bottom margin.
export const outsideMin = (bleed) => (bleed ? 0.375 : 0.25);

// The page size of the PDF: the trim size, plus bleed when printing to the edge.
export function pageSize(trim, bleed) {
  return bleed ? { w: round(trim.w + BLEED), h: round(trim.h + 2 * BLEED) } : { w: trim.w, h: trim.h };
}

// Margins for a page, at least KDP's minimums, with a little breathing room
// added (`extra`, in inches) so lines never sit right at the limit.
export function margins(pages, bleed, extra = 0.125) {
  const o = outsideMin(bleed) + extra;
  return { inside: gutter(pages) + extra, outside: o, top: o, bottom: o };
}

export const maxPages = (trim, paper) => (LARGE.has(trim.id) && paper === 'white' ? LARGE_MAX : PAPERS[paper].max);

export const spineWidth = (pages, paper) => pages * PAPERS[paper].perPage;

// The full wrap-around cover: bleed, back, spine, front, bleed.
export function coverSize(trim, pages, paper) {
  const spine = spineWidth(pages, paper);
  return {
    w: round(BLEED + trim.w + spine + trim.w + BLEED, 4),
    h: round(BLEED + trim.h + BLEED, 4),
    spine: round(spine, 4),
    back: { x: BLEED, w: trim.w },
    spineAt: { x: round(BLEED + trim.w, 4), w: round(spine, 4) },
    front: { x: round(BLEED + trim.w + spine, 4), w: trim.w },
    spineText: pages >= SPINE_TEXT_MIN_PAGES,
  };
}

// KDP counts pages in pairs, so an odd count gets a blank page at the end.
export const evenPages = (n) => n + (n % 2);

// Problems KDP would reject, in plain words. An empty list means it's fine.
export function check(trim, pages, paper) {
  const p = PAPERS[paper];
  const out = [];
  if (!trim) out.push('Choose a trim size.');
  if (!p) { out.push('Choose a paper.'); return out; }
  if (pages < p.min) out.push(`KDP needs at least ${p.min} pages for ${p.name.toLowerCase()}. This book has ${pages}.`);
  if (trim && pages > maxPages(trim, paper)) out.push(`KDP prints at most ${maxPages(trim, paper)} pages at ${trimName(trim)} on ${p.name.toLowerCase()}. This book has ${pages}.`);
  return out;
}
