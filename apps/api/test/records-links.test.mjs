// Database / API records links (Ramone 2026-12-14): module cards link
// to their database/API records, honest gated. Staff map payload
// carries records; the PUBLIC portal projection must never carry them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SYSTEM_MAP_AREAS, AREA_RECORDS, systemMapPayload, portalDirectoryPayload } from '../src/data/systemMap.js';

test('records links cover mapped areas with honest gate labels', () => {
  const ids = new Set(SYSTEM_MAP_AREAS.map((a) => a.id));
  let links = 0;
  for (const [areaId, recs] of Object.entries(AREA_RECORDS)) {
    assert.ok(ids.has(areaId), `unknown area ${areaId}`);
    assert.ok(recs.length >= 1);
    for (const r of recs) {
      links += 1;
      assert.match(r.url, /^https:\/\//);
      assert.ok(r.label.length > 3);
      assert.match(r.gate, /(401 signed out|public read \(200\)|not_configured \(503\))/, `${areaId} gate: ${r.gate}`);
    }
  }
  assert.ok(Object.keys(AREA_RECORDS).length >= 110, 'most module cards link to records');
  assert.ok(links >= 150);
});

test('staff payload carries records; public portal projection does not', () => {
  const staff = systemMapPayload();
  const withRecs = staff.groups.flatMap((g) => g.areas).filter((a) => a.records?.length);
  assert.ok(withRecs.length >= 110);
  const pub = JSON.stringify(portalDirectoryPayload());
  assert.ok(!pub.includes('"records"'), 'public directory must not expose records links');
  assert.ok(!pub.includes('/api/v1/bookings'), 'public directory must not expose staff endpoints');
});
