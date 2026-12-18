/**
 * Display-layer owner-name mask (Owner directive, 2026-12-18): the
 * owner's personal name never displays on any platform screen.
 * Historical records (approval log, task ledger, rule book) keep their
 * factual content untouched in their data modules; anything RENDERED
 * from those records passes through this mask first, so displays use
 * manager role titles (the Owner / the Master) instead of the name.
 */
export function maskOwnerName(value) {
  if (typeof value === 'string') {
    let t = value;
    t = t.replace(/Ramone Williams/g, 'the Owner');
    t = t.replace(/Ramone's/g, "the Owner's");
    t = t.replace(/Ramone\u2019s/g, 'the Owner\u2019s');
    t = t.replace(/Ramone/g, 'the Owner');
    t = t.replace(/(?<![A-Z_])RAMONE(?![A-Z_])/g, 'THE OWNER');
    t = t.replace(/([.!?]\s+)the Owner/g, '$1The Owner');
    return t;
  }
  if (Array.isArray(value)) return value.map(maskOwnerName);
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) out[k] = maskOwnerName(v);
    return out;
  }
  return value;
}
