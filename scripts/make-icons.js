// Rasterises the barbell icon to PNG without dependencies (node scripts/make-icons.js).
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const BG = [0x0f, 0x0e, 0x0c];
const CHALK = [0xef, 0xe9, 0xdd];
const HAZARD = [0xff, 0x5b, 0x14];
// Same rectangles as public/icon.svg on a 512 grid.
const RECTS = [
  [96, 236, 320, 40, CHALK],
  [120, 156, 48, 200, HAZARD], [344, 156, 48, 200, HAZARD],
  [72, 196, 36, 120, HAZARD], [404, 196, 36, 120, HAZARD],
];

function crc32(buf) {
  let c = ~0;
  for (const b of buf) { c ^= b; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1)); }
  return ~c >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}

function png(size) {
  const s = size / 512;
  const rows = [];
  for (let y = 0; y < size; y++) {
    const row = Buffer.alloc(1 + size * 3);
    for (let x = 0; x < size; x++) {
      let c = BG;
      for (const [rx, ry, rw, rh, col] of RECTS) {
        if (x >= rx * s && x < (rx + rw) * s && y >= ry * s && y < (ry + rh) * s) c = col;
      }
      row.set(c, 1 + x * 3);
    }
    rows.push(row);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 2; // 8-bit RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(Buffer.concat(rows))),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

for (const size of [192, 512]) {
  fs.writeFileSync(path.join(__dirname, '..', 'public', `icon-${size}.png`), png(size));
}
console.log('icons written');
