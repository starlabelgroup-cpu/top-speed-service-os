import { store } from '../data/store.js';
import { jobPosition } from './dispatchMap.js';
import { distanceMatrix, mapsEnabled } from './googleMaps.js';

/**
 * Track My Tech — the single source of truth for a booking's customer-
 * facing tracking state. The public track route, the signed-in
 * customer's "my jobs" view, and the staff tracking console all compute
 * from here so every surface tells the customer the same story.
 *
 * The 8 stages (the Owner's spec, 2026-11-10):
 *   0 Request received → 1 Appointment confirmed → 2 Technician assigned
 *   → 3 Technician en route → 4 Technician arrived → 5 Diagnosis in
 *   progress → 6 Estimate approved → 7 Repair completed
 * Stages 3–6 advance only from real technician job events recorded in
 * the Tech App (or a Service Setter acting in the console); the ETA is
 * the technician's own estimate, never generated.
 */
export const STAGE8_LABELS = [
  'Request received',
  'Appointment confirmed',
  'Technician assigned',
  'Technician en route',
  'Technician arrived',
  'Diagnosis in progress',
  'Estimate approved',
  'Repair completed',
];

const STAGE4_LABELS = [
  'Request received — a Service Setter is reviewing it',
  'Appointment confirmed',
  'Technician assigned',
  'Job completed',
];

export function providerById(providerId) {
  if (!providerId) return null;
  if (Array.isArray(store.providers)) {
    return store.providers.find((p) => p.id === providerId) || null;
  }
  return store.providers?.get?.(providerId) || null;
}

export function activeAssignmentFor(bookingId) {
  return (
    [...store.dispatchAssignments.values()].find(
      (a) => a.bookingId === bookingId && (a.status === 'APPROVED' || a.status === 'ACCEPTED'),
    ) || null
  );
}

export function computeTracking(booking) {
  const activeAssignment = activeAssignmentFor(booking.id);
  const hasTech = Boolean(activeAssignment);
  // A SET appointment means the customer has a confirmed appointment, even
  // before dispatch moves the booking status (Owner directive 2026-11-30 —
  // the appointment and the tracker were disconnected; see PEPPER-TASKS).
  const apptSet = booking.appointment?.status === 'SET';
  let stage = 0;
  if (booking.status === 'COMPLETED') stage = 3;
  else if (hasTech) stage = 2;
  else if (booking.status === 'CONFIRMED' || booking.status === 'MATCH_PENDING_APPROVAL' || apptSet) stage = 1;

  const history = Array.isArray(booking.history) ? booking.history : [];
  const hasEvent = (type) => history.some((e) => e.type === type);
  let stageIndex = 0;
  if (booking.status === 'CONFIRMED' || booking.status === 'MATCH_PENDING_APPROVAL' || apptSet) stageIndex = Math.max(stageIndex, 1);
  if (hasTech) stageIndex = Math.max(stageIndex, 2);
  if (hasEvent('TECH_EN_ROUTE')) stageIndex = Math.max(stageIndex, 3);
  if (hasEvent('TECH_ARRIVED')) stageIndex = Math.max(stageIndex, 4);
  if (hasEvent('DIAGNOSIS_STARTED')) stageIndex = Math.max(stageIndex, 5);
  if (hasEvent('ESTIMATE_APPROVED')) stageIndex = Math.max(stageIndex, 6);
  if (booking.status === 'COMPLETED') stageIndex = 7;

  let etaMinutes = null;
  if (stageIndex === 3) {
    const enRoute = [...history].reverse().find((e) => e.type === 'TECH_EN_ROUTE');
    etaMinutes = enRoute?.etaMinutes ?? enRoute?.details?.etaMinutes ?? activeAssignment?.etaMinutes ?? null;
  }

  // Live GPS: exposed ONLY while the technician is en route (stage 3)
  // and only when their device has actually reported a position. A stale
  // fix is flagged, never hidden or faked.
  let technicianLocation = null;
  if (
    activeAssignment &&
    stageIndex === 3 &&
    activeAssignment.lastLat != null &&
    activeAssignment.lastLng != null &&
    activeAssignment.lastLocationAt
  ) {
    const ageSeconds = Math.max(
      0,
      Math.round((Date.now() - new Date(activeAssignment.lastLocationAt).getTime()) / 1000),
    );
    technicianLocation = {
      lat: activeAssignment.lastLat,
      lng: activeAssignment.lastLng,
      updatedAt: activeAssignment.lastLocationAt,
      ageSeconds,
      stale: ageSeconds > 600,
    };
  }

  let technician = { assigned: false, name: null, firstName: null, photoAvailable: false };
  if (activeAssignment) {
    const provider = providerById(activeAssignment.providerId);
    // "On My Way" (A3, 2026-11-20): the en-route tap snapshots the
    // tech's first name — and their real profile photo, when they have
    // one — onto the TECH_EN_ROUTE event. The tracking views show the
    // name, and the photo through the token/auth-gated photo routes;
    // no snapshot = no name/photo shown, never a placeholder.
    const enRouteEvents = history.filter((e) => e.type === 'TECH_EN_ROUTE');
    const named = [...enRouteEvents].reverse().find((e) => e.techFirstName);
    const withPhoto = [...enRouteEvents].reverse().find((e) => e.techPhotoDataUrl);
    technician = {
      assigned: true,
      name: provider?.businessName || 'Your Top Speed technician',
      firstName: named?.techFirstName || null,
      photoAvailable: Boolean(withPhoto),
    };
  }

  return {
    reference: booking.referenceCode,
    status: booking.status,
    stage,
    stageLabel: STAGE4_LABELS[stage],
    stages: STAGE4_LABELS,
    stageIndex,
    stageLabels: STAGE8_LABELS,
    stageLabel8: STAGE8_LABELS[stageIndex],
    journey: journeyOf(booking),
    technician,
    etaMinutes,
    technicianLocation,
    appliance: booking.appliance,
    city: booking.city,
    preferredWindow: booking.preferredWindow ?? null,
  };
}

