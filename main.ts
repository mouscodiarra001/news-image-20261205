import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';

const W = 1024, H = 1024;
const pixels = Buffer.alloc(W * H * 4);
const ink = [18, 35, 48, 255], paper = [245, 239, 222, 255];
const red = [205, 72, 48, 255], gold = [232, 179, 78, 255];
const teal = [71, 151, 145, 255], pale = [213, 224, 214, 255];

function box(x, y, w, h, c) {
  const xa = Math.max(0, Math.floor(x)), ya = Math.max(0, Math.floor(y));
  const xb = Math.min(W, Math.ceil(x + w)), yb = Math.min(H, Math.ceil(y + h));
  for (let py = ya; py < yb; py++) for (let px = xa; px < xb; px++) put(px, py, c);
}
function put(x, y, c) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 4;
  pixels[i] = c[0]; pixels[i + 1] = c[1]; pixels[i + 2] = c[2]; pixels[i + 3] = c[3];
}
function disk(cx, cy, r, c) {
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r) put(cx + x, cy + y, c);
}
function stroke(x0, y0, x1, y1, c, weight = 3) {
  let dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1;
  let dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1, err = dx + dy;
  for (;;) {
    disk(x0, y0, Math.floor(weight / 2), c);
    if (x0 === x1 && y0 === y1) break;
    const e = 2 * err;
    if (e >= dy) { err += dy; x0 += sx; }
    if (e <= dx) { err += dx; y0 += sy; }
  }
}
function ring(cx, cy, r, c, weight = 4) {
  for (let a = 0; a < 360; a += 2) {
    const rad = a * Math.PI / 180;
    disk(Math.round(cx + Math.cos(rad) * r), Math.round(cy + Math.sin(rad) * r), Math.floor(weight / 2), c);
  }
}

const glyph = {
  ' ': ['00000','00000','00000','00000','00000','00000','00000'],
  'A': ['01110','10001','10001','11111','10001','10001','10001'], 'B': ['11110','10001','10001','11110','10001','10001','11110'],
  'C': ['01111','10000','10000','10000','10000','10000','01111'], 'D': ['11110','10001','10001','10001','10001','10001','11110'],
  'E': ['11111','10000','10000','11110','10000','10000','11111'], 'F': ['11111','10000','10000','11110','10000','10000','10000'],
  'G': ['01111','10000','10000','10111','10001','10001','01111'], 'H': ['10001','10001','10001','11111','10001','10001','10001'],
  'I': ['11111','00100','00100','00100','00100','00100','11111'], 'J': ['00111','00010','00010','00010','10010','10010','01100'],
  'K': ['10001','10010','10100','11000','10100','10010','10001'], 'L': ['10000','10000','10000','10000','10000','10000','11111'],
  'M': ['10001','11011','10101','10101','10001','10001','10001'], 'N': ['10001','11001','10101','10011','10001','10001','10001'],
  'O': ['01110','10001','10001','10001','10001','10001','01110'], 'P': ['11110','10001','10001','11110','10000','10000','10000'],
  'Q': ['01110','10001','10001','10001','10101','10010','01101'], 'R': ['11110','10001','10001','11110','10100','10010','10001'],
  'S': ['01111','10000','10000','01110','00001','00001','11110'], 'T': ['11111','00100','00100','00100','00100','00100','00100'],
  'U': ['10001','10001','10001','10001','10001','10001','01110'], 'V': ['10001','10001','10001','10001','10001','01010','00100'],
  'W': ['10001','10001','10001','10101','10101','10101','01010'], 'X': ['10001','10001','01010','00100','01010','10001','10001'],
  'Y': ['10001','10001','01010','00100','00100','00100','00100'], 'Z': ['11111','00001','00010','00100','01000','10000','11111'],
  '0': ['01110','10001','10011','10101','11001','10001','01110'], '1': ['00100','01100','00100','00100','00100','00100','01110'],
  '2': ['01110','10001','00001','00010','00100','01000','11111'], '3': ['11110','00001','00001','01110','00001','00001','11110'],
  '4': ['00010','00110','01010','10010','11111','00010','00010'], '5': ['11111','10000','10000','11110','00001','00001','11110'],
  '6': ['01110','10000','10000','11110','10001','10001','01110'], '7': ['11111','00001','00010','00100','01000','01000','01000'],
  '8': ['01110','10001','10001','01110','10001','10001','01110'], '9': ['01110','10001','10001','01111','00001','00001','01110'],
  '.': ['00000','00000','00000','00000','00000','00110','00110'], ',': ['00000','00000','00000','00000','00110','00110','00100'],
  ':': ['00000','00110','00110','00000','00110','00110','00000'], '-': ['00000','00000','00000','11111','00000','00000','00000'],
  '/': ['00001','00010','00010','00100','01000','01000','10000'], '+': ['00000','00100','00100','11111','00100','00100','00000'],
  '?': ['01110','10001','00001','00010','00100','00000','00100'],
};
function label(text, x, y, scale, color, spacing = scale) {
  let at = x;
  for (const ch of text.toUpperCase()) {
    const rows = glyph[ch] || glyph['?'];
    for (let gy = 0; gy < 7; gy++) for (let gx = 0; gx < 5; gx++) if (rows[gy][gx] === '1') box(at + gx * scale, y + gy * scale, scale, scale, color);
    at += 5 * scale + spacing;
  }
  return at - x;
}

