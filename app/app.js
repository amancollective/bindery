// The Bindery screen: settings on the left, the book's numbers, preview and
// downloads on the right. Everything is made in this browser.

import { TRIMS, PAPERS, trimName, trimById, maxPages } from './lib/kdp.js';
import { TYPES, DEFAULTS, plan, interiorPDF, coverPDF, interiorSVG, coverSVG, summary } from './lib/book.js';
import { RULINGS } from './lib/interiors.js';
import { LEVELS as SUDOKU_LEVELS } from './lib/sudoku.js';
import { LEVELS as WS_LEVELS } from './lib/wordsearch.js';

// Like replaceChildren, but skips null and false, which replaceChildren would show as text.
const fillIn = (el, ...kids) => el.replaceChildren(...kids.flat(Infinity).filter((k) => k !== null && k !== undefined && k !== false));

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const KEY = 'bindery.settings';

const COVERS = [
  { bg: '#2C3E50', ink: '#F5EBD7', name: 'Navy' },
  { bg: '#2F4A3A', ink: '#EFE6CF', name: 'Forest' },
  { bg: '#6B2430', ink: '#F6E7D8', name: 'Burgundy' },
  { bg: '#2B2B2B', ink: '#E9C46A', name: 'Charcoal and gold' },
  { bg: '#9DB4A0', ink: '#1F2A22', name: 'Sage' },
  { bg: '#C26A45', ink: '#FFF4E6', name: 'Terracotta' },
  { bg: '#F3E9D2', ink: '#2C2010', name: 'Cream' },
  { bg: '#E8C7C8', ink: '#3B1F24', name: 'Blush' },
];

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || '{}');
    return { ...DEFAULTS, ...saved, cover: { ...DEFAULTS.cover, ...(saved.cover || {}) } };
  } catch { return { ...DEFAULTS }; }
}
let cfg = load();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch { /* storage full or blocked */ } };

const opt = (value, text) => { const o = document.createElement('option'); o.value = value; o.textContent = text; return o; };
const fill = (sel, entries) => { fillIn(sel, ...entries.map(([v, t]) => opt(v, t))); };

fill($('#type'), Object.entries(TYPES).map(([k, t]) => [k, t.name]));
fill($('#trim'), TRIMS.map((t) => [t.id, trimName(t)]));
fill($('#paper'), Object.entries(PAPERS).map(([k, p]) => [k, p.name]));
fill($('#ruling'), Object.entries(RULINGS).map(([k, r]) => [k, r.name]));

function levels() {
  const L = cfg.type === 'wordsearch' ? WS_LEVELS : SUDOKU_LEVELS;
  if (!L[cfg.level]) cfg.level = 'medium';
  fill($('#level'), Object.entries(L).map(([k, l]) => [k, l.name]));
  $('#level').value = cfg.level;
}

function swatches() {
  fillIn($('#swatches'), ...COVERS.map((c) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'swatch'; b.setAttribute('role', 'radio');
    b.setAttribute('aria-label', c.name); b.title = c.name; b.textContent = 'A';
    b.style.background = c.bg; b.style.color = c.ink;
    b.setAttribute('aria-checked', String(c.bg.toLowerCase() === cfg.cover.bg.toLowerCase() && c.ink.toLowerCase() === cfg.cover.ink.toLowerCase()));
    b.addEventListener('click', () => { cfg.cover = { ...cfg.cover, bg: c.bg, ink: c.ink }; toForm(); changed(); });
    return b;
  }));
}

function toForm() {
  for (const k of ['type', 'trim', 'paper', 'ruling', 'perPage', 'title', 'subtitle', 'author', 'lists']) $(`#${k}`).value = cfg[k];
  for (const k of ['bleed', 'titlePage', 'belongsTo', 'pageNumbers']) $(`#${k}`).checked = !!cfg[k];
  $('#pages').value = cfg.pages; $('#count').value = cfg.count;
  $('#bg').value = cfg.cover.bg; $('#ink').value = cfg.cover.ink; $('#blurb').value = cfg.cover.blurb;
  levels(); swatches(); sections();
}

function sections() {
  const group = TYPES[cfg.type].group;
  for (const el of $$('[data-for]')) {
    const f = el.dataset.for;
    el.hidden = !(f === group || f === cfg.type || (f === 'ruled' && ['lined', 'journal'].includes(cfg.type)));
  }
  $('#pages').max = maxPages(trimById(cfg.trim), cfg.paper);
}

