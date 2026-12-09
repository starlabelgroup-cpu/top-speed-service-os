// ─── Top Speed Intelligence SDK source (PT-401, 2026-12-08) ──────
// The Codex 56 browser SDK (public/sdk.js of the reference package),
// ported with only the endpoint paths adjusted to this platform.
// Served verbatim by GET /api/v1/intelligence-hq/sdk.js.
//
// Semantics preserved from the starter, because they are the
// consent contract:
//  - a session id exists only after consent(true) creates it;
//  - track() sends nothing while consent is not granted
//    ({ accepted: false } without a network call);
//  - consent(false) tells the server to withdraw, which deletes
//    the session's anonymous events, then drops the session;
//  - sessions are in-memory per page instance — no cross-page or
//    cross-domain identity, no fingerprinting, ever.
// Sites must invoke consent(true) only after actual affirmative
// analytics consent, and must never send raw search terms, contact
// details or sensitive form fields — track() accepts only the typed
// fields (city, appliance, channel).

export const INTELLIGENCE_SDK_JS = `// Top Speed Intelligence 360 — browser SDK (consent-first).
// import { TopSpeedIntelligence } from '<api-base>/intelligence-hq/sdk.js';
// const sdk = new TopSpeedIntelligence({ endpoint: '<api-base>', property: 'TS-WEB-001' });
// Call sdk.consent(true) ONLY after affirmative analytics consent.
export class TopSpeedIntelligence {
  constructor({ endpoint, property }) {
    this.endpoint = String(endpoint || '').replace(/\\/$/, '');
    this.property = property;
    this.session = null;
    this.allowed = false;
  }
  async post(path, data) {
    const r = await fetch(this.endpoint + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ property: this.property, session: this.session, ...data }),
    });
    if (!r.ok) throw Error('Tracking request failed');
    return r.json();
  }
  async consent(allowed) {
    if (allowed && !this.session) this.session = crypto.randomUUID();
    if (!this.session) return;
    this.allowed = false;
    await this.post('/intelligence-hq/consent', { allowed });
    this.allowed = allowed;
    if (!allowed) this.session = null;
  }
  async track(type, { city, appliance, channel } = {}) {
    if (!this.allowed) return { accepted: false };
    return this.post('/intelligence-hq/events', { id: crypto.randomUUID(), type, city, appliance, channel });
  }
}
`;
