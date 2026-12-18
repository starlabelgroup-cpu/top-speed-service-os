import { Router } from 'express';
import { SHOPS_DIRECTORY, SHOPS_AREA } from '../data/shopsDirectory.js';

/**
 * Appliance Express — Shops & Stores directory (Area 155, the Owner
 * 2026-12-18 02:31-02:32 EST, decision: BOTH — connect all shops to
 * the existing Appliance Plus store AND create Appliance Express by
 * Top Speed Appliances; expansions: all apps, all websites, all
 * platforms, all landing pages and city pages).
 *
 *   GET /appliance-express/health     — liveness + counts.
 *   GET /appliance-express            — the full directory: the two
 *                                       anchor stores (Appliance Plus +
 *                                       Appliance Express) and every
 *                                       connected shop, with categories
 *                                       and honest statuses.
 *   GET /appliance-express/shops/:id  — one directory entry.
 *
 * Public reads, like the Fly Book register reads. This router is
 * mounted at the shared /api/v1 prefix and deliberately carries NO
 * unscoped router.use gate (the 2026-11-17 incident rule). This is a
 * directory, not a records store: no shop data, orders or payments
 * live here — checkout stays wherever it already lives, and Book OS
 * stays the single authority for bookings.
 */
const router = Router();

router.get('/appliance-express/health', (req, res) => res.json({
  data: {
    status: 'ok',
    system: 'appliance-express',
    area: SHOPS_AREA,
    anchorStores: SHOPS_DIRECTORY.counts.anchorStores,
    connectedShops: SHOPS_DIRECTORY.counts.connectedShops,
    shopsWithLiveInventory: SHOPS_DIRECTORY.counts.shopsWithLiveInventory,
    partnerShopsLive: SHOPS_DIRECTORY.counts.partnerShopsLive,
    hubLocationsOpen: SHOPS_DIRECTORY.counts.hubLocationsOpen,
  },
}));

router.get('/appliance-express', (req, res) => res.json({ data: SHOPS_DIRECTORY }));

router.get('/appliance-express/shops/:id', (req, res) => {
  const entry = [...SHOPS_DIRECTORY.stores, ...SHOPS_DIRECTORY.shops]
    .find((s) => s.id === req.params.id);
  if (!entry) {
    return res.status(404).json({ error: 'Shop not found in the Appliance Express directory', code: 'SHOP_NOT_FOUND' });
  }
  return res.json({ data: entry });
});

export default router;
