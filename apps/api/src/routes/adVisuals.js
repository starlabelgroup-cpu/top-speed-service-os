import { Router } from 'express';
import { AD_VISUALS, AD_VISUALS_META } from '../data/adVisuals.js';

/**
 * Pepper Ad Visuals Library — API (PT-722, Owner directive 2026-12-19:
 * "create the pepper ad visuals library database by muse agent").
 *
 *   GET /ad-visuals        — the whole library + kinds + counts
 *   GET /ad-visuals/search — q + kind + surface filters
 *   GET /ad-visuals/:id    — one visual record
 *
 * Public reads (these are published marketing assets). Curation is
 * Pepper's: new visuals get registered in data/adVisuals.js as they
 * are created. Mounted at the shared /api/v1 prefix, no unscoped gate.
 */
const router = Router();
const norm = (x) => String(x || '').toLowerCase();

function kinds() {
  const m = new Map();
  for (const v of AD_VISUALS) m.set(v.kind, (m.get(v.kind) || 0) + 1);
  return [...m.entries()].map(([value, count]) => ({ value, count })).sort((a, b) => b.count - a.count);
}

router.get('/ad-visuals', (req, res) => {
  res.json({ data: { meta: AD_VISUALS_META, kinds: kinds(), total: AD_VISUALS.length, results: AD_VISUALS } });
});

router.get('/ad-visuals/search', (req, res) => {
  const { q = '', kind = '', surface = '' } = req.query;
  const toks = norm(q).split(/[^a-z0-9]+/).filter(Boolean);
  const out = AD_VISUALS.filter((v) => {
    if (kind && norm(v.kind) !== norm(kind)) return false;
    if (surface && !(v.surfaces || []).some((s) => norm(s) === norm(surface))) return false;
    if (!toks.length) return true;
    const hay = norm([v.id, v.title, v.kind, v.service, (v.surfaces || []).join(' '), v.status].filter(Boolean).join(' '));
    return toks.every((t) => hay.indexOf(t) !== -1);
  });
  res.json({ data: { total: out.length, kinds: kinds(), results: out } });
});

router.get('/ad-visuals/:id', (req, res) => {
  const v = AD_VISUALS.find((x) => x.id === req.params.id);
  if (!v) return res.status(404).json({ error: 'Visual not found', code: 'VISUAL_NOT_FOUND' });
  return res.json({ data: v });
});

export default router;
