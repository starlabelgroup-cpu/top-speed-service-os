import { Router } from 'express';
import { z } from 'zod';
import { addBookingEvent, appendEvent, createId, store } from '../data/store.js';
import { persistBooking } from '../db/bookingsRepo.js';
import {
  persistPart,
  persistPartUsage,
  persistPurchaseOrder,
  persistSupplier,
} from '../db/partsRepo.js';
import { authenticate, requireCompany, requireRole } from '../middleware/auth.js';
import { STAFF_ROLES } from '../config/security.js';
import { emitReport } from '../services/managementReports.js';
import { distributorStatus } from '../data/distributors.js';
import { plusSelectPriceBook } from '../services/plusSelect.js';

/**
 * Parts Supply OS — suppliers, parts inventory, purchase orders and
 * per-job parts usage. Operations data: every route is staff-gated.
 * Stock moves only through three doors: adjust-stock (manual, with a
 * reason on the event), PO receive (adds line quantities), and usage
 * (removes for a job, refuses to go negative). Inventory starts empty;
 * suppliers include owner-registered partnership vendor distributors
 * (vendorType PARTNER_DISTRIBUTOR — see src/data/partsPartners.js),
 * which staff can also flag on any supplier they create here.
 */
const router = Router();
const staff = [authenticate, requireCompany, requireRole(...STAFF_ROLES)];

const now = () => new Date().toISOString();

function partView(part) {
  const supplier = part.supplierId ? store.suppliers.find((s) => s.id === part.supplierId) : null;
  return {
    ...part,
    supplierName: supplier ? supplier.name : null,
    lowStock: part.stockOnHand <= part.reorderPoint,
  };
}

/**
 * Low-stock alert (D10, 2026-11-20): when a stock door takes a part
 * from above its reorder point to at/below it, the crossing is filed
 * as a Parts Supply department report — the same report stream the
 * Pepper console and management boards read — so staff see the alert
 * without opening this console. One alert per part per day (the
 * eventKey dedupes); a part already low does not re-alert on every
 * further decrement.
 */
function lowStockAlertIfCrossed(part, wasLow, source) {
  if (wasLow || part.stockOnHand > part.reorderPoint) return;
  emitReport({
    department: 'parts',
    type: 'LOW_STOCK',
    title: `Low stock: ${part.sku} — ${part.name} (${part.stockOnHand} on hand, reorder at ${part.reorderPoint})`,
    detail: { partId: part.id, sku: part.sku, stockOnHand: part.stockOnHand, reorderPoint: part.reorderPoint },
    source,
    reference: part.sku,
    eventKey: `low-stock:${part.id}:${new Date().toISOString().slice(0, 10)}`,
  });
}

function poView(po) {
  const supplier = store.suppliers.find((s) => s.id === po.supplierId);
  return {
    ...po,
    supplierName: supplier ? supplier.name : null,
    lines: po.lines.map((line) => {
      const part = store.parts.find((p) => p.id === line.partId);
      return { ...line, sku: part ? part.sku : null, partName: part ? part.name : null };
    }),
  };
}

/* ------------------------------- Suppliers ------------------------------ */

const supplierSchema = z.object({
  name: z.string().trim().min(2).max(120),
  contact: z.string().trim().max(120).optional(),
  phone: z.string().trim().max(30).optional(),
  email: z.string().email().optional(),
  terms: z.string().trim().max(200).optional(),
  vendorType: z.enum(['STANDARD', 'PARTNER_DISTRIBUTOR']).optional(),
  active: z.boolean().optional(),
});

router.get('/parts/suppliers', ...staff, (req, res) => {
  return res.json({ data: [...store.suppliers].reverse() });
});

router.post('/parts/suppliers', ...staff, async (req, res) => {
  const parsed = supplierSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid supplier', details: parsed.error.flatten() });
  }
  const t = now();
  const supplier = {
    id: createId(),
    name: parsed.data.name,
    contact: parsed.data.contact || null,
    phone: parsed.data.phone || null,
    email: parsed.data.email || null,
    terms: parsed.data.terms || null,
    vendorType: parsed.data.vendorType || 'STANDARD',
    active: parsed.data.active !== false,
    createdAt: t,
    updatedAt: t,
  };
  store.suppliers.push(supplier);
  await persistSupplier(supplier);
  return res.status(201).json({ data: supplier });
});

/* --------------------------------- Parts -------------------------------- */

