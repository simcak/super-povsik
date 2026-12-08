// Minimální PNG zapisovač a BMP čtečka pro Node nástroje (bez závislostí).
import { deflateSync } from 'node:zlib';
import { writeFileSync, readFileSync } from 'node:fs';

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}

/** Zapíše RGBA data (Uint8ClampedArray w*h*4) do PNG, volitelně zvětšené celým číslem. */
export function writePng(path, w, h, rgba, scale = 1) {
  const W = w * scale, H = h * scale;
  const raw = Buffer.alloc((W * 4 + 1) * H);
  for (let y = 0; y < H; y++) {
    raw[y * (W * 4 + 1)] = 0;
    for (let x = 0; x < W; x++) {
      const si = (Math.floor(y / scale) * w + Math.floor(x / scale)) * 4;
      const di = y * (W * 4 + 1) + 1 + x * 4;
      raw[di] = rgba[si]; raw[di + 1] = rgba[si + 1]; raw[di + 2] = rgba[si + 2]; raw[di + 3] = rgba[si + 3];
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const png = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
  writeFileSync(path, png);
}

/** Načte nekomprimované BMP (24/32 bit) → { w, h, data: RGBA }. */
export function readBmp(path) {
  const b = readFileSync(path);
  if (b.toString('ascii', 0, 2) !== 'BM') throw new Error('Není BMP: ' + path);
  const offset = b.readUInt32LE(10);
  const w = b.readInt32LE(18);
  const hRaw = b.readInt32LE(22);
  const bpp = b.readUInt16LE(28);
  const compression = b.readUInt32LE(30);
  if (bpp !== 24 && bpp !== 32) throw new Error('Nepodporovaná bitová hloubka BMP: ' + bpp);
  if (compression !== 0 && compression !== 3) throw new Error('Komprimované BMP není podporováno');
  const h = Math.abs(hRaw);
  const topDown = hRaw < 0;
  const bytes = bpp / 8;
  const stride = Math.ceil((w * bytes) / 4) * 4;
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    const row = topDown ? y : h - 1 - y;
    for (let x = 0; x < w; x++) {
      const si = offset + row * stride + x * bytes;
      const di = (y * w + x) * 4;
      data[di] = b[si + 2]; data[di + 1] = b[si + 1]; data[di + 2] = b[si];
      data[di + 3] = 255;
    }
  }
  return { w, h, data };
}
