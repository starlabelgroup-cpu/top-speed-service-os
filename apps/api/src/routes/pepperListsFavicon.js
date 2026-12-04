/**
 * Pepper Lists favicons — serves the real mascot-tile bytes for the
 * pepperlists.com host rewrites in apps/web/vercel.json. The web tree
 * cannot carry binary icons (the GitHub write path is text-only), so
 * the bytes live in assets/pepperListsFavicons.js and are proxied
 * same-host: /pepper-lists-site/favicon.ico, favicon-192.png,
 * favicon-512.png, apple-touch-icon.png and the root /favicon.ico on
 * pepperlists.com all land here. (Deployment re-trigger 2026-12-03.)
 */
import { Router } from 'express';
import {
  FAVICON_ICO,
  FAVICON_192_PNG,
  FAVICON_512_PNG,
  APPLE_TOUCH_ICON_PNG,
} from '../assets/pepperListsFavicons.js';

const router = Router();

const FILES = {
  'favicon.ico': { bytes: FAVICON_ICO, type: 'image/x-icon' },
  'favicon-192.png': { bytes: FAVICON_192_PNG, type: 'image/png' },
  'favicon-512.png': { bytes: FAVICON_512_PNG, type: 'image/png' },
  'apple-touch-icon.png': { bytes: APPLE_TOUCH_ICON_PNG, type: 'image/png' },
};

router.get('/pepper-lists/favicon/:name', (req, res) => {
  const file = FILES[req.params.name];
  if (!file) return res.status(404).json({ error: 'not_found' });
  res.setHeader('Content-Type', file.type);
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  return res.send(file.bytes);
});

export default router;
