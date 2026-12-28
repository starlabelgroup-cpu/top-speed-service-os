/**
 * Nearby Local -> Service OS inbound receiver — PRODUCTION DELIVERABLE
 * (PT-829). This file is the Service OS side of the bridge, written for
 * the flagship API (apps/api/src/routes/nearbyReceiver.js). Pushed to
 * the flagship 2026-12-28 on the Owner's word ("push to flagship").
 * Mounted at /api/v1 in server.js with a path-scoped raw-body parser
 * ahead of the global JSON parser. Remaining owner steps: set NEARBY_BRIDGE_SECRET in the API environment, and set
 * INTEGRATION_SERVICE_OS_BRIDGE_URL on the Nearby side to
 * https://top-speed-service-os.vercel.app/api/v1/nearby/events.
 *
 * Contract (mirrors the drilled reference receiver): HMAC-SHA256 hex
 * over the raw body in x-nearby-signature; dedupe by x-nearby-event-id;
 * events land through appendEvent on the durable platform feed as
 * 'nearby.service_request.approved' / 'nearby.feed.published' — a human
 * approved them on the Nearby side before they were sent (house rule).
 *
 * server.js additions (2 lines, additive):
 *   import nearbyReceiverRouter from './routes/nearbyReceiver.js';
 *   app.use('/api/v1', nearbyReceiverRouter);
 * The router needs the RAW body for signature verification, so it
 * parses its own path-scoped raw body before the global JSON parser —
 * mount order: register this router's path parser in server.js ahead
 * of the global parser, exactly like the photo routes.
 */
import { Router } from 'express';
import crypto from 'node:crypto';
import { appendEvent } from '../data/store.js';

const router = Router();
const seen = new Set();

function verify(raw, signature, secret) {
  if (!secret || !signature) return false;
  const expected = crypto.createHmac('sha256', secret).update(raw).digest('hex');
  return signature.length === expected.length && crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
}

router.post('/nearby/events', (req, res) => {
  const secret = process.env.NEARBY_BRIDGE_SECRET;
  if (!secret) return res.status(503).json({ error: 'BRIDGE_NOT_CONFIGURED' });
  const raw = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : (typeof req.body === 'string' ? req.body : JSON.stringify(req.body || {}));
  if (!verify(raw, req.get('x-nearby-signature') || '', secret)) return res.status(401).json({ error: 'INVALID_SIGNATURE' });
  const body = Buffer.isBuffer(req.body) ? JSON.parse(raw) : (typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {}));
  const eventId = req.get('x-nearby-event-id') || body.eventId || '';
  if (eventId && seen.has(eventId)) return res.status(200).json({ duplicate: true });
  if (eventId) seen.add(eventId);
  appendEvent(body.event || 'nearby.feed.published', {
    source: 'nearby-local', actor: 'nearby-bridge', entityType: 'nearby-feed-event', entityId: body.feedEventId || null,
    details: { kind: body.kind, category: body.category, city: body.city, action: body.action, tenantId: body.tenantId },
  }).then(() => res.status(202).json({ received: true }))
    .catch(() => res.status(500).json({ error: 'FEED_WRITE_FAILED' }));
});

export default router;
