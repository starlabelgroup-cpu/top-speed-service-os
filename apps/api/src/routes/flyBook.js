import { Router } from 'express';
import { FLY_BOOK } from '../data/flyBook.js';
import { FLY_BOOK_FILES } from '../assets/flyBookFiles.js';

/**
 * Fly Book — Flyer Campaigns Playbook (Area 147, the Owner 2026-12-17).
 *
 *   GET /fly-book               — the full book: 14 registered print pieces,
 *                                 per-play guidance, PulseStreet entries.
 *   GET /fly-book/pulsestreet   — the PulseStreet (Area 141) street entries.
 *   GET /fly-book/files/:name   — the byte-exact print files (PDF + PNG
 *                                 preview) from assets/flyBookFiles.js.
 *
 * Public reads, like the InterConnect OS 5.0 public registry reads. This
 * router is mounted at the shared /api/v1 prefix and deliberately carries
 * NO unscoped router.use gate (the 2026-11-17 incident rule). The book is
 * a register, not a records store: bookings attribute in Book OS, the
 * single authority. Honest state: printed 0, distributed 0, spend $0.
 */
const router = Router();

router.get('/fly-book', (req, res) => res.json({ data: FLY_BOOK }));

router.get('/fly-book/pulsestreet', (req, res) => res.json({ data: FLY_BOOK.pulsestreet }));

router.get('/fly-book/files/:name', (req, res) => {
  const f = FLY_BOOK_FILES[req.params.name];
  if (!f) return res.status(404).json({ error: 'Fly Book file not found', code: 'FLY_BOOK_FILE_NOT_FOUND' });
  res.setHeader('Content-Type', f.type);
  res.setHeader('Content-Length', f.data.length);
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  res.setHeader('Cache-Control', 'public, max-age=86400');
  return res.send(f.data);
});

export default router;
