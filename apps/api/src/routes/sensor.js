// ─── Ignition Sensor routes (PT-380) ────────────────────────────────
// Staff-gated port of the Top Speed 360 Super Pack prototype's
// implemented core (readings + status) into the Service OS sensor
// namespace. Per-route gate arrays ONLY — this router mounts at the
// shared /api/v1 prefix, so an unscoped router.use auth would wall
// every router mounted after it (house rule). Every route here is
// staff-only: there is NO public endpoint in this slice. Telemetry is
// simulated / staff-entered — no real device is paired, and device
// authentication is future work (PT-380 flag F3), so ingestion is a
// staff action, not a device callback.
import { Router } from 'express';
import { z } from 'zod';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import {
  ingestSensorReading,
  listSensorDevices,
  listSensorReadings,
  registerSensorDevice,
  sensorConsole,
  sensorRegistryData,
  sensorStatus,
  superpackRegistryData,
} from '../services/sensor.js';
import { SENSOR_TYPE_CODES } from '../data/sensorRegistry.js';

const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function handleServiceError(error, res, next) {
  if (error?.status) {
    return res.status(error.status).json({
      error: error.message,
      ...(error.code ? { code: error.code } : {}),
      ...(error.validation ? { validation: error.validation } : {}),
    });
  }
  return next(error);
}

function fail(status, code, message) {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  return err;
}

function actorIdOf(req) {
  const id = req.user?.id;
  return id && UUID_RE.test(id) ? id : null;
}

function deviceKeyOf(req) {
  const key = typeof req.query.device === 'string' ? req.query.device.trim() : '';
  if (!key) throw fail(400, 'DEVICE_REQUIRED', 'device query parameter is required');
  return key;
}

const deviceCreateSchema = z.object({
  deviceKey: z.string().trim().min(1).max(80),
  name: z.string().trim().min(1).max(200),
  kind: z.enum(SENSOR_TYPE_CODES).optional(),
  equipmentRef: z.string().trim().max(100).optional().nullable(),
});

const readingCreateSchema = z.object({
  deviceKey: z.string().trim().min(1).max(80),
  fahrenheit: z.number(),
  sequence: z.number().int().min(0).optional().nullable(),
  doorOpen: z.boolean().optional().nullable(),
  leakDetected: z.boolean().optional().nullable(),
  batteryPct: z.number().int().min(0).max(100).optional().nullable(),
  quality: z.string().trim().min(1).max(40).optional().nullable(),
  recordedAt: z.string().trim().max(40).optional().nullable(),
});

// ─── Console overview ───────────────────────────────────────────────

router.get('/sensor/console', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await sensorConsole() });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// ─── Devices ────────────────────────────────────────────────────────

router.get('/sensor/devices', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await listSensorDevices() });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.post('/sensor/devices', ...staffGate, async (req, res, next) => {
  try {
    const parsed = deviceCreateSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_DEVICE', 'Invalid sensor device');
    const result = await registerSensorDevice(parsed.data, actorIdOf(req));
    return res.status(201).json({ data: result });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// ─── Telemetry (simulated / staff-entered) ──────────────────────────

router.post('/sensor/readings', ...staffGate, async (req, res, next) => {
  try {
    const parsed = readingCreateSchema.safeParse(req.body || {});
    if (!parsed.success) throw fail(400, 'INVALID_READING', 'Invalid reading');
    const result = await ingestSensorReading(parsed.data);
    return res.status(result.duplicate ? 200 : 201).json({ data: result });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.get('/sensor/readings', ...staffGate, async (req, res, next) => {
  try {
    const limitRaw = Number.parseInt(req.query.limit, 10);
    const limit = Number.isInteger(limitRaw) ? limitRaw : 30;
    res.json({ data: await listSensorReadings(deviceKeyOf(req), limit) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.get('/sensor/status', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: await sensorStatus(deviceKeyOf(req)) });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

// ─── Registry data ──────────────────────────────────────────────────

router.get('/sensor/sensor-registry', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: sensorRegistryData() });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

router.get('/sensor/registry', ...staffGate, async (req, res, next) => {
  try {
    res.json({ data: superpackRegistryData() });
  } catch (error) {
    return handleServiceError(error, res, next);
  }
});

export default router;
