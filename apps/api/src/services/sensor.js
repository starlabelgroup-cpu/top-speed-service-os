// ─── Ignition Sensor service (PT-380, 2026-12-08) ───────────────────
// The Top Speed 360 Super Pack prototype's implemented core, ported
// faithfully from its server.py into the Service OS — the extracted
// tree was read as reference and never run. What the prototype
// implements, and what this service ports:
//  - a readings store with validated simulated temperature input
//    (finite, −40..150 °F — the prototype's exact bounds);
//  - the assessment rule (the prototype's `evaluate`), ported
//    line-for-line below;
//  - a status read: latest readings + the assessment.
// Standing honesty rules for this module:
//  - Telemetry is SIMULATED / staff-entered only. No real device is
//    paired or connected, there is no device-authentication model
//    yet, and every production route is staff-gated (PT-380 flag F3).
//  - The assessment is a DEMONSTRATION rule (spec §7: "This is a demo
//    rule, not food safety guidance or diagnosis"). The spec's
//    experimental score is not a failure probability and no
//    predictive model is built or claimed (PT-380 flag F4).
//  - The §10 subscription/hardware prices are PROPOSED data, used in
//    no computation (PT-380 flag F2).

import { sensorRepo } from '../db/sensorRepo.js';
import {
  SENSOR_ALERT_SCALE,
  SENSOR_CONSOLES,
  SENSOR_DEMO_RULE,
  SENSOR_PROPOSED_PRICING,
  SENSOR_STATE_NOTE,
  SENSOR_TYPE_CODES,
  SENSOR_TYPES,
} from '../data/sensorRegistry.js';
import {
  SUPERPACK_GROUPS,
  SUPERPACK_REGISTRY,
  SUPERPACK_REGISTRY_NOTE,
  SUPERPACK_REGISTRY_STATUS,
} from '../data/superpackRegistry.js';

export const SENSOR_NOTE = SENSOR_STATE_NOTE;

function fail(status, code, message, extra) {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  if (extra) Object.assign(err, extra);
  return err;
}

function isBoundedString(value, min, max) {
  return typeof value === 'string' && value.trim().length >= min && value.trim().length <= max;
}

// ─── The assessment rule — ported from the prototype's evaluate() ───
// Prototype semantics (server.py), preserved exactly:
//   rows are newest-first;
//   no rows                                   → unknown
//   newest reading older than 900 s           → offline
//   ≥3 readings inside the 900 s window, the
//   newest three all above 40 °F, spanning
//   at least 120 s                            → warning
//   otherwise                                 → monitoring
// Readings here carry valueF + recordedAtMs; `nowMs` is injectable so
// the prototype's four rule tests port deterministically.

const STATE_COLORS = {
  unknown: 'gray',
  offline: 'gray',
  monitoring: 'green',
  warning: 'yellow',
};

export function evaluateSensorAssessment(readings, nowMs = Date.now()) {
  const rows = Array.isArray(readings) ? readings : [];
  const staleMs = SENSOR_DEMO_RULE.staleSeconds * 1000;
  const windowMs = SENSOR_DEMO_RULE.windowSeconds * 1000;
  if (rows.length === 0) {
    return { state: 'unknown', color: STATE_COLORS.unknown, reason: 'No readings' };
  }
  if (nowMs - rows[0].recordedAtMs > staleMs) {
    return { state: 'offline', color: STATE_COLORS.offline, reason: 'Reading older than 15 minutes' };
  }
  const recent = rows.filter((r) => nowMs - r.recordedAtMs <= windowMs);
  if (
    recent.length >= SENSOR_DEMO_RULE.elevatedCount
    && recent.slice(0, 3).every((r) => r.valueF > SENSOR_DEMO_RULE.thresholdF)
    && recent[0].recordedAtMs - recent[2].recordedAtMs >= SENSOR_DEMO_RULE.minSpanSeconds * 1000
  ) {
    return {
      state: 'warning',
      color: STATE_COLORS.warning,
      reason: 'Three elevated readings spanning at least two minutes; inspect conditions, not a diagnosis',
    };
  }
  return {
    state: 'monitoring',
    color: STATE_COLORS.monitoring,
    reason: 'Insufficient evidence for sustained-temperature alert',
  };
}

