import { Router } from 'express';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';

/**
 * TOP CONNECT SUPER OS (Area 161) — workstation link.
 * PT-708 (2026-12-19).
 *
 * Top Connect Super OS is the Owner's multi-tenant field-services
 * platform, supplied as a complete code package (uploaded
 * 2026-12-19) and run as its own service — businesses, city
 * directory (411), service requests and provider matching. This
 * router is the Service OS workstation's window into it: a staff
 * proxy that reads the Top Connect API server-side, so staff work
 * both systems from the one workstation. Top Connect stays the
 * system of record for its own tenants and requests; nothing is
 * copied into Service OS records here.
 *
 * Honestly NOT_CONFIGURED until the API environment provides
 * TOPCONNECT_API_URL (and TOPCONNECT_TENANT_ID — the package's
 * demo tenant resolver requires an x-tenant-id header; its own
 * docs state production must replace that resolver with verified
 * session claims).
 *
 * Discipline: the staff gate is path-scoped inside THIS router
 * (the shared /api/v1 prefix rule); only /top-connect/health is
 * public and it reports booleans only.
 */

const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];

const NOT_CONFIGURED_DETAIL =
  'The Top Connect link is not configured on this Service OS instance. Set TOPCONNECT_API_URL (and TOPCONNECT_TENANT_ID for the package\'s demo tenant resolver) in the API environment.';

function tcConfig() {
  return {
    apiUrl: process.env.TOPCONNECT_API_URL || null,
    tenantId: process.env.TOPCONNECT_TENANT_ID || null,
  };
}

function tcConfigured() {
  return Boolean(tcConfig().apiUrl);
}

async function tcFetch(path) {
  const { apiUrl, tenantId } = tcConfig();
  const base = String(apiUrl).replace(/\/+$/, '');
  const headers = { 'Content-Type': 'application/json' };
  if (tenantId) headers['x-tenant-id'] = tenantId;
  const res = await fetch(base + path, { headers, signal: AbortSignal.timeout(5000) });
  const data = await res.json().catch(() => null);
  return { status: res.status, ok: res.ok, data };
}

router.get('/top-connect/health', (req, res) => {
  res.json({
    ok: true,
    system: 'top-connect',
    area: 161,
    console: '/top-connect',
    configured: tcConfigured(),
    tenantConfigured: Boolean(tcConfig().tenantId),
  });
});

router.get('/top-connect/status', staffGate, async (req, res) => {
  const configured = tcConfigured();
  let engine = { state: 'NOT_CONFIGURED' };
  if (configured) {
    try {
      const { ok, data } = await tcFetch('/health');
      engine = ok && data?.ok ? { state: 'LIVE', service: data.service || null, version: data.version || null } : { state: 'UNREACHABLE' };
    } catch {
      engine = { state: 'UNREACHABLE' };
    }
  }
  res.json({
    ok: true,
    configured: { apiUrlSet: configured, tenantIdSet: Boolean(tcConfig().tenantId) },
    engine,
    detail: configured ? null : NOT_CONFIGURED_DETAIL,
  });
});

async function proxy(res, path) {
  if (!tcConfigured()) {
    return res.status(503).json({ ok: false, error: 'NOT_CONFIGURED', detail: NOT_CONFIGURED_DETAIL });
  }
  try {
    const { status, ok, data } = await tcFetch(path);
    return res.status(ok ? 200 : status).json(data ?? { ok: false, error: 'TOPCONNECT_EMPTY_RESPONSE' });
  } catch (error) {
    return res.status(502).json({ ok: false, error: 'TOPCONNECT_UNREACHABLE', detail: String(error?.message || error) });
  }
}

router.get('/top-connect/city/profile', staffGate, (req, res) => proxy(res, '/api/v1/city/profile'));
router.get('/top-connect/city/announcements', staffGate, (req, res) => proxy(res, '/api/v1/city/announcements'));
router.get('/top-connect/city/events', staffGate, (req, res) => proxy(res, '/api/v1/city/events'));
router.get('/top-connect/businesses', staffGate, (req, res) => proxy(res, '/api/v1/businesses'));
router.get('/top-connect/service-requests', staffGate, (req, res) => proxy(res, '/api/v1/service-requests'));

export default router;
