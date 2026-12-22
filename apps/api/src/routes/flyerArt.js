import { Router } from 'express';
import { FLYER_ART as A1 } from '../assets/flyerArt1.js';
import { FLYER_ART as A2 } from '../assets/flyerArt2.js';
import { FLYER_ART as A3 } from '../assets/flyerArt3.js';
import { FLYER_ART as A4 } from '../assets/flyerArt4.js';

const FLYER_ART = { ...A1, ...A2, ...A3, ...A4 };

/**
 * Flyer design preview art (PT-770, Owner directive 2026-12-22:
 * "Add all flyer designs as ad visuals").
 *
 *   GET /flyer-art/:name — 720px WebP preview of a Fly OS finished
 *   design, served cross-origin so the Ad Visuals Library (Area 163)
 *   and any surface can render it. Full-resolution print art stays in
 *   Fly OS / Speed Print. Public reads; NO unscoped auth gate.
 */
const router = Router();

router.get('/flyer-art/:name', (req, res) => {
  const name = String(req.params.name || '').split('/').pop();
  const b64 = FLYER_ART[name];
  if (!b64) return res.status(404).json({ error: 'Flyer art not found', code: 'FLYER_ART_NOT_FOUND' });
  const buf = Buffer.from(b64, 'base64');
  res.set('Content-Type', 'image/webp');
  res.set('Cross-Origin-Resource-Policy', 'cross-origin');
  res.set('Cache-Control', 'public, max-age=86400');
  return res.send(buf);
});

export default router;