const partCreateSchema = z.object({
  sku: z.string().trim().min(1).max(60),
  name: z.string().trim().min(2).max(160),
  category: z.string().trim().min(2).max(80),
  brand: z.string().trim().max(80).optional(),
  unitCostCents: z.number().int().min(0).max(100000000),
  sellPriceCents: z.number().int().min(0).max(100000000).optional(),
  stockOnHand: z.number().int().min(0).max(1000000).optional(),
  reorderPoint: z.number().int().min(0).max(1000000).optional(),
  supplierId: z.string().uuid().optional(),
  location: z.string().trim().max(80).optional(),
});

const partUpdateSchema = partCreateSchema.partial().extend({
  active: z.boolean().optional(),
});

router.get('/parts/parts', ...staff, (req, res) => {
  return res.json({ data: [...store.parts].reverse().map(partView) });
});

router.post('/parts/parts', ...staff, async (req, res) => {
  const parsed = partCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid part', details: parsed.error.flatten() });
  }
  if (store.parts.some((p) => p.sku.toLowerCase() === parsed.data.sku.toLowerCase())) {
    return res.status(409).json({ error: `SKU ${parsed.data.sku} already exists` });
  }
  if (parsed.data.supplierId && !store.suppliers.some((s) => s.id === parsed.data.supplierId)) {
    return res.status(422).json({ error: 'supplierId does not match a supplier' });
  }
  const t = now();
  const part = {
    id: createId(),
    sku: parsed.data.sku,
    name: parsed.data.name,
    category: parsed.data.category,
    brand: parsed.data.brand || null,
    unitCostCents: parsed.data.unitCostCents,
    sellPriceCents: parsed.data.sellPriceCents ?? null,
    stockOnHand: parsed.data.stockOnHand || 0,
    reorderPoint: parsed.data.reorderPoint || 0,
    supplierId: parsed.data.supplierId || null,
    location: parsed.data.location || null,
    active: true,
    createdAt: t,
    updatedAt: t,
  };
  store.parts.push(part);
  await persistPart(part);
  return res.status(201).json({ data: partView(part) });
});

router.patch('/parts/parts/:id', ...staff, async (req, res) => {
  const part = store.parts.find((p) => p.id === req.params.id);
  if (!part) return res.status(404).json({ error: 'Part not found' });
  const parsed = partUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid part update', details: parsed.error.flatten() });
  }
  if (parsed.data.sku && store.parts.some((p) => p.id !== part.id && p.sku.toLowerCase() === parsed.data.sku.toLowerCase())) {
    return res.status(409).json({ error: `SKU ${parsed.data.sku} already exists` });
  }
  if (parsed.data.supplierId && !store.suppliers.some((s) => s.id === parsed.data.supplierId)) {
    return res.status(422).json({ error: 'supplierId does not match a supplier' });
  }
  Object.assign(part, parsed.data, { updatedAt: now() });
  await persistPart(part);
  return res.json({ data: partView(part) });
});

const adjustSchema = z.object({
  delta: z.number().int().refine((v) => v !== 0, { message: 'delta must be non-zero' }),
  reason: z.string().trim().max(300).optional(),
});

router.post('/parts/parts/:id/adjust-stock', ...staff, async (req, res) => {
  const part = store.parts.find((p) => p.id === req.params.id);
  if (!part) return res.status(404).json({ error: 'Part not found' });
  const parsed = adjustSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid stock adjustment', details: parsed.error.flatten() });
  }
  const next = part.stockOnHand + parsed.data.delta;
  if (next < 0) {
    return res.status(422).json({ error: `Adjustment would take stock below zero (${part.stockOnHand} on hand)` });
  }
  const wasLow = part.stockOnHand <= part.reorderPoint;
  part.stockOnHand = next;
  part.updatedAt = now();
  await persistPart(part);
  lowStockAlertIfCrossed(part, wasLow, 'parts-adjust');
  return res.json({ data: partView(part), reason: parsed.data.reason || null });
});

/* ---------------------------- Purchase orders --------------------------- */

const poCreateSchema = z.object({
  supplierId: z.string().uuid(),
  status: z.enum(['DRAFT', 'ORDERED']).optional(),
  notes: z.string().trim().max(500).optional(),
  lines: z.array(z.object({
    partId: z.string().uuid(),
    qty: z.number().int().min(1).max(100000),
    unitCostCents: z.number().int().min(0).max(100000000).optional(),
  })).min(1).max(100),
});

function nextPoReference() {
  return `PS-PO-${String(store.purchaseOrders.length + 1).padStart(4, '0')}`;
}

