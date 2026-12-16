// Ad Share core — Codex reference logic ported exactly: campaign selection,
// publisher agreements, format separation, click redirect via opaque token,
// impression deduplication, budget accounting. Pure functions, unit-tested.
export function urlOk(s) {
  try { const u = new URL(String(s)); return u.protocol === 'https:' && !!u.hostname && !u.username && !u.password; }
  catch { return false; }
}
export function selectAd(store, placementId, now, rand = Math.random) {
  const p = store.placements.get(placementId);
  if (!p || !p.active) return null;
  const eligible = [...store.campaigns.values()].filter((a) =>
    a.format === p.format && a.active && a.start <= now && a.end > now && a.spent < a.budget &&
    (!p.blocked || p.blocked !== a.category) &&
    (!a.publisher_target || a.publisher_target === p.publisher) &&
    store.agreements.get(p.publisher + '|' + a.advertiser)?.active);
  if (!eligible.length) return null;
  return eligible[Math.floor(rand() * eligible.length)];
}
export function validateCampaign(x) {
  if (!urlOk(x.destination)) return 'destination must be https';
  if (!['text','display','video'].includes(x.format)) return 'format must be text, display or video';
  if (x.format === 'text' ? !!x.media : !urlOk(x.media)) return 'FlyStream text carries no media; PulseStream display/video media must be https';
  if (!(x.budget >= x.cost && x.cost > 0)) return 'budget must be >= cost > 0 (integer microdollars per impression)';
  if (!(x.end > x.start)) return 'end must be after start';
  return null;
}
export function recordImpression(store, token, now) {
  const d = store.deliveries.get(token);
  if (!d || d.expires < now) return { status: 400, error: 'invalid token' };
  const a = store.campaigns.get(d.campaign);
  if (a.spent + a.cost > a.budget) return { status: 409, error: 'budget exhausted' };
  const key = token + '|impression';
  if (store.events.has(key)) return { status: 200, recorded: false };
  store.events.set(key, { token, kind: 'impression', created: now });
  a.spent += a.cost;
  return { status: 200, recorded: true };
}
export function recordClick(store, token, now) {
  const d = store.deliveries.get(token);
  if (!d || d.expires < now) return null;
  const a = store.campaigns.get(d.campaign);
  if (!a || !urlOk(a.destination)) return null;
  const key = token + '|click';
  if (!store.events.has(key)) store.events.set(key, { token, kind: 'click', created: now });
  return a.destination;
}
export function newStore(foundingPlacements = []) {
  const store = { publishers: new Map(), placements: new Map(), agreements: new Map(), campaigns: new Map(), deliveries: new Map(), events: new Map() };
  store.publishers.set('topspeed', { id: 'topspeed', name: 'Top Speed Service OS / Appliance Network (founding)' });
  for (const p of foundingPlacements) store.placements.set(p.id, { ...p, blocked: '', active: 1 });
  return store;
}
