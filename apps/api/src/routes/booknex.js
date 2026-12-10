// BookNex routes (PT-430). Read-only staff architecture/admin layer
// over BookPOS. Per-route gates only: this router mounts at the
// shared /api/v1 prefix, so no unscoped auth middleware is used.

import { Router } from 'express';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { BOOKPOS_FLEET_ROLES, bookposActorOf } from '../services/bookpos.js';
import { booknexArchitecture, booknexConsole, booknexOverview } from '../services/booknex.js';

const router = Router();
const staffGate = [authenticate, requireCompany, requireRole(...BOOKPOS_FLEET_ROLES)];

function wrap(handler) {
  return async (req, res, next) => {
    try {
      return res.json({ data: await handler(req) });
    } catch (error) {
      return next(error);
    }
  };
}

router.get('/booknex/console', staffGate, wrap((req) => booknexConsole(bookposActorOf(req.user))));
router.get('/booknex/overview', staffGate, wrap(() => booknexOverview()));
router.get('/booknex/architecture', staffGate, wrap(() => booknexArchitecture()));

export default router;
