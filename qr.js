// Small QR code maker: text in, grid of true/false out. Error correction M, sizes 1 to 10.
const EC = [, [10, 1, 16], [16, 1, 28], [26, 1, 44], [18, 2, 32], [24, 2, 43], [16, 4, 27], [18, 4, 31], [22, 2, 38, 2], [22, 3, 36, 2], [26, 4, 43, 1]];
const EXP = [], LOG = [];
for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x > 255) x ^= 0x11d; }
const mul = (a, b) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0);
const MASKS = [(r, c) => (r + c) % 2, (r) => r % 2, (r, c) => c % 3, (r, c) => (r + c) % 3, (r, c) => ((r >> 1) + ((c / 3) | 0)) % 2, (r, c) => ((r * c) % 2) + ((r * c) % 3), (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2, (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2];

function ecc(data, n) {
  let g = [1];
  for (let i = 0; i < n; i++) { const next = [...g, 0]; g.forEach((v, j) => { next[j + 1] ^= mul(v, EXP[i]); }); g = next; }
  const rem = [...data, ...Array(n).fill(0)];
  for (let i = 0; i < data.length; i++) { const f = rem[i]; if (f) g.forEach((v, j) => { rem[i + j] ^= mul(v, f); }); }
  return rem.slice(data.length);
}
const bch = (v, poly, bits) => { let d = v << bits; const top = Math.floor(Math.log2(poly)); while (d && Math.floor(Math.log2(d)) >= top) d ^= poly << (Math.floor(Math.log2(d)) - top); return (v << bits) | d; };

export function qr(text, forceMask) {
  const bytes = [...new TextEncoder().encode(text)];
  const room = (v) => { const [, a, d, b = 0] = EC[v]; return a * d + b * (d + 1); };
  let v = 1;
  while (v <= 10 && bytes.length + (v > 9 ? 3 : 2) > room(v)) v++;
  if (v > 10) throw new Error('Text is too long for this code');
  const bits = [];
  const put = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >> i) & 1); };
  put(4, 4); put(bytes.length, v > 9 ? 16 : 8); bytes.forEach((b) => put(b, 8));
  put(0, Math.min(4, room(v) * 8 - bits.length));
  while (bits.length % 8) bits.push(0);
  const words = [];
  for (let i = 0; i < bits.length; i += 8) words.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let i = 0; words.length < room(v); i++) words.push(i % 2 ? 17 : 236);
  const [n, a, d, b = 0] = EC[v], blocks = [];
  for (let i = 0, at = 0; i < a + b; i++) { const len = i < a ? d : d + 1; blocks.push(words.slice(at, at + len)); at += len; }
  const codes = blocks.map((k) => ecc(k, n)), out = [];
  for (let i = 0; i <= d; i++) blocks.forEach((k) => { if (i < k.length) out.push(k[i]); });
  for (let i = 0; i < n; i++) codes.forEach((k) => out.push(k[i]));

  const size = 17 + 4 * v, base = Array.from({ length: size }, () => Array(size).fill(null));
  const set = (r, c, on) => { if (r >= 0 && c >= 0 && r < size && c < size) base[r][c] = !!on; };
  for (const [y, x] of [[0, 0], [0, size - 7], [size - 7, 0]]) for (let r = -1; r < 8; r++) for (let c = -1; c < 8; c++) {
    const ring = Math.max(Math.abs(r - 3), Math.abs(c - 3)); set(y + r, x + c, ring !== 2 && ring !== 4);
  }
  if (v > 1) {
    const last = size - 7, step = v < 7 ? 0 : (last - 6) / 2, spots = v < 7 ? [6, last] : [6, 6 + step, last];
    for (const y of spots) for (const x of spots) if (base[y][x] === null) for (let r = -2; r < 3; r++) for (let c = -2; c < 3; c++) set(y + r, x + c, Math.max(Math.abs(r), Math.abs(c)) !== 1);
  }
  for (let i = 8; i < size - 8; i++) { base[6][i] ??= i % 2 === 0; base[i][6] ??= i % 2 === 0; }
  if (v > 6) { const info = bch(v, 0x1f25, 12); for (let i = 0; i < 18; i++) { const on = (info >> i) & 1, p = (i / 3) | 0, q = size - 11 + (i % 3); set(p, q, on); set(q, p, on); } }
  const format = (grid, mask) => {
    const f = bch(mask, 0x537, 10) ^ 0x5412; // level M is 00
    for (let i = 0; i < 15; i++) {
      const on = !!((f >> i) & 1);
      grid[i < 6 ? i : i < 8 ? i + 1 : size - 15 + i][8] = on;
      grid[8][i < 8 ? size - 1 - i : i < 9 ? 7 : 14 - i] = on;
    }
    grid[size - 8][8] = true;
  };
  format(base, 0);
  const draw = (mask) => {
    const g = base.map((r) => [...r]); let i = 0;
    for (let c = size - 1, up = true; c > 0; c -= 2, up = !up) {
      if (c === 6) c--;
      for (let k = 0; k < size; k++) for (const x of [c, c - 1]) {
        const y = up ? size - 1 - k : k;
        if (base[y][x] !== null) continue;
        g[y][x] = !!((((out[i >> 3] ?? 0) >> (7 - (i & 7))) & 1) ^ (MASKS[mask](y, x) === 0 ? 1 : 0)); i++;
      }
    }
    format(g, mask); return g;
  };
  const score = (g) => {
    let s = 0, dark = 0; const flip = g.map((_, i) => g.map((r) => r[i]));
    for (const m of [g, flip]) for (const r of m) {
      for (let i = 0, run = 1; i < size; i++, run++) if (r[i] !== r[i + 1]) { if (run > 4) s += run - 2; run = 0; }
      const line = r.map(Number).join(''); s += 40 * (line.match(/(?=10111010000|00001011101)/g) || []).length;
    }
    for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) { dark += g[r][c]; if (r && c && g[r][c] === g[r - 1][c] && g[r][c] === g[r][c - 1] && g[r][c] === g[r - 1][c - 1]) s += 3; }
    return s + 10 * Math.floor(Math.abs((dark / size / size) * 100 - 50) / 5);
  };
  if (forceMask !== undefined) return draw(forceMask);
  return MASKS.map((_, m) => draw(m)).reduce((best, g) => (score(g) < score(best) ? g : best));
}

export function qrSvg(text) {
  const g = qr(text), s = g.length + 8;
  const d = g.flatMap((r, y) => r.map((on, x) => (on ? `M${x + 4} ${y + 4}h1v1h-1z` : ''))).join('');
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', `0 0 ${s} ${s}`); svg.setAttribute('shape-rendering', 'crispEdges');
  svg.innerHTML = `<path fill="#fff" d="M0 0h${s}v${s}H0z"/><path fill="#000" d="${d}"/>`;
  return svg;
}
