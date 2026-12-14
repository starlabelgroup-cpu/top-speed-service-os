import { deflateSync } from 'node:zlib';
import qrCore from '../vendor/qr-core.js';

/**
 * QR PNG rendering (SpeedBoard OS, 2026-12-14).
 * Matrix from the vendored MIT qrcode core (src/vendor/qr-core.js);
 * PNG bytes written here with node:zlib only — no new dependency.
 * Grayscale 8-bit, quiet zone included, integer module scaling so
 * printed cards stay crisp and decode-verifiable.
 */

const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();

function crc32(buffer) {
  let crc = 0xffffffff;
  for (let i = 0; i < buffer.length; i += 1) {
    crc = CRC_TABLE[(crc ^ buffer[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
}

export function qrPngBuffer(text, { scale = 12, margin = 4 } = {}) {
  const qr = qrCore.create(String(text), { errorCorrectionLevel: 'M' });
  const size = qr.modules.size;
  const data = qr.modules.data;
  const px = (size + margin * 2) * scale;
  const raw = Buffer.alloc((px + 1) * px);
  for (let y = 0; y < px; y += 1) {
    const rowStart = y * (px + 1);
    raw[rowStart] = 0; // filter: none
    const moduleY = Math.floor(y / scale) - margin;
    for (let x = 0; x < px; x += 1) {
      const moduleX = Math.floor(x / scale) - margin;
      const dark = moduleX >= 0 && moduleY >= 0 && moduleX < size && moduleY < size
        && data[moduleY * size + moduleX];
      raw[rowStart + 1 + x] = dark ? 0 : 255;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(px, 0);
  ihdr.writeUInt32BE(px, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 0; // color type: grayscale
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}