router.get('/parts/purchase-orders', ...staff, (req, res) => {
  return res.json({ data: [...store.purchaseOrders].reverse().map(poView) });
});

router.post('/parts/purchase-orders', ...staff, async (req, res) => {
  const parsed = poCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid purchase order', details: parsed.error.flatten() });
  }
  if (!store.suppliers.some((s) => s.id === parsed.data.supplierId)) {
    return res.status(422).json({ error: 'supplierId does not match a supplier' });
  }
  const lines = [];
  for (const line of parsed.data.lines) {
    const part = store.parts.find((p) => p.id === line.partId);
    if (!part) return res.status(422).json({ error: `partId ${line.partId} not found` });
    lines.push({
      partId: line.partId,
      qty: line.qty,
      unitCostCents: line.unitCostCents ?? part.unitCostCents,
    });
  }
  const t = now();
  const status = parsed.data.status || 'DRAFT';
  const po = {
    id: createId(),
    reference: nextPoReference(),
    supplierId: parsed.data.supplierId,
    status,
    totalCents: lines.reduce((sum, line) => sum + line.qty * line.unitCostCents, 0),
    notes: parsed.data.notes || null,
    orderedAt: status === 'ORDERED' ? t : null,
    receivedAt: null,
    createdBy: req.user?.id || null,
    lines,
    createdAt: t,
    updatedAt: t,
  };
  store.purchaseOrders.push(po);
  await persistPurchaseOrder(po);
  emitReport({
    department: 'parts',
    type: 'PART_PURCHASE_ORDER_CREATED',
    title: `Parts purchase order ${po.reference} created`,
    detail: { purchaseOrderId: po.id, reference: po.reference, supplierId: po.supplierId, status: po.status, totalCents: po.totalCents, lineCount: po.lines.length, createdBy: po.createdBy },
    source: 'parts-console',
    reference: po.reference,
    eventKey: `purchase-order:${po.id}:created:report`,
  });
  return res.status(201).json({ data: poView(po) });
});

router.post('/parts/purchase-orders/:id/receive', ...staff, async (req, res) => {
  const po = store.purchaseOrders.find((p) => p.id === req.params.id);
  if (!po) return res.status(404).json({ error: 'Purchase order not found' });
  if (po.status === 'RECEIVED') return res.status(409).json({ error: 'Purchase order already received' });
  if (po.status === 'CANCELLED') return res.status(409).json({ error: 'Purchase order is cancelled' });
  const t = now();
  for (const line of po.lines) {
    const part = store.parts.find((p) => p.id === line.partId);
    if (part) {
      part.stockOnHand += line.qty;
      part.updatedAt = t;
      await persistPart(part);
    }
  }
  po.status = 'RECEIVED';
  po.receivedAt = t;
  po.updatedAt = t;
  await persistPurchaseOrder(po);
  emitReport({
    department: 'parts',
    type: 'PART_PURCHASE_ORDER_RECEIVED',
    title: `Parts purchase order ${po.reference} received`,
    detail: { purchaseOrderId: po.id, reference: po.reference, supplierId: po.supplierId, totalCents: po.totalCents, receivedAt: po.receivedAt },
    source: 'parts-console',
    reference: po.reference,
    eventKey: `purchase-order:${po.id}:received:report`,
  });
  return res.json({ data: poView(po) });
});

/* --------------------------------- Usage -------------------------------- */

const usageSchema = z.object({
  bookingReference: z.string().trim().min(2).max(60),
  partId: z.string().uuid(),
  qty: z.number().int().min(1).max(100000),
});

router.get('/parts/usage', ...staff, (req, res) => {
  const data = [...store.partUsages].reverse().slice(0, 200).map((usage) => {
    const part = store.parts.find((p) => p.id === usage.partId);
    return { ...usage, sku: part ? part.sku : null, partName: part ? part.name : null };
  });
  return res.json({ data });
});

