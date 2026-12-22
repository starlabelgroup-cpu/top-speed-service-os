import { Router } from 'express';
import { HEADER_ART } from '../assets/headerArt.js';

/**
 * Header background art (Owner directive 2026-12-22: install the ultra
 * header background on topspeedappliancerepair.com).
 *
 *   GET /header-art/:name — WebP header art, served cross-origin so
 *   any Top Speed surface can use it as a CSS background. Public
 *   reads; NO unscoped auth gate.
 */
const router = Router();

router.get('/header-art/:name', (req, res) => {
  const name = String(req.params.name || '').split('/').pop();
  const b64 = HEADER_ART[name];
  if (!b64) return res.status(404).json({ error: 'Header art not found', code: 'HEADER_ART_NOT_FOUND' });
  const buf = Buffer.from(b64, 'base64');
  res.set('Content-Type', 'image/webp');
  res.set('Cross-Origin-Resource-Policy', 'cross-origin');
  res.set('Cache-Control', 'public, max-age=86400');
  return res.send(buf);
});

export default router;