function card(x, y, w, h, number, kicker, titleA, titleB, color) {
  box(x, y, w, h, ink);
  box(x, y, w, 9, color);
  label(number, x + 24, y + 22, 3, color);
  label(kicker, x + 78, y + 23, 2, pale, 3);
  stroke(x + 24, y + 61, x + w - 24, y + 61, [66, 83, 91, 255], 2);
  label(titleA, x + 24, y + h - 77, 3, paper, 3);
  label(titleB, x + 24, y + h - 47, 3, paper, 3);
}

// Warm paper, quiet grid, and a single editorial masthead.
box(0, 0, W, H, paper);
for (let x = 26; x < W; x += 32) box(x, 0, 1, H, [239, 231, 211, 255]);
box(0, 0, W, 14, ink);
label('WORLD DESK  /  THE DAY IN FOUR FRAMES', 48, 38, 3, ink, 4);
label('SATURDAY  05 DECEMBER 2026', 48, 72, 3, red, 4);
stroke(48, 104, 976, 104, ink, 3);
label('A DAY ON EDGE', 48, 124, 7, ink, 4);
label('FIRE, RESCUE, STRIKES AND A WARNING FROM DOHA', 52, 184, 2, ink, 3);

const cw = 448, ch = 342, left = 48, right = 528, top = 225, bottom = 585;
card(left, top, cw, ch, '01', 'CHINA  /  FUJIAN', 'TUNNEL FIRE KILLS', '26 PEOPLE', red);
card(right, top, cw, ch, '02', 'GULF OF OMAN', 'F-16 LOST / PILOT', 'RESCUED AT SEA', teal);
card(left, bottom, cw, ch, '03', 'UKRAINE  /  ZAPORIZHZHIA', 'RUSSIAN DRONE STRIKE', 'INJURES FIVE BY TREE', gold);
card(right, bottom, cw, ch, '04', 'DOHA FORUM  /  UK', 'MI6 CHIEF WARNS OF', 'AI-DRIVEN CYBER RISK', [147, 177, 170, 255]);

// 01 — a truck burns inside a road tunnel; no victims are depicted.
const cx = left + 224, cy = top + 157;
stroke(cx - 145, cy + 56, cx - 145, cy - 15, pale, 7); stroke(cx - 145, cy - 15, cx - 105, cy - 72, pale, 7);
stroke(cx - 105, cy - 72, cx + 105, cy - 72, pale, 7); stroke(cx + 105, cy - 72, cx + 145, cy - 15, pale, 7);
stroke(cx + 145, cy - 15, cx + 145, cy + 56, pale, 7); stroke(cx - 145, cy + 56, cx + 145, cy + 56, pale, 7);
box(cx - 64, cy + 6, 116, 42, [76, 91, 95, 255]); box(cx + 52, cy + 19, 53, 29, [76, 91, 95, 255]);
box(cx - 36, cy - 16, 56, 23, [76, 91, 95, 255]); disk(cx - 36, cy + 50, 12, ink); disk(cx + 72, cy + 50, 12, ink);
disk(cx + 2, cy - 1, 21, red); disk(cx + 28, cy - 13, 16, gold); disk(cx + 14, cy - 34, 10, gold);
stroke(cx - 125, cy + 36, cx - 77, cy + 36, pale, 3); stroke(cx + 115, cy + 36, cx + 134, cy + 36, pale, 3);