router.post('/parts/usage', ...staff, async (req, res) => {
  const parsed = usageSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid usage record', details: parsed.error.flatten() });
  }
  const part = store.parts.find((p) => p.id === parsed.data.partId);
  if (!part) return res.status(404).json({ error: 'Part not found' });
  if (part.stockOnHand < parsed.data.qty) {
    return res.status(422).json({
      error: `Not enough stock for ${part.sku}: ${part.stockOnHand} on hand, ${parsed.data.qty} requested`,
    });
  }
  const usage = {
    id: createId(),
    bookingReference: parsed.data.bookingReference,
    partId: part.id,
    qty: parsed.data.qty,
    unitCostCents: part.unitCostCents,
    recordedBy: req.user?.id || null,
    createdAt: now(),
  };
  const wasLow = part.stockOnHand <= part.reorderPoint;
  part.stockOnHand -= parsed.data.qty;
  part.updatedAt = usage.createdAt;
  store.partUsages.push(usage);
  await persistPartUsage(usage);
  await persistPart(part);
  lowStockAlertIfCrossed(part, wasLow, 'parts-usage');
  return res.status(201).json({ data: usage });
});

/* ------------------- Tech orders (Appliance Plug Pro) ------------------
 * Every parts order a tech places in Field Pro (Appliance Plug Pro) is
 * recorded on its booking (PLUG_ORDER_CREATED / PLUG_ORDER_STATUS events,
 * persisted with the booking in the Service OS database). This is the
 * management-side view of that same record inside Parts Supply OS — one
 * source of truth, no second copy. Filter with ?status= to work the
 * queue (e.g. ?status=SENT_TO_PARTS_SUPPLY_OS for orders techs sent in).
 */
function plugOrdersOf(booking) {
  const byId = new Map();
  for (const event of booking.history || []) {
    if (event.type === 'PLUG_ORDER_CREATED' && event.order && event.order.id) {
      byId.set(event.order.id, { ...event.order });
    }
    if (event.type === 'PLUG_ORDER_STATUS' && event.orderId && byId.has(event.orderId)) {
      const order = byId.get(event.orderId);
      order.status = event.status;
      order.updatedAt = event.at || order.updatedAt;
    }
  }
  return [...byId.values()];
}

router.get('/parts/tech-orders', ...staff, (req, res) => {
  const status = String(req.query.status || '').trim();
  const bookings = store.bookings instanceof Map ? [...store.bookings.values()] : store.bookings || [];
  const orders = [];
  for (const booking of bookings) {
    for (const order of plugOrdersOf(booking)) {
      if (status && order.status !== status) continue;
      orders.push({ ...order, bookingId: booking.id, bookingReference: booking.referenceCode || null });
    }
  }
  orders.sort((x, y) => String(y.createdAt).localeCompare(String(x.createdAt)));
  return res.json({ data: orders });
});

/* Management quick-order (2026-11-25): staff work the tech-order queue
 * from Parts Supply OS — when management has placed the order with the
 * distributor (the manual process), they advance the SAME booking
 * record the tech sees: SENT_TO_PARTS_SUPPLY_OS → ORDERED → RECEIVED.
 * One flow, one record; the step order is enforced exactly like the
 * tech-side route, and the event is stamped confirmedBy MANAGEMENT. */
const PLUG_ORDER_FLOW = ['DRAFT', 'SENT_TO_PARTS_SUPPLY_OS', 'ORDERED', 'RECEIVED'];
const techOrderStatusSchema = z.object({ status: z.enum(PLUG_ORDER_FLOW) });

router.post('/parts/tech-orders/:bookingId/:orderId/status', ...staff, async (req, res) => {
  const parsed = techOrderStatusSchema.safeParse(req.body || {});
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid order status', details: parsed.error.flatten() });
  }
  const bookings = store.bookings instanceof Map ? [...store.bookings.values()] : store.bookings || [];
  const booking = bookings.find((b) => b.id === req.params.bookingId);
  if (!booking) return res.status(404).json({ error: 'Booking not found' });
  const order = plugOrdersOf(booking).find((o) => o.id === req.params.orderId);
  if (!order) return res.status(404).json({ error: 'Parts order not found' });
  const next = PLUG_ORDER_FLOW[PLUG_ORDER_FLOW.indexOf(order.status) + 1];
  if (parsed.data.status !== next) {
    return res.status(409).json({
      error: next
        ? `Order is ${order.status}; the next step is ${next}`
        : `Order is ${order.status} — the flow is complete`,
    });
  }
  addBookingEvent(booking, 'PLUG_ORDER_STATUS', req.user.email, {
    orderId: order.id,
    status: parsed.data.status,
    confirmedBy: 'MANAGEMENT',
  });
  booking.updatedAt = now();
  await persistBooking(booking);
  await appendEvent('PLUG_ORDER_STATUS', {
    source: 'PARTS_SUPPLY_OS',
    actor: req.user.email,
    entityType: 'BOOKING',
    entityId: booking.id,
    referenceCode: booking.referenceCode,
    details: { orderId: order.id, status: parsed.data.status },
  });
  return res.json({
    data: { ...order, status: parsed.data.status, bookingId: booking.id, bookingReference: booking.referenceCode || null },
  });
});

