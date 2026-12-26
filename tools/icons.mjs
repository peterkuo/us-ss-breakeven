// Custom icon artwork: warm paper field with crossing breakeven curves and milestone node.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function blend(bg, fg, alpha) {
  const a = Math.max(0, Math.min(1, alpha));
  const r = Math.round(((bg >> 16) & 255) * (1 - a) + ((fg >> 16) & 255) * a);
  const g = Math.round(((bg >> 8) & 255) * (1 - a) + ((fg >> 8) & 255) * a);
  const b = Math.round((bg & 255) * (1 - a) + (fg & 255) * a);
  return (r << 16) | (g << 8) | b;
}

mkdirSync('icons', { recursive: true });

for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const stroke = n * 0.042;
  const dotR = n * 0.068;
  const dotX = n * 0.54;
  const dotY = n * 0.46;

  // Curve 1 (early 62): starts early, flatter slope (amber)
  const c1 = [n * 0.18, n * 0.76, n * 0.82, n * 0.28];
  // Curve 2 (delayed 70): starts later, steeper slope crossing at (dotX, dotY) (cream)
  const c2 = [n * 0.34, n * 0.78, n * 0.82, n * 0.16];
  // Baseline axis
  const axY = n * 0.80;

  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const px = x + 0.5;
      const py = y + 0.5;
      let color = 0x264437; // deep forest background

      // Subtle inner frame
      const margin = n * 0.11;
      if (px > margin && px < n - margin && py > margin && py < n - margin) {
        color = 0x2c4e3f;
      }

      // Baseline
      if (px >= n * 0.16 && px <= n * 0.84 && Math.abs(py - axY) < n * 0.014) {
        color = blend(color, 0x8ea498, 0.55);
      }

      // Early claim curve (warm amber)
      const d1 = distToSegment(px, py, c1[0], c1[1], c1[2], c1[3]);
      if (d1 < stroke + 1) {
        color = blend(color, 0xd9824c, Math.min(1, Math.max(0, stroke + 0.7 - d1)));
      }

      // Delayed claim curve (warm paper cream)
      const d2 = distToSegment(px, py, c2[0], c2[1], c2[2], c2[3]);
      if (d2 < stroke + 1) {
        color = blend(color, 0xf5f3ec, Math.min(1, Math.max(0, stroke + 0.7 - d2)));
      }

      // Breakeven crossover ring + core
      const dd = Math.hypot(px - dotX, py - dotY);
      if (dd < dotR + n * 0.025) {
        if (dd < dotR * 0.62) {
          color = 0xf5f3ec;
        } else if (dd < dotR + 0.8) {
          color = blend(color, 0x264437, 0.95);
        }
      }

      data.writeUIntBE(color, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }

  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