// 02 — the downed aircraft's empty sky and a small rescue vessel.
const sx = right + 222, sy = top + 158;
for (let i = 0; i < 5; i++) stroke(sx - 164, sy + 47 + i * 7, sx + 162, sy + 47 + i * 7, [57, 118, 125, 255], 2);
// F-16 silhouette from a central fuselage, wings, and tail.
stroke(sx - 78, sy - 37, sx + 78, sy - 37, paper, 8);
stroke(sx + 78, sy - 37, sx + 100, sy - 48, paper, 6); stroke(sx + 78, sy - 37, sx + 100, sy - 26, paper, 6);
stroke(sx - 10, sy - 37, sx + 12, sy - 66, paper, 7); stroke(sx + 12, sy - 66, sx + 28, sy - 37, paper, 7);
stroke(sx - 10, sy - 37, sx + 12, sy - 8, paper, 7); stroke(sx + 12, sy - 8, sx + 28, sy - 37, paper, 7);
stroke(sx - 66, sy - 37, sx - 82, sy - 52, paper, 6); stroke(sx - 66, sy - 37, sx - 82, sy - 22, paper, 6);
// rescue boat and the recovered pilot
stroke(sx - 14, sy + 30, sx + 70, sy + 30, gold, 8); stroke(sx, sy + 30, sx + 14, sy + 8, gold, 6);
stroke(sx + 14, sy + 8, sx + 48, sy + 8, gold, 6); disk(sx + 30, sy - 7, 9, paper);
stroke(sx + 30, sy + 2, sx + 30, sy + 22, paper, 5); stroke(sx + 30, sy + 9, sx + 20, sy + 16, paper, 4); stroke(sx + 30, sy + 9, sx + 40, sy + 16, paper, 4);
disk(sx + 118, sy - 50, 12, gold); stroke(sx + 118, sy - 28, sx + 118, sy - 5, gold, 3);

// 03 — a Ukrainian winter street, a lit tree, and a drone overhead.
const ux = left + 221, uy = bottom + 158;
box(ux - 153, uy - 43, 62, 92, [67, 87, 96, 255]); box(ux - 81, uy - 60, 54, 109, [75, 96, 103, 255]);
box(ux + 91, uy - 47, 58, 96, [67, 87, 96, 255]);
for (const [bx, by] of [[ux - 140, uy - 29],[ux - 119, uy - 29],[ux - 140, uy],[ux - 119, uy],[ux - 68, uy - 42],[ux - 47, uy - 42],[ux + 105, uy - 29],[ux + 126, uy - 29]]) box(bx, by, 9, 12, gold);
stroke(ux - 9, uy + 43, ux - 9, uy - 47, teal, 6);
stroke(ux - 9, uy - 39, ux - 44, uy + 5, teal, 6); stroke(ux - 9, uy - 39, ux + 25, uy + 4, teal, 6);
stroke(ux - 9, uy - 18, ux - 34, uy + 20, teal, 6); stroke(ux - 9, uy - 18, ux + 16, uy + 20, teal, 6);
disk(ux - 9, uy - 54, 7, gold); disk(ux - 28, uy - 2, 5, gold); disk(ux + 12, uy - 4, 5, gold);
stroke(ux + 77, uy - 62, ux + 114, uy - 62, red, 5); stroke(ux + 95, uy - 76, ux + 95, uy - 48, red, 5); disk(ux + 77, uy - 62, 5, paper); disk(ux + 114, uy - 62, 5, paper);

// 04 — forum lectern, a speaking figure, and branching circuit paths.
const fx = right + 222, fy = bottom + 158;
box(fx - 120, fy + 15, 82, 45, [72, 102, 102, 255]); box(fx - 109, fy + 3, 60, 12, gold);
disk(fx - 79, fy - 30, 13, paper); stroke(fx - 79, fy - 16, fx - 79, fy + 13, paper, 8);
stroke(fx - 79, fy - 3, fx - 98, fy + 8, paper, 5); stroke(fx - 79, fy - 3, fx - 60, fy + 7, paper, 5);
for (const [x0, y0, x1, y1] of [[-25,-54,22,-54],[22,-54,45,-31],[45,-31,104,-31],[-24,-2,10,-2],[10,-2,35,22],[35,22,105,22],[-20,49,19,49],[19,49,38,31],[38,31,104,31]]) stroke(fx + x0, fy + y0, fx + x1, fy + y1, teal, 4);
for (const [dx, dy] of [[-25,-54],[104,-31],[105,22],[104,31],[-24,-2],[-20,49]]) disk(fx + dx, fy + dy, 6, gold);
ring(fx + 60, fy - 68, 18, red, 4); stroke(fx + 60, fy - 58, fx + 60, fy - 38, red, 4);

// Small dateline and source note make the image self-contained without overstating claims.
stroke(48, 953, 976, 953, ink, 2);
label('A WORLD BRIEF  /  REPORTED 05 DEC 2026', 48, 970, 2, ink, 3);
label('CHINA / OMAN / UKRAINE / DOHA', 640, 970, 2, red, 2);

function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) { c ^= b; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ ((c & 1) ? 0xedb88320 : 0); }
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const name = Buffer.from(type), body = Buffer.concat([name, data]), out = Buffer.alloc(data.length + 12);
  out.writeUInt32BE(data.length, 0); name.copy(out, 4); data.copy(out, 8); out.writeUInt32BE(crc32(body), data.length + 8); return out;
}
const scanlines = Buffer.alloc(H * (1 + W * 4));
for (let y = 0; y < H; y++) pixels.copy(scanlines, y * (1 + W * 4) + 1, y * W * 4, (y + 1) * W * 4);
const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 6;
const png = Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(scanlines, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'entry.png'), png);