/**
 * Two-visit journey (the Owner's spec, 2026-12-01) — the customer-facing
 * shape of a job: Visit 1 (booking day → en route → close by →
 * arriving → diagnostics), then either an onsite-repair finish or the
 * office parts flow (parts ordering → pickup/delivery → storage &
 * distribution → office confirmation → scheduling → dispatch) into
 * Visit 2 (15-minute call → en route → close by → arrival → repair
 * underway → job done). Every step state derives from the same real
 * booking history events and status the 8-stage engine above reads;
 * nothing here is generated. Step states: 'done' | 'now' | 'todo' |
 * 'skip' (a branch the job did not take).
 */
export function journeyOf(booking) {
  const history = Array.isArray(booking?.history) ? booking.history : [];
  const completed = booking?.status === 'COMPLETED';
  const apptSet = booking?.appointment?.status === 'SET';
  const confirmed =
    booking?.status === 'CONFIRMED' || booking?.status === 'MATCH_PENDING_APPROVAL' || apptSet;
  const idxOf = (type, from = 0) => history.findIndex((e, i) => i >= from && e.type === type);
  const has = (type, from = 0) => idxOf(type, from) !== -1;

  // The parts branch starts at the first awaiting-parts / PO event.
  let partsIdx = history.findIndex(
    (e) => e.type === 'JOB_AWAITING_PARTS' || e.type === 'PART_PURCHASE_ORDER_CREATED',
  );
  if (partsIdx === -1 && booking?.status === 'AWAITING_PARTS') partsIdx = Math.max(0, history.length - 1);
  const needsParts = partsIdx !== -1;
  const after = needsParts ? partsIdx + 1 : Number.POSITIVE_INFINITY;

  const v1EnRoute = has('TECH_EN_ROUTE');
  const v1Arrived = has('TECH_ARRIVED');
  const v1Diag = has('DIAGNOSIS_STARTED');
  const poCreated = has('PART_PURCHASE_ORDER_CREATED');
  const poReceived = has('PART_PURCHASE_ORDER_RECEIVED');
  const v2Appt =
    needsParts &&
    (has('APPOINTMENT_SET', after) || has('APPOINTMENT_RESCHEDULED', after) || has('APPOINTMENT_REMINDER', after));
  const v2EnRoute = needsParts && has('TECH_EN_ROUTE', after);
  const v2Arrived = needsParts && has('TECH_ARRIVED', after);
  const v2Work = needsParts && has('TECH_WORK_STARTED', after);

  // Sequential states: the first unfinished step of a live run reads
  // 'now', finished steps 'done', the rest 'todo'.
  const seq = (flags) => {
    let nowUsed = false;
    return flags.map((done) => {
      if (done) return 'done';
      if (!nowUsed) { nowUsed = true; return 'now'; }
      return 'todo';
    });
  };
  const zip = (labels, states) => labels.map((label, i) => ({ label, state: states[i] }));

  const visit1 = zip(
    ['Booking day', 'En route', 'Close by', 'Arriving', 'Diagnostics', 'Parts ordering or onsite repair'],
    seq([confirmed, v1EnRoute, v1Arrived, v1Arrived, v1Diag, needsParts || completed]),
  );
  const officeLabels = [
    'Parts ordering',
    'Parts pickup or delivery',
    'Parts storage & distribution',
    'Office confirmation to customer',
    'Scheduling',
    'Technician dispatch',
  ];
  const office = needsParts
    ? zip(officeLabels, seq([poCreated, poReceived, poReceived, v2Appt, v2Appt, v2EnRoute]))
    : zip(officeLabels, officeLabels.map(() => (completed ? 'skip' : 'todo')));
  const visit2Labels = ['15-minute call before', 'En route', 'Close by', 'Arrival', 'Repair underway', 'Job done'];
  const visit2 = needsParts
    ? zip(visit2Labels, seq([v2EnRoute, v2EnRoute, v2Arrived, v2Arrived, v2Work || completed, completed]))
    : zip(visit2Labels, visit2Labels.map(() => (completed ? 'skip' : 'todo')));

  // Visit 2 has no 'now' step until the office has scheduled it —
  // the 15-minute call is only next once the return visit exists.
  if (needsParts && !v2Appt && !v2EnRoute) {
    for (const s of visit2) if (s.state === 'now') s.state = 'todo';
  }

  // A completed job finished its whole taken path — show it done.
  if (completed) {
    for (const s of visit1) s.state = 'done';
    if (needsParts) {
      for (const s of office) s.state = 'done';
      for (const s of visit2) s.state = 'done';
    }
  }

  const phase = completed
    ? 'DONE'
    : v2EnRoute || v2Arrived || v2Appt
      ? 'VISIT_2'
      : needsParts
        ? 'OFFICE'
        : 'VISIT_1';
  return {
    phase,
    needsParts,
    outcome: needsParts ? 'PARTS' : completed ? 'ONSITE_REPAIR' : null,
    visit1,
    office,
    visit2,
  };
}

