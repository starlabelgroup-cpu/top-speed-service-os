/**
 * Flyer uploads + staff overlay register (PT-726, Owner directive
 * 2026-12-19: "download and print and share options also add upload
 * and delete and edit options").
 *
 * Runtime register, held in memory like the Speed Print port:
 * - UPLOADS: flyer pieces staff uploaded (image + fields). They join
 *   Flyer Search and the print sheet immediately.
 * - OVERLAY: staff edits to database pieces — name/hook overrides
 *   and hide (soft delete). The campaign database file itself is
 *   never rewritten by a request; hiding is reversible (restore).
 *
 * Honest state: this register resets on redeploy. Uploads that must
 * live permanently get promoted into data/flyerCampaigns.js by
 * Pepper as a curated build — the consoles say so.
 */
export const FLYER_UPLOADS = [];
export const FLYER_OVERLAY = new Map();
let seq = 0;

export function addUpload(piece) {
  seq += 1;
  const record = { id: 'UPL-' + String(seq).padStart(3, '0'), ...piece };
  FLYER_UPLOADS.push(record);
  return record;
}
export function getUpload(id) {
  return FLYER_UPLOADS.find((u) => u.id === id) || null;
}
export function updateUpload(id, patch) {
  const u = getUpload(id);
  if (!u) return null;
  for (const k of ['name', 'hook', 'door', 'play', 'service', 'city', 'audience']) {
    if (typeof patch[k] === 'string' && patch[k].trim()) u[k] = patch[k].trim();
  }
  return u;
}
export function removeUpload(id) {
  const i = FLYER_UPLOADS.findIndex((u) => u.id === id);
  if (i === -1) return false;
  FLYER_UPLOADS.splice(i, 1);
  return true;
}
export function setOverlay(id, patch) {
  const cur = FLYER_OVERLAY.get(id) || {};
  const next = { ...cur };
  if (typeof patch.name === 'string' && patch.name.trim()) next.name = patch.name.trim();
  if (typeof patch.hook === 'string' && patch.hook.trim()) next.hook = patch.hook.trim();
  if (typeof patch.hidden === 'boolean') next.hidden = patch.hidden;
  FLYER_OVERLAY.set(id, next);
  return next;
}
export function applyOverlay(piece) {
  const o = FLYER_OVERLAY.get(piece.id);
  if (!o) return piece;
  return { ...piece, ...(o.name ? { name: o.name } : {}), ...(o.hook ? { hook: o.hook } : {}), staffEdited: true };
}
export function isHidden(id) {
  const o = FLYER_OVERLAY.get(id);
  return !!(o && o.hidden);
}
