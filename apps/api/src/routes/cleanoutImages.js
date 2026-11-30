import { Router } from 'express';
import { CLEANOUT_IMAGES } from '../assets/cleanoutImages.js';

/**
 * Cleanout Vents site images (P-17, 2026-11-29).
 *
 * GET /cleanout/img/:file — the photos that used to ride inline as
 * base64 inside cleanoutvents.com's single-page HTML. Public and
 * read-only; the file set is the closed CLEANOUT_IMAGES map, so an
 * unknown name is a plain 404. Cross-origin resource policy is set
 * explicitly: these bytes exist to be embedded by <img> tags on the
 * cleanoutvents.com origin (the 2026-11-25 CORP lesson — helmet's
 * same-origin default silently blocks cross-origin image rendering
 * while curl probes return perfect 200s).
 */
const router = Router();

router.get('/cleanout/img/:file', (req, res) => {
  const buf = CLEANOUT_IMAGES[req.params.file];
  if (!buf) return res.status(404).json({ error: 'Image not found' });
  res.setHeader('Content-Type', 'image/webp');
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  res.setHeader('Cache-Control', 'public, max-age=604800');
  return res.send(buf);
});

export default router;
