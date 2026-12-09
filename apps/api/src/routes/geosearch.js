// ─── Top Speed GeoSearch routes (PT-408) ─────────────────────────
// The Codex 62 location platform, ported rule-for-rule: public
// coverage search / detection / area pages / sitemap exactly where
// the package makes them public; every admin surface behind the
// Service OS staff session (the package's shared ADMIN_KEY is
// replaced by staff auth — the package's own continuation
// requirement #1). Per-route gate arrays ONLY — this router mounts
// at the shared /api/v1 prefix, so an unscoped router.use auth
// would wall every router mounted after it (house rule).
import { Router } from 'express';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import {
  addMetric,
  areaPage,
  createBooking,
  createTechnician,
  dashboard,
  dispatch,
  geosearchConsole,
  listPublicTerritories,
  match,
  search,
  sitemapXml,
  updateTechnicianLocation,
  updateTerritory,
} from '../services/geosearch.js';

const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];

function handleServiceError(error, res, next) {
  if (error?.status) {
    return res.status(error.status).json({
      error: error.message,
      ...(error.code ? { code: error.code } : {}),
    });
  }
  return next(error);
}

function originOf(req) {
  const host = req.get('host');
  return host ? `https://${host}` : 'https://topspeedserviceos.com';
}

// ─── Public (the package's public API) ───────────────────────────

router.get('/geosearch/territories', async (req, res, next) => {
  try {
    res.json(await listPublicTerritories());
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/geosearch/search', async (req, res, next) => {
  try {
    const { zip, city, lat, lon, service } = req.body || {};
    res.json(await search({ zip, city, lat, lon, service }));
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/geosearch/bookings', async (req, res, next) => {
  try {
    const { territoryId, service, contact } = req.body || {};
    return res.status(201).json(await createBooking({ territoryId, service, contact }));
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.get('/geosearch/areas/:slug', async (req, res, next) => {
  try {
    const html = await areaPage(req.params.slug, originOf(req));
    if (!html) return res.sendStatus(404);
    return res.type('html').send(html);
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.get('/geosearch/sitemap.xml', async (req, res, next) => {
  try {
    res.type('xml').send(await sitemapXml(originOf(req)));
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// ─── Staff console feed ──────────────────────────────────────────

router.get('/geosearch/console', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await geosearchConsole() });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// ─── Admin (the package's /api/admin, staff-gated) ───────────────

router.get('/geosearch/admin/dashboard', ...staffGate, async (req, res, next) => {
  try {
    res.json(await dashboard());
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.put('/geosearch/admin/territories/:id', ...staffGate, async (req, res, next) => {
  try {
    const { active, zips, boundary } = req.body || {};
    res.json(await updateTerritory(req.params.id, { active, zips, boundary }));
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/geosearch/admin/technicians', ...staffGate, async (req, res, next) => {
  try {
    const { name, skills } = req.body || {};
    return res.status(201).json(await createTechnician({ name, skills }));
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.put('/geosearch/admin/technicians/:id/location', ...staffGate, async (req, res, next) => {
  try {
    const { lat, lon, available } = req.body || {};
    res.json(await updateTechnicianLocation(req.params.id, { lat, lon, available }));
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/geosearch/admin/match', ...staffGate, async (req, res, next) => {
  try {
    const { lat, lon, service } = req.body || {};
    res.json(await match({ lat, lon, service }));
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/geosearch/admin/dispatch', ...staffGate, async (req, res, next) => {
  try {
    const { bookingId, technicianId } = req.body || {};
    res.json(await dispatch({ bookingId, technicianId }));
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/geosearch/admin/metrics', ...staffGate, async (req, res, next) => {
  try {
    const { module, territoryId, metric, value } = req.body || {};
    await addMetric({ module, territoryId, metric, value });
    return res.sendStatus(201);
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

export default router;
