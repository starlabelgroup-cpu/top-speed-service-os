import { randomBytes } from 'node:crypto';
import { createId } from '../data/store.js';
import { DATABASE_ENABLED, db } from './client.js';

/**
 * Ignition Sensor repository (PT-380, 2026-12-08). Same dual-mode
 * discipline as flyRepo: Prisma when DATABASE_URL is set, an in-memory
 * fallback with identical shapes when it is not.
 *
 * Invariants enforced here:
 *  - sensorRef values are generated here ('SEN-' + 6 uppercase alnum)
 *    and are unique; deviceKey is unique (the telemetry API addresses
 *    devices by key — the Super Pack prototype's 'demo-fridge');
 *  - readings dedupe on device + sequence: when a sequence is given
 *    and already stored, createReading returns { duplicate: true }
 *    with the existing row instead of storing a second copy (spec §6:
 *    reject duplicate data). Readings without a sequence always store;
 *  - readings come back newest-first by recordedAt, each carrying
 *    recordedAtMs (epoch milliseconds) so the assessment rule in
 *    services/sensor.js runs identically in both modes.
 */

function iso(value) {
  if (value == null) return null;
  return value instanceof Date ? value.toISOString() : value;
}

function msOf(value) {
  if (value == null) return null;
  return value instanceof Date ? value.getTime() : new Date(value).getTime();
}

const REF_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
function makeRef(prefix) {
  const bytes = randomBytes(6);
  let out = prefix;
  for (let i = 0; i < 6; i += 1) out += REF_ALPHABET[bytes[i] % REF_ALPHABET.length];
  return out;
}

function deviceFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    sensorRef: row.sensorRef,
    deviceKey: row.deviceKey,
    name: row.name,
    kind: row.kind,
    equipmentRef: row.equipmentRef ?? null,
    simulated: row.simulated === true,
    createdById: row.createdById ?? null,
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
  };
}

function readingFromDb(row) {
  if (!row) return null;
  return {
    id: row.id,
    deviceId: row.deviceId,
    sequence: row.sequence ?? null,
    valueF: row.valueF,
    doorOpen: row.doorOpen ?? null,
    leakDetected: row.leakDetected ?? null,
    batteryPct: row.batteryPct ?? null,
    quality: row.quality ?? 'unverified',
    recordedAt: iso(row.recordedAt),
    recordedAtMs: msOf(row.recordedAt),
    createdAt: iso(row.createdAt),
  };
}

// ─── Prisma mode ──────────────────────────────────────────────────

const prismaRepo = {
  async createDevice(data) {
    const row = await db().sensorDevice.create({
      data: {
        sensorRef: makeRef('SEN-'),
        deviceKey: data.deviceKey,
        name: data.name,
        kind: data.kind ?? 'TEMP',
        equipmentRef: data.equipmentRef ?? null,
        simulated: data.simulated !== false,
        createdById: data.createdById ?? null,
      },
    });
    return deviceFromDb(row);
  },
  async getDeviceByKey(deviceKey) {
    return deviceFromDb(await db().sensorDevice.findUnique({ where: { deviceKey } }));
  },
  async listDevices() {
    const rows = await db().sensorDevice.findMany({ orderBy: { createdAt: 'asc' } });
    return rows.map(deviceFromDb);
  },
  async createReading(data) {
    if (data.sequence != null) {
      const existing = await db().sensorReading.findUnique({
        where: { deviceId_sequence: { deviceId: data.deviceId, sequence: data.sequence } },
      });
      if (existing) return { reading: readingFromDb(existing), duplicate: true };
    }
    try {
      const row = await db().sensorReading.create({
        data: {
          deviceId: data.deviceId,
          sequence: data.sequence ?? null,
          valueF: data.valueF,
          doorOpen: data.doorOpen ?? null,
          leakDetected: data.leakDetected ?? null,
          batteryPct: data.batteryPct ?? null,
          quality: data.quality ?? 'unverified',
          recordedAt: data.recordedAt instanceof Date ? data.recordedAt : new Date(data.recordedAt),
        },
      });
      return { reading: readingFromDb(row), duplicate: false };
    } catch (error) {
      if (error?.code === 'P2002' && data.sequence != null) {
        const existing = await db().sensorReading.findUnique({
          where: { deviceId_sequence: { deviceId: data.deviceId, sequence: data.sequence } },
        });
        return { reading: readingFromDb(existing), duplicate: true };
      }
      throw error;
    }
  },
  async listReadings(deviceId, limit = 30) {
    const rows = await db().sensorReading.findMany({
      where: { deviceId },
      orderBy: { recordedAt: 'desc' },
      take: Math.max(1, Math.min(200, limit)),
    });
    return rows.map(readingFromDb);
  },
  async countReadings(deviceId) {
    return db().sensorReading.count({ where: deviceId ? { deviceId } : {} });
  },
};

// ─── In-memory mode ─────────────────────────────────────────────────

const memory = {
  devices: [],
  readings: [],
};

const memoryRepo = {
  async createDevice(data) {
    const now = new Date().toISOString();
    const device = {
      id: createId(),
      sensorRef: makeRef('SEN-'),
      deviceKey: data.deviceKey,
      name: data.name,
      kind: data.kind ?? 'TEMP',
      equipmentRef: data.equipmentRef ?? null,
      simulated: data.simulated !== false,
      createdById: data.createdById ?? null,
      createdAt: now,
      updatedAt: now,
    };
    memory.devices.push(device);
    return { ...device };
  },
  async getDeviceByKey(deviceKey) {
    const device = memory.devices.find((d) => d.deviceKey === deviceKey);
    return device ? { ...device } : null;
  },
  async listDevices() {
    return memory.devices.map((d) => ({ ...d }));
  },
  async createReading(data) {
    if (data.sequence != null) {
      const existing = memory.readings.find(
        (r) => r.deviceId === data.deviceId && r.sequence === data.sequence,
      );
      if (existing) return { reading: { ...existing }, duplicate: true };
    }
    const recorded = data.recordedAt instanceof Date ? data.recordedAt : new Date(data.recordedAt);
    const reading = {
      id: createId(),
      deviceId: data.deviceId,
      sequence: data.sequence ?? null,
      valueF: data.valueF,
      doorOpen: data.doorOpen ?? null,
      leakDetected: data.leakDetected ?? null,
      batteryPct: data.batteryPct ?? null,
      quality: data.quality ?? 'unverified',
      recordedAt: recorded.toISOString(),
      recordedAtMs: recorded.getTime(),
      createdAt: new Date().toISOString(),
    };
    memory.readings.push(reading);
    return { reading: { ...reading }, duplicate: false };
  },
  async listReadings(deviceId, limit = 30) {
    return memory.readings
      .filter((r) => r.deviceId === deviceId)
      .sort((a, b) => b.recordedAtMs - a.recordedAtMs)
      .slice(0, Math.max(1, Math.min(200, limit)))
      .map((r) => ({ ...r }));
  },
  async countReadings(deviceId) {
    if (!deviceId) return memory.readings.length;
    return memory.readings.filter((r) => r.deviceId === deviceId).length;
  },
};

export const sensorRepo = DATABASE_ENABLED ? prismaRepo : memoryRepo;