/* ------------------------------ Low stock ------------------------------- */

router.get('/parts/low-stock', ...staff, (req, res) => {
  const data = store.parts
    .filter((p) => p.active && p.stockOnHand <= p.reorderPoint)
    .map(partView);
  return res.json({ data });
});

/* -------------------- Reorder list (D10, 2026-11-20) -------------------
 * The company shelf's reorder list: every active part at or below its
 * reorder point, tied to the jobs that consumed it — usage in the
 * last 30 / 90 days, the most recent consuming jobs, and a suggested
 * reorder quantity whose formula is stated on the row (restock to the
 * reorder point plus the last 30 days of job usage). A suggestion
 * computed from real usage only; staff place the actual PO.
 */
router.get('/parts/reorder-list', ...staff, (req, res) => {
  const nowMs = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;
  const rows = [];
  for (const part of store.parts) {
    if (!part.active || part.stockOnHand > part.reorderPoint) continue;
    const usages = store.partUsages
      .filter((u) => u.partId === part.id)
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    const usedIn = (days) =>
      usages
        .filter((u) => nowMs - new Date(u.createdAt).getTime() < days * dayMs)
        .reduce((sum, u) => sum + u.qty, 0);
    const usedLast30Days = usedIn(30);
    rows.push({
      ...partView(part),
      deficit: Math.max(0, part.reorderPoint - part.stockOnHand),
      usedLast30Days,
      usedLast90Days: usedIn(90),
      lastUsedAt: usages.length ? usages[0].createdAt : null,
      recentJobs: usages.slice(0, 5).map((u) => ({
        bookingReference: u.bookingReference,
        qty: u.qty,
        at: u.createdAt,
      })),
      suggestedReorderQty: Math.max(0, part.reorderPoint + usedLast30Days - part.stockOnHand),
      suggestedBasis: 'Restock to the reorder point plus the last 30 days of job usage',
    });
  }
  rows.sort((a, b) => b.deficit - a.deficit || b.usedLast30Days - a.usedLast30Days);
  return res.json({ data: rows, generatedAt: new Date().toISOString() });
});

/* ------------------------------- Summary -------------------------------- */

export function partsSummary() {
  const activeParts = store.parts.filter((p) => p.active);
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const monthMs = monthStart.getTime();
  const usageThisMonth = store.partUsages.filter((u) => new Date(u.createdAt).getTime() >= monthMs);
  const openPOs = store.purchaseOrders.filter((po) => po.status === 'DRAFT' || po.status === 'ORDERED');
  return {
    suppliers: store.suppliers.filter((s) => s.active).length,
    parts: activeParts.length,
    inventoryUnits: activeParts.reduce((sum, p) => sum + p.stockOnHand, 0),
    inventoryValueCents: activeParts.reduce((sum, p) => sum + p.stockOnHand * p.unitCostCents, 0),
    lowStockCount: activeParts.filter((p) => p.stockOnHand <= p.reorderPoint).length,
    openPurchaseOrders: openPOs.length,
    openPurchaseOrdersCents: openPOs.reduce((sum, po) => sum + po.totalCents, 0),
    partsCostThisMonthCents: usageThisMonth.reduce((sum, u) => sum + u.qty * u.unitCostCents, 0),
    usageRecords: store.partUsages.length,
  };
}

/* Distributor connections (2026-11-25): honest per-distributor state
 * for Marcone / Encompass / Parts Town — account state, integration
 * state, and the next step. Booleans only; never account numbers. */
router.get('/parts/distributors', ...staff, (req, res) => {
  return res.json({ data: { distributors: distributorStatus() } });
});

router.get('/parts/summary', ...staff, (req, res) => {
  return res.json({ data: partsSummary() });
});

/* Plus Select published price book (PT-381): Parts Supply OS reads
 * the ONE published book that Plus Select maintains — per-part
 * chosen-source cost, sell price, and every distributor's published
 * price/availability. SpeedStock Pro Parts and Appliance Plus Parts
 * Supply read the same book; there is no second copy. Updates stage
 * and publish in Plus Select (/plus-select), never here. */
router.get('/parts/price-book', ...staff, async (req, res, next) => {
  try {
    return res.json({ data: await plusSelectPriceBook() });
  } catch (error) {
    return next(error);
  }
});

export default router;