// ─── Devices ────────────────────────────────────────────────────────

const DEVICE_KEY_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/;

export function validateSensorDeviceInput(input) {
  const errors = [];
  if (!isBoundedString(input?.deviceKey, 1, 80) || !DEVICE_KEY_RE.test(input.deviceKey.trim())) {
    errors.push('deviceKey must be 1..80 characters of letters, digits, dot, dash or underscore');
  }
  if (!isBoundedString(input?.name, 1, 200)) errors.push('name must be a string of 1..200 characters');
  if (input?.kind != null && !SENSOR_TYPE_CODES.includes(input.kind)) {
    errors.push(`kind must be one of: ${SENSOR_TYPE_CODES.join(', ')}`);
  }
  if (input?.equipmentRef != null && !isBoundedString(input.equipmentRef, 0, 100)) {
    errors.push('equipmentRef must be a string of at most 100 characters');
  }
  return { valid: errors.length === 0, errors };
}

export async function registerSensorDevice(input, createdById = null) {
  const validation = validateSensorDeviceInput(input);
  if (!validation.valid) throw fail(400, 'INVALID_DEVICE', 'Invalid sensor device', { validation });
  const deviceKey = input.deviceKey.trim();
  const existing = await sensorRepo.getDeviceByKey(deviceKey);
  if (existing) throw fail(409, 'DEVICE_KEY_TAKEN', 'A device with this deviceKey already exists');
  const device = await sensorRepo.createDevice({
    deviceKey,
    name: input.name.trim(),
    kind: input.kind ?? 'TEMP',
    equipmentRef: input.equipmentRef ?? null,
    simulated: true,
    createdById: createdById ?? null,
  });
  return { device, validation };
}

export async function listSensorDevices() {
  const devices = await sensorRepo.listDevices();
  return { devices, count: devices.length };
}

// ─── Readings ───────────────────────────────────────────────────────

