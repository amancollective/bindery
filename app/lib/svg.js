// Draws the same pages as pdf.js, as SVG, for the preview on screen.
// It has the same drawing calls (line, rect, circle, text) and units (points,
// origin at the bottom left), so every page design is drawn by one function.

import { textWidth } from './pdf.js';

const FAMILY = {
  helvetica: ['Helvetica, Arial, sans-serif', 400, 'normal'],
  'helvetica-bold': ['Helvetica, Arial, sans-serif', 700, 'normal'],
  times: ['"Times New Roman", Times, serif', 400, 'normal'],
  'times-bold': ['"Times New Roman", Times, serif', 700, 'normal'],
  'times-italic': ['"Times New Roman", Times, serif', 400, 'italic'],
  courier: ['"Courier New", Courier, monospace', 400, 'normal'],
  'courier-bold': ['"Courier New", Courier, monospace', 700, 'normal'],
};

const n = (v) => Math.round(v * 100) / 100;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const col = (c) => (Array.isArray(c) ? `rgb(${c.map((v) => Math.round(v * 255)).join(',')})` : (c && /^#[0-9a-f]{6}$/i.test(c) ? c : '#000'));

export class SVGPage {
  constructor(width, height) { this.width = width; this.height = height; this.parts = []; }
  y(v) { return this.height - v; }
  stroke(o) {
    return `stroke="${col(o.color)}" stroke-width="${n(o.width ?? 0.5)}"${o.dash ? ` stroke-dasharray="${o.dash.map(n).join(' ')}"` : ''}${o.cap === 'round' ? ' stroke-linecap="round"' : ''}`;
  }
  line(x1, y1, x2, y2, o = {}) {
    this.parts.push(`<line x1="${n(x1)}" y1="${n(this.y(y1))}" x2="${n(x2)}" y2="${n(this.y(y2))}" ${this.stroke(o)}/>`);
    return this;
  }
  rect(x, y, w, h, o = {}) {
    const fill = o.fill ? `fill="${col(o.fill)}"` : 'fill="none"';
    const stroke = o.stroke !== false && (o.color || !o.fill) ? ` ${this.stroke(o)}` : '';
    this.parts.push(`<rect x="${n(x)}" y="${n(this.y(y + h))}" width="${n(w)}" height="${n(h)}" ${fill}${stroke}/>`);
    return this;
  }
  circle(cx, cy, r, o = {}) {
    const fill = o.fill ? `fill="${col(o.fill)}"` : 'fill="none"';
    const stroke = !o.fill || o.color ? ` ${this.stroke(o)}` : '';
    this.parts.push(`<circle cx="${n(cx)}" cy="${n(this.y(cy))}" r="${n(r)}" ${fill}${stroke}/>`);
    return this;
  }
  text(str, x, y, o = {}) {
    const font = o.font || 'helvetica', size = o.size || 12;
    const [family, weight, style] = FAMILY[font] || FAMILY.helvetica;
    const w = textWidth(str, font, size);
    const shift = o.align === 'center' ? w / 2 : o.align === 'right' ? w : 0;
    const attrs = `font-family='${family}' font-size="${n(size)}" font-weight="${weight}" font-style="${style}" fill="${col(o.color)}"`;
    if (o.rotate === -90) {
      const sx = n(x), sy = n(this.y(y + shift));
      this.parts.push(`<text x="${sx}" y="${sy}" transform="rotate(90 ${sx} ${sy})" ${attrs}>${esc(str)}</text>`);
    } else {
      this.parts.push(`<text x="${n(x - shift)}" y="${n(this.y(y))}" ${attrs} textLength="${n(w)}" lengthAdjust="spacingAndGlyphs">${esc(str)}</text>`);
    }
    return this;
  }
  toString() {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n(this.width)} ${n(this.height)}" role="img"><rect width="100%" height="100%" fill="#fff"/>${this.parts.join('')}</svg>`;
  }
}
