import { Router } from 'express';
import { getCatalog } from '../services/salesOs.js';
import { buildSalesFeedXml } from '../services/salesFeedXml.js';

/**
 * Top Speed Appliances — commerce product feeds (2026-11-28, the Owner
 * directive: connect topspeedappliances.com to Google Merchant Center /
 * Google Shopping and Facebook Commerce / Marketplace).
 *
 * Public by design: Google and Meta fetch feeds with crawlers, so these
 * routes carry NO auth — and they only ever expose the public catalog
 * (Sales OS products with status ACTIVE, the same set the storefront
 * shows). The catalog launches empty by the Owner's honesty rule; the feed
 * fills itself the moment staff enter the first real product.
 *
 * Mounted on the shared /api/v1 prefix with no router.use() middleware
 * (the 2026-11-17 shared-prefix auth rule): every route lives under
 * this router's own /sales-os/feeds subpath.
 */
const router = Router();

async function sendFeed(req, res, next) {
  try {
    const catalog = await getCatalog({ limit: 200 });
    const xml = buildSalesFeedXml(catalog.products);
    res.set('Content-Type', 'application/xml; charset=utf-8');
    res.set('Cache-Control', 'public, max-age=3600');
    res.send(xml);
  } catch (error) {
    next(error);
  }
}

// Google Merchant Center / Google Shopping feed.
router.get('/sales-os/feeds/google.xml', sendFeed);
// Meta Commerce Manager (Facebook Shop + Marketplace) feed — same
// Google-format RSS, which Meta accepts for scheduled catalog fetches.
router.get('/sales-os/feeds/meta.xml', sendFeed);

export default router;