function fromForm(e) {
  const t = e.target;
  if (!t.name) return;
  if (['bg', 'ink', 'blurb'].includes(t.name)) cfg.cover = { ...cfg.cover, [t.name]: t.value };
  else if (t.type === 'checkbox') cfg[t.name] = t.checked;
  else if (t.type === 'number') {
    if (t.value === '') return;
    cfg[t.name] = Math.max(1, Math.round(Number(t.value)) || 1);
  } else cfg[t.name] = t.value;
  if (t.name === 'type') {
    levels();
    // Swap the title only while it is still one we filled in.
    const ours = [DEFAULTS.title, 'Sudoku Puzzles', 'Word Search Puzzles'];
    if (ours.includes(cfg.title)) cfg.title = { sudoku: 'Sudoku Puzzles', wordsearch: 'Word Search Puzzles' }[cfg.type] || DEFAULTS.title;
    $('#title').value = cfg.title;
  }
  if (t.name === 'bg' || t.name === 'ink') swatches();
  sections();
  changed();
}
$('#form').addEventListener('input', fromForm);
$('#form').addEventListener('change', fromForm);
$('#form').addEventListener('submit', (e) => e.preventDefault());
$('#reshuffle').addEventListener('click', () => { cfg.seed = Math.random().toString(36).slice(2, 10); changed(); });

let timer = null;
function changed() { save(); clearTimeout(timer); timer = setTimeout(render, 250); }

const svgNode = (markup) => document.importNode(new DOMParser().parseFromString(markup, 'image/svg+xml').documentElement, true);

let book = null;
function render() {
  book = plan(cfg);
  const s = summary(book);
  const fact = (label, value) => { const d = document.createElement('div'); d.className = 'fact'; const sp = document.createElement('span'); sp.textContent = label; const b = document.createElement('b'); b.textContent = value; d.append(sp, b); return d; };
  fillIn($('#facts'), 
    fact('Trim size', s.trim), fact('Pages', String(s.pages)), fact('Spine width', `${s.spine.toFixed(3)} in`),
    fact('Full cover', s.cover), fact('Spine text', s.spineText ? 'Yes' : 'Too thin'),
  );
  const notes = [...book.problems.map((t) => [t, 'bad']), ...book.notes.slice(0, 6).map((t) => [t, ''])];
  if (book.notes.length > 6) notes.push([`And ${book.notes.length - 6} more notes like these.`, '']);
  if (!s.spineText) notes.push([`KDP only allows text on the spine from 80 pages. This book has ${s.pages}, so the spine is left plain.`, '']);
  fillIn($('#notes'), ...notes.map(([t, c]) => { const p = document.createElement('p'); p.textContent = t; if (c) p.className = c; return p; }));
  for (const id of ['#dl-interior', '#dl-cover']) $(id).disabled = book.problems.length > 0;

  const n = book.total;
  let picks = [0, 1, 2, 3, 4, 5];
  const firstSolution = book.pages.findIndex((p) => p.kind === 'Solutions');
  if (firstSolution > 0) picks = [0, 1, 2, 3, firstSolution, n - 1];
  else picks.push(n - 1);
  const shown = interiorSVG(book, [...new Set(picks)].filter((i) => i < n).sort((a, b) => a - b));
  fillIn($('#preview-pages'), ...shown.map((p) => {
    const f = document.createElement('figure'); f.className = 'sheet';
    const cap = document.createElement('figcaption'); cap.textContent = `Page ${p.index + 1} · ${p.kind}`;
    f.append(svgNode(p.svg), cap);
    return f;
  }));
  if (!$('#preview-cover').hidden) showCover();
}

function showCover() { fillIn($('#cover-svg'), svgNode(coverSVG(book))); }

for (const b of $$('[data-tab]')) {
  b.addEventListener('click', () => {
    for (const x of $$('[data-tab]')) x.setAttribute('aria-pressed', String(x === b));
    $('#preview-pages').hidden = b.dataset.tab !== 'pages';
    $('#preview-cover').hidden = b.dataset.tab !== 'cover';
    if (b.dataset.tab === 'cover') showCover();
  });
}

const slug = () => (cfg.title || 'book').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'book';
function download(bytes, name) {
  const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
async function make(fn, name) {
  $('#busy').hidden = false;
  await new Promise((r) => setTimeout(r, 30)); // let the message show
  try { download(fn(cfg).bytes, name); } finally { $('#busy').hidden = true; }
}
$('#dl-interior').addEventListener('click', () => make(interiorPDF, `${slug()}-interior.pdf`));
$('#dl-cover').addEventListener('click', () => make(coverPDF, `${slug()}-cover.pdf`));

toForm();
render();