/**
 * Google Maps enrichment for Track My Tech (2026-11-23): when the
 * Maps server key is set AND the tracking state carries a live
 * technician position, attach a `map` block — the technician's real
 * GPS point, the job's pin (its Google-verified address when one
 * was geocoded at intake, otherwise the service-area center with
 * approximate: true, the same honesty the dispatch board uses), and
 * a drive-time ETA from the Distance Matrix adapter labeled
 * 'drive time (Google)'. The technician's OWN etaMinutes above is
 * never touched — the Google figure is a separate, labeled signal,
 * and when Google cannot answer the map ships without an eta
 * rather than an invented one. With no key set the tracking object
 * is returned untouched (no `map` key at all), so every tracking
 * payload stays byte-for-byte what it was.
 */
export async function enrichTrackingWithMap(booking, tracking) {
  if (!mapsEnabled() || !booking || !tracking || !tracking.technicianLocation) return tracking;
  const job = jobPosition(booking);
  if (!job) return tracking;
  const map = {
    technician: { lat: tracking.technicianLocation.lat, lng: tracking.technicianLocation.lng },
    job: {
      lat: job.lat,
      lng: job.lng,
      basis: job.basis,
      approximate: job.basis !== 'GOOGLE_GEOCODE',
    },
  };
  const legs = await distanceMatrix([map.technician], job);
  const leg = legs && legs[0];
  if (leg) {
    map.eta = {
      minutes: leg.durationMinutes,
      distanceMiles: leg.distanceMiles,
      label: 'drive time (Google)',
      source: 'GOOGLE_DISTANCE_MATRIX',
      jobApproximate: job.basis !== 'GOOGLE_GEOCODE',
    };
  }
  tracking.map = map;
  return tracking;
}

/**
 * Visit photo report (2026-11-20, recommendation C20) — the before /
 * during / after photos the technician attached to THIS job in the
 * Tech App, grouped for the customer. Derived from the same booking
 * history events the provider workspace reads (JOB_PHOTO_ADDED minus
 * JOB_PHOTO_REMOVED), so the customer sees exactly the photos of
 * record — nothing staged, nothing from another job. Powers the
 * per-visit photo reports Cleanout Vents plan customers (and every
 * other customer) get on the tracking page. Returns null when the job
 * has no photos, so surfaces render nothing rather than an empty
 * report shell.
 */
export function photoReportOf(booking) {
  const history = Array.isArray(booking?.history) ? booking.history : [];
  const byId = new Map();
  const removed = new Set();
  for (const event of history) {
    if (event.type === 'JOB_PHOTO_ADDED' && event.photo && event.photo.id) byId.set(event.photo.id, event.photo);
    if (event.type === 'JOB_PHOTO_REMOVED' && event.photoId) removed.add(event.photoId);
  }
  const photos = [...byId.values()].filter((photo) => !removed.has(photo.id));
  if (!photos.length) return null;
  const pick = (category) =>
    photos
      .filter((p) => p.category === category)
      .map((p) => ({ id: p.id, dataUrl: p.dataUrl, caption: p.caption || null, at: p.at || null }));
  return {
    before: pick('BEFORE'),
    during: pick('DURING'),
    after: pick('AFTER'),
    total: photos.length,
  };
}

/**
 * The tech photo snapshotted on the most recent TECH_EN_ROUTE event
 * that carries one (A3). Returns { mime, bytes } or null — the photo
 * routes 404 on null so a job without a real tech photo never serves
 * a placeholder or a broken image.
 */
export function techPhotoFor(booking) {
  const history = Array.isArray(booking?.history) ? booking.history : [];
  const event = [...history].reverse().find((e) => e.type === 'TECH_EN_ROUTE' && e.techPhotoDataUrl);
  if (!event) return null;
  const match = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=\s]+)$/.exec(String(event.techPhotoDataUrl));
  if (!match) return null;
  const bytes = Buffer.from(match[2].replace(/\s+/g, ''), 'base64');
  if (!bytes.length) return null;
  return { mime: match[1] === 'image/jpg' ? 'image/jpeg' : match[1], bytes };
}