export function validateSensorReadingInput(input) {
  const errors = [];
  if (!isBoundedString(input?.deviceKey, 1, 80)) errors.push('deviceKey must be a string of 1..80 characters');
  const v = input?.fahrenheit;
  if (typeof v !== 'number' || !Number.isFinite(v) || v < SENSOR_DEMO_RULE.readingBoundsF.min || v > SENSOR_DEMO_RULE.readingBoundsF.max) {
    errors.push(`fahrenheit must be a finite number between ${SENSOR_DEMO_RULE.readingBoundsF.min} and ${SENSOR_DEMO_RULE.readingBoundsF.max}`);
  }
  if (input?.sequence != null && (!Number.isInteger(input.sequence) || input.sequence < 0)) {
    errors.push('sequence must be a non-negative integer');
  }
  if (input?.batteryPct != null && (!Number.isInteger(input.batteryPct) || input.batteryPct < 0 || input.batteryPct > 100)) {
    errors.push('batteryPct must be an integer between 0 and 100');
  }
  if (input?.doorOpen != null && typeof input.doorOpen !== 'boolean') errors.push('doorOpen must be a boolean');
  if (input?.leakDetected != null && typeof input.leakDetected !== 'boolean') errors.push('leakDetected must be a boolean');
  if (input?.quality != null && !isBoundedString(input.quality, 1, 40)) {
    errors.push('quality must be a string of 1..40 characters');
  }
  if (input?.recordedAt != null && Number.isNaN(Date.parse(input.recordedAt))) {
    errors.push('recordedAt must be an ISO date string');
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Ingest one reading — the prototype's POST /api/readings, with the
 * production differences the spec's own build order requires: the
 * device must be registered (spec §6 device identity), and a reading
 * whose device + sequence already exists is a duplicate, returned as
 * such instead of being stored twice (spec §6: reject duplicate
 * data). Ingestion is staff-gated at the route — there is no device
 * authentication model yet (PT-380 flag F3).
 */
export async function ingestSensorReading(input) {
  const validation = validateSensorReadingInput(input);
  if (!validation.valid) throw fail(400, 'INVALID_READING', 'Invalid reading', { validation });
  const device = await sensorRepo.getDeviceByKey(input.deviceKey.trim());
  if (!device) throw fail(404, 'DEVICE_NOT_FOUND', 'No registered device with this deviceKey');
  const result = await sensorRepo.createReading({
    deviceId: device.id,
    sequence: input.sequence ?? null,
    valueF: input.fahrenheit,
    doorOpen: input.doorOpen ?? null,
    leakDetected: input.leakDetected ?? null,
    batteryPct: input.batteryPct ?? null,
    quality: input.quality ?? 'unverified',
    recordedAt: input.recordedAt ? new Date(input.recordedAt) : new Date(),
  });
  return { device, reading: result.reading, duplicate: result.duplicate, validation };
}

export async function listSensorReadings(deviceKey, limit = 30) {
  const device = await sensorRepo.getDeviceByKey(deviceKey);
  if (!device) throw fail(404, 'DEVICE_NOT_FOUND', 'No registered device with this deviceKey');
  const readings = await sensorRepo.listReadings(device.id, limit);
  return { device, readings, count: readings.length };
}

export async function sensorStatus(deviceKey, nowMs = Date.now()) {
  const device = await sensorRepo.getDeviceByKey(deviceKey);
  if (!device) throw fail(404, 'DEVICE_NOT_FOUND', 'No registered device with this deviceKey');
  const readings = await sensorRepo.listReadings(device.id, 30);
  const assessment = evaluateSensorAssessment(readings, nowMs);
  return { device, readings, assessment };
}

// ─── Registry data ──────────────────────────────────────────────────

export function sensorRegistryData() {
  return {
    status: 'MIXED',
    note: SENSOR_NOTE,
    consoles: SENSOR_CONSOLES,
    types: SENSOR_TYPES,
    alertScale: SENSOR_ALERT_SCALE,
    demoRule: SENSOR_DEMO_RULE,
    proposedPricing: SENSOR_PROPOSED_PRICING,
  };
}

export function superpackRegistryData() {
  return {
    status: SUPERPACK_REGISTRY_STATUS,
    note: SUPERPACK_REGISTRY_NOTE,
    count: SUPERPACK_REGISTRY.length,
    groups: SUPERPACK_GROUPS,
    entries: SUPERPACK_REGISTRY,
  };
}

// ─── Seed + console ─────────────────────────────────────────────────

export const SENSOR_DEMO_DEVICE_KEY = 'demo-fridge';

/**
 * Seed (PT-375 style, called from sensorConsole): when no sensor
 * device exists at all, register the prototype's own demo device —
 * deviceKey 'demo-fridge', watching the spec §8 example equipment
 * TS-APP-000001. Labeled simulated everywhere; it is a demonstration
 * device, not a paired appliance sensor.
 */
export async function seedSensorDemo() {
  const existing = await sensorRepo.listDevices();
  if (existing.length === 0) {
    await sensorRepo.createDevice({
      deviceKey: SENSOR_DEMO_DEVICE_KEY,
      name: 'Demo Refrigerator (simulated)',
      kind: 'TEMP',
      equipmentRef: 'TS-APP-000001',
      simulated: true,
      createdById: null,
    });
  }
}

export async function sensorConsole(nowMs = Date.now()) {
  await seedSensorDemo();
  const devices = await sensorRepo.listDevices();
  const withStatus = [];
  let totalReadings = 0;
  for (const device of devices) {
    const readings = await sensorRepo.listReadings(device.id, 30);
    totalReadings += await sensorRepo.countReadings(device.id);
    withStatus.push({
      device,
      latestReading: readings[0] ?? null,
      readings,
      assessment: evaluateSensorAssessment(readings, nowMs),
    });
  }
  return {
    generatedAt: new Date(nowMs).toISOString(),
    note: SENSOR_NOTE,
    summary: {
      devices: devices.length,
      readings: totalReadings,
      simulatedOnly: true,
      superpackRegistryCount: SUPERPACK_REGISTRY.length,
    },
    devices: withStatus,
    sensorRegistry: sensorRegistryData(),
    superpackRegistry: {
      status: SUPERPACK_REGISTRY_STATUS,
      note: SUPERPACK_REGISTRY_NOTE,
      count: SUPERPACK_REGISTRY.length,
      groups: SUPERPACK_GROUPS,
    },
  };
}
