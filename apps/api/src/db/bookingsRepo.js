import { DATABASE_ENABLED, db } from './client.js';
import { store } from '../data/store.js';
import { normalizePublishedCityName } from '../config/serviceAreas.js';
import { hydrateCrmNotes } from './crmRepo.js';
import { hydrateInboxMessages } from './inboxRepo.js';
import { hydrateBookingMessages } from './bookingMessagesRepo.js';
import { hydrateMessageThreads } from './messageThreadsRepo.js';
import { hydrateChatSessions } from './chatsRepo.js';
import { attributionFromColumns, attributionToColumns } from '../services/attribution.js';
import { hydrateFlywheel } from './flywheelRepo.js';
import { hydrateVideoRequests } from './videoRepo.js';
import { hydrateCallRecordings } from './callRecordingsRepo.js';
import { hydratePayments } from './paymentsRepo.js';
import { hydrateConnections } from './connectionsRepo.js';
import { hydrateAppliances } from './appliancesRepo.js';
import { hydrateApplianceConnections } from './applianceConnectionsRepo.js';
import { hydratePushSubscriptions } from './pushSubscriptionsRepo.js';
import { hydrateBanners } from './bannersRepo.js';
import { hydrateTrackingTokens } from './trackingRepo.js';
import { hydrateMarketingOs } from './marketingOsRepo.js';
import { hydrateParts } from './partsRepo.js';
import { hydrateTechPackage } from './techPackageRepo.js';
import { hydrateFinance } from './financeRepo.js';
import { hydrateNotificationSettings } from './notificationsRepo.js';
import { hydrateReferrals } from './referralsRepo.js';
import { hydrateGoogleAccounts } from './googleAccountsRepo.js';
import { hydrateMedia } from './mediaOsRepo.js';
import { hydrateAdCampaigns } from './adStudioRepo.js';
import { hydrateDepartmentReports } from './managementReportsRepo.js';
import { hydrateAcademyCompletions } from './academyRepo.js';
import { NETWORK_PARTNER_COMPANIES, NETWORK_PARTNER_PROVIDERS } from '../data/networkPartners.js';

/**
 * Bookings persistence for the Service OS (database mode).
 *
 * The API's services work on rich in-memory booking objects (embedded
 * customer, dispatch state, appointment, event history). This repository is
 * the bridge to PostgreSQL:
 *
 *  - hydrateStore() loads providers, customers, bookings, and dispatch
 *    assignments from the database into the working store at startup, in
 *    exactly the shapes the services already use.
 *  - persist*() write-through upserts are called by the mutating routes so
 *    every create / match / approve / complete / appointment change lands
 *    in the database before the response goes out.
 *
 * The relational core (Customer, ServiceRequest status + fee,
 * DispatchAssignment) is stored in real columns and tables; the booking's
 * history, dispatch state, and appointment ride in JSON columns on
 * ServiceRequest (see the booking_working_state migration).
 *
 * Every function is a no-op when DATABASE_URL is not set (skeleton mode).
 */

const FEE_TO_ENUM = {
  collected_at_booking: 'COLLECTED_AT_BOOKING',
  not_collected: 'NOT_COLLECTED',
  refunded: 'REFUNDED',
};
const FEE_FROM_ENUM = Object.fromEntries(Object.entries(FEE_TO_ENUM).map(([k, v]) => [v, k]));

function num(value) {
  if (value === null || value === undefined) return value;
  return typeof value === 'number' ? value : Number(value);
}

function customerToRow(record) {
  return {
    id: record.id,
    companyId: record.companyId,
    userId: record.userId ?? null,
    source: record.source ?? null,
    referredByCode: record.referredByCode ?? null,
    name: record.name,
    phone: record.phone ?? '',
    email: record.email ?? null,
    address: record.address ?? null,
    city: record.city ?? '',
    zip: record.zip ?? '',
    crmFlag: record.crmFlag ?? null,
    marketingOptOutAt: record.marketingOptOutAt ? new Date(record.marketingOptOutAt) : null,
    marketingOptOutSource: record.marketingOptOutSource ?? null,
  };
}

function customerFromRow(row) {
  return {
    id: row.id,
    companyId: row.companyId,
    userId: row.userId ?? undefined,
    source: row.source ?? undefined,
    referredByCode: row.referredByCode ?? undefined,
    name: row.name,
    phone: row.phone,
    email: row.email ?? undefined,
    address: row.address ?? undefined,
    city: row.city,
    zip: row.zip,
    crmFlag: row.crmFlag ?? undefined,
    marketingOptOutAt: row.marketingOptOutAt
      ? (row.marketingOptOutAt?.toISOString?.() ?? row.marketingOptOutAt)
      : undefined,
    marketingOptOutSource: row.marketingOptOutSource ?? undefined,
    createdAt: row.createdAt?.toISOString?.() ?? row.createdAt,
  };
}

function bookingToRow(booking) {
  return {
    id: booking.id,
    companyId: booking.companyId,
    customerId: booking.customerId,
    city: booking.city,
    zip: booking.zip,
    appliance: booking.appliance,
    issue: booking.issue,
    preferredWindow: booking.preferredWindow ?? null,
    preferredDate: booking.preferredDate ?? null,
    referenceCode: booking.referenceCode ?? null,
    source: booking.source ?? 'WEBSITE',
    ...attributionToColumns(booking.attribution),
    referralCode: booking.referralCode ?? null,
    referredByCustomerId: booking.referredByCustomerId ?? null,
    area: booking.area ?? null,
    areaStatus: booking.areaStatus ?? 'IN_AREA',
    serviceAddress: booking.serviceAddress ?? null,
    geoCity: booking.geoCity ?? null,
    geoTier: booking.geoTier ?? null,
    geoLat: booking.geoLat ?? null,
    geoLng: booking.geoLng ?? null,
    geoPlaceId: booking.geoPlaceId ?? null,
    geoSource: booking.geoSource ?? null,
    history: booking.history ?? [],
    dispatch: booking.dispatch ?? null,
    appointment: booking.appointment ?? null,
    completedAt: booking.completedAt ? new Date(booking.completedAt) : null,
    completedBy: booking.completedBy ?? null,
    status: booking.status,
    diagnosticFee: booking.diagnosticFee ?? 99,
    diagnosticFeeCreditedTowardRepair: booking.diagnosticFeeCreditedTowardRepair ?? true,
    feeStatus: FEE_TO_ENUM[booking.feeStatus] ?? 'COLLECTED_AT_BOOKING',
    priorityTier: booking.priorityTier ?? null,
  };
}

function bookingFromRow(row, customerRecord) {
  const attribution = attributionFromColumns(row);
  return {
    id: row.id,
    companyId: row.companyId,
    customerId: row.customerId,
    customer: customerRecord,
    referenceCode: row.referenceCode,
    source: row.source,
    ...(attribution ? { attribution } : {}),
    referralCode: row.referralCode ?? null,
    referredByCustomerId: row.referredByCustomerId ?? null,
    // Service Book area model: rows written before the area columns
    // existed carry no area — derive it from the city so every surface
    // (queue, board, capacity) sees one consistent area per booking.
    area: row.area ?? normalizePublishedCityName(row.city),
    areaStatus: row.areaStatus ?? (normalizePublishedCityName(row.city) ? 'IN_AREA' : 'OUT_OF_AREA'),
    serviceAddress: row.serviceAddress ?? null,
    // Book by Location: null on every booking made without the tap.
    geoCity: row.geoCity ?? null,
    geoTier: row.geoTier ?? null,
    geoLat: row.geoLat ?? null,
    geoLng: row.geoLng ?? null,
    // Google Maps enrichment: null unless the Maps geocode verified
    // the service address at intake (geoSource = 'GOOGLE_GEOCODE').
    geoPlaceId: row.geoPlaceId ?? null,
    geoSource: row.geoSource ?? null,
    city: row.city,
    zip: row.zip,
    appliance: row.appliance,
    issue: row.issue,
    preferredWindow: row.preferredWindow ?? null,
    preferredDate: row.preferredDate ?? null,
    diagnosticFee: num(row.diagnosticFee) ?? 99,
    diagnosticFeeCurrency: 'USD',
    diagnosticFeeCreditedTowardRepair: row.diagnosticFeeCreditedTowardRepair,
    feeStatus: FEE_FROM_ENUM[row.feeStatus] ?? 'collected_at_booking',
    // Service Setters priority tier: null when no setter has set one —
    // services/dispatchOps.priorityTierOf derives the display tier.
    priorityTier: row.priorityTier ?? null,
    status: row.status,
    dispatch: row.dispatch ?? { mode: 'HYBRID', stage: 'AWAITING_MATCH', candidateProviderIds: [], assignmentIds: [] },
    appointment: row.appointment ?? undefined,
    history: Array.isArray(row.history) ? row.history : [],
    completedAt: row.completedAt?.toISOString?.() ?? undefined,
    completedBy: row.completedBy ?? undefined,
    createdAt: row.createdAt?.toISOString?.() ?? row.createdAt,
    updatedAt: row.updatedAt?.toISOString?.() ?? row.updatedAt,
  };
}

function assignmentToRow(assignment) {
  return {
    id: assignment.id,
    companyId: assignment.companyId,
    serviceRequestId: assignment.bookingId,
    providerId: assignment.providerId,
    providerCompanyId: assignment.providerCompanyId ?? null,
    status: assignment.status,
    dispatchMode: assignment.dispatchMode ?? 'HYBRID',
    approvalRequired: assignment.approvalRequired ?? true,
    matchScore: assignment.matchScore ?? null,
    approvedByName: assignment.approvedBy ?? null,
    approvedAt: assignment.approvedAt ? new Date(assignment.approvedAt) : null,
    lastLat: assignment.lastLat ?? null,
    lastLng: assignment.lastLng ?? null,
    lastLocationAt: assignment.lastLocationAt ? new Date(assignment.lastLocationAt) : null,
  };
}

function assignmentFromRow(row) {
  return {
    id: row.id,
    companyId: row.companyId,
    bookingId: row.serviceRequestId,
    providerId: row.providerId,
    providerCompanyId: row.providerCompanyId ?? undefined,
    status: row.status,
    dispatchMode: row.dispatchMode,
    approvalRequired: row.approvalRequired,
    matchScore: row.matchScore ?? undefined,
    createdAt: row.createdAt?.toISOString?.() ?? row.createdAt,
    approvedBy: row.approvedByName ?? null,
    approvedAt: row.approvedAt?.toISOString?.() ?? null,
    lastLat: row.lastLat ?? undefined,
    lastLng: row.lastLng ?? undefined,
    lastLocationAt: row.lastLocationAt?.toISOString?.() ?? null,
  };
}

/**
 * Vendor partner businesses (data/networkPartners.js — Cleanout Vents
 * is the first) are create-only by id, at Prisma seed time and again
 * here at boot, so the partner is a real Company + Provider record on
 * every environment even if a seed run was skipped. A failure here
 * degrades to "partner not yet registered", never blocks hydration.
 */
async function ensureNetworkPartners(prisma) {
  for (const company of NETWORK_PARTNER_COMPANIES) {
    await prisma.company.upsert({ where: { id: company.id }, update: {}, create: company });
  }
  for (const provider of NETWORK_PARTNER_PROVIDERS) {
    await prisma.provider.upsert({ where: { id: provider.id }, update: {}, create: provider });
  }
}

/**
 * Persist a provider record's mutable profile fields (2026-11-19,
 * tech settings): business name, specialties, service cities, active
 * flag and the company-crew classification. Degrades like every other
 * persist here — a database hiccup never fails the request.
 */
export async function persistProvider(provider) {
  if (!DATABASE_ENABLED) return;
  try {
    const prisma = db();
    const data = {
      businessName: provider.businessName,
      specialties: provider.specialties || [],
      serviceCities: provider.serviceCities || [],
      active: provider.active !== false,
      companyCrew: provider.companyCrew === true,
    };
    await prisma.provider.upsert({
      where: { id: provider.id },
      update: data,
      create: {
        id: provider.id,
        companyId: provider.companyId,
        type: provider.type || 'INDEPENDENT_PROVIDER',
        ...data,
      },
    });
  } catch (error) {
    console.error('persistProvider failed (provider update degraded)', error?.message || error);
  }
}

export async function hydrateStore() {
  if (!DATABASE_ENABLED) return { skipped: true };
  const prisma = db();

  try {
    await ensureNetworkPartners(prisma);
  } catch (error) {
    console.error('ensureNetworkPartners failed (vendor partners degraded, platform continues)', error?.message || error);
  }

  const providerRows = await prisma.provider.findMany();
  store.providers.length = 0;
  for (const row of providerRows) {
    store.providers.push({
      id: row.id,
      companyId: row.companyId,
      businessName: row.businessName,
      type: row.type,
      specialties: row.specialties,
      serviceCities: row.serviceCities,
      rating: num(row.rating),
      active: row.active,
      // Two tech systems (2026-11-19): the company-crew flag, with the
      // canonical Field Team id as the fallback so the classification
      // holds even before the migration's data fix lands.
      companyCrew: row.companyCrew === true || row.id === '30000000-0000-4000-8000-000000000003',
      // Pro Tech registry (PT-259): division + field number ride the
      // mirror so dispatch ranking and the consoles can show them.
      division: row.division ?? null,
      fieldNumber: row.fieldNumber ?? null,
      territory: row.territory ?? null,
      level: row.level ?? null,
      endorsements: row.endorsements || [],
    });
  }

  const customerRows = await prisma.customer.findMany();
  const customersById = new Map();
  for (const row of customerRows) {
    const record = customerFromRow(row);
    customersById.set(record.id, record);
    store.customers.set(record.id, record);
  }

  const bookingRows = await prisma.serviceRequest.findMany();
  for (const row of bookingRows) {
    const booking = bookingFromRow(row, customersById.get(row.customerId));
    store.bookings.set(booking.id, booking);
  }

  const assignmentRows = await prisma.dispatchAssignment.findMany();
  for (const row of assignmentRows) {
    const assignment = assignmentFromRow(row);
    store.dispatchAssignments.set(assignment.id, assignment);
  }

  const flywheel = await hydrateFlywheel();
  const video = await hydrateVideoRequests();
  await hydrateCallRecordings();
  await hydratePayments();
  await hydrateConnections();
  await hydrateAppliances();
  await hydrateApplianceConnections();
  // Web Push subscriptions (2026-11-20): an add-on table — a missing
  // table mid-deploy degrades push to "no subscriptions", never the
  // platform hydration.
  try {
    await hydratePushSubscriptions();
  } catch (error) {
    console.error('hydratePushSubscriptions failed (push degraded, platform continues)', error?.message || error);
  }
  await hydrateBanners();
  await hydrateTrackingTokens();
  // Marketing OS is an add-on module: if its tables are ever unavailable
  // (e.g. mid-deploy before its migration lands), the rest of the
  // platform must still hydrate and serve. Degrade to an empty module.
  try {
    await hydrateMarketingOs();
  } catch (error) {
    console.error('hydrateMarketingOs failed (module degraded, platform continues)', error?.message || error);
  }
  // Parts Supply OS + QuickBooks finance are add-on modules too: a
  // missing table mid-deploy must degrade the module, never the platform.
  try {
    await hydrateParts();
  } catch (error) {
    console.error('hydrateParts failed (module degraded, platform continues)', error?.message || error);
  }
  try {
    await hydrateFinance();
  } catch (error) {
    console.error('hydrateFinance failed (module degraded, platform continues)', error?.message || error);
  }
  // Tech App dispatch package (properties, warranty claims, invoices)
  // is an add-on module too: degrade to empty, never block hydration.
  try {
    await hydrateTechPackage();
  } catch (error) {
    console.error('hydrateTechPackage failed (module degraded, platform continues)', error?.message || error);
  }
  // Notification settings are an add-on too: missing table mid-deploy
  // degrades to the ALL-ON defaults, never blocks hydration.
  try {
    await hydrateNotificationSettings();
  } catch (error) {
    console.error('hydrateNotificationSettings failed (defaults apply, platform continues)', error?.message || error);
  }
  // ApplianceReferral program is an add-on module too: a missing table
  // mid-deploy degrades to empty journeys/credits and default (unset)
  // settings, never blocks hydration.
  let referralProgram = { journeys: 0, credits: 0, settings: 0 };
  try {
    referralProgram = await hydrateReferrals();
  } catch (error) {
    console.error('hydrateReferrals failed (referral program degraded, platform continues)', error?.message || error);
  }
  // Top Speed CRM notes are an add-on too: a missing CrmNote table
  // mid-deploy degrades to an empty notes list, never blocks hydration.
  try {
    await hydrateCrmNotes();
  } catch (error) {
    console.error('hydrateCrmNotes failed (CRM notes degraded, platform continues)', error?.message || error);
  }
  // Speedy chat capture is an add-on too: a missing chat table
  // mid-deploy degrades to no transcripts, never blocks hydration.
  try {
    await hydrateChatSessions();
  } catch (error) {
    console.error('hydrateChatSessions failed (chat insights degraded, platform continues)', error?.message || error);
  }
  // The Book OS Inbox is an add-on too: a missing InboxMessage table
  // mid-deploy degrades to an empty inbox, never blocks hydration.
  try {
    await hydrateInboxMessages();
  } catch (error) {
    console.error('hydrateInboxMessages failed (inbox degraded, platform continues)', error?.message || error);
  }
  // Message-the-office threads are an add-on too: a missing
  // BookingMessage table mid-deploy degrades to empty threads,
  // never blocks hydration.
  try {
    await hydrateBookingMessages();
  } catch (error) {
    console.error('hydrateBookingMessages failed (office threads degraded, platform continues)', error?.message || error);
  }
  // Setter–customer message threads are an add-on too: a missing
  // MessageThread table mid-deploy degrades to no threads, never
  // blocks hydration.
  try {
    await hydrateMessageThreads();
  } catch (error) {
    console.error('hydrateMessageThreads failed (message threads degraded, platform continues)', error?.message || error);
  }
  // The Google account registry is an add-on too: a missing table
  // mid-deploy degrades to an empty registry, never blocks hydration.
  try {
    await hydrateGoogleAccounts();
  } catch (error) {
    console.error('hydrateGoogleAccounts failed (Google account registry degraded, platform continues)', error?.message || error);
  }
  // The Media OS content library is an add-on too: a missing table
  // mid-deploy degrades to an empty library, never blocks hydration.
  try {
    await hydrateMedia();
  } catch (error) {
    console.error('hydrateMedia failed (Media OS library degraded, platform continues)', error?.message || error);
  }
  // The Ad Studio is an add-on too: a missing table mid-deploy degrades
  // to an empty studio, never blocks hydration.
  try {
    await hydrateAdCampaigns();
  } catch (error) {
    console.error('hydrateAdCampaigns failed (Ad Studio degraded, platform continues)', error?.message || error);
  }
  // Management department reports are an add-on too: a missing table
  // mid-deploy degrades to an empty feed, never blocks hydration.
  try {
    await hydrateDepartmentReports();
  } catch (error) {
    console.error('hydrateDepartmentReports failed (management reports degraded, platform continues)', error?.message || error);
  }
  // Academy completions are an add-on too (2026-11-20, D12): a
  // missing table mid-deploy degrades to no certifications, never
  // blocks hydration.
  try {
    await hydrateAcademyCompletions();
  } catch (error) {
    console.error('hydrateAcademyCompletions failed (academy certifications degraded, platform continues)', error?.message || error);
  }

  lastCoreDbIds = { customers: new Set(customerRows.map((r) => r.id)), bookings: new Set(bookingRows.map((r) => r.id)), assignments: new Set(assignmentRows.map((r) => r.id)) };

  return { providers: providerRows.length, customers: customerRows.length, bookings: bookingRows.length, assignments: assignmentRows.length, referrals: flywheel.referrals ?? 0, notifications: flywheel.notifications ?? 0, videoRequests: video.videoRequests ?? 0, referralJourneys: referralProgram.journeys ?? 0, referralCredits: referralProgram.credits ?? 0 };
}


// Ids the database held at this instance's last core load. Used by
// refreshCoreBookings() to prune records deleted in the database without
// ever touching records that only exist locally (in-flight creates are
// never in this set, so they are never pruned).
let lastCoreDbIds = null;

/**
 * Re-read the dispatch core (customers, bookings, assignments) from the
 * database into the working store. Warm serverless instances otherwise
 * serve a snapshot from their cold start, so records created or deleted
 * through other instances never converge (2026-11-30: a live web booking
 * flickered in and out of Book OS and appeared to vanish). Called by the
 * server.js freshness middleware when the snapshot is older than its TTL.
 */
export async function refreshCoreBookings() {
  if (!DATABASE_ENABLED) return { skipped: true };
  const prisma = db();

  const customerRows = await prisma.customer.findMany();
  const customersById = new Map();
  for (const row of customerRows) {
    const record = customerFromRow(row);
    customersById.set(record.id, record);
    store.customers.set(record.id, record);
  }

  const bookingRows = await prisma.serviceRequest.findMany();
  const bookingIds = new Set();
  for (const row of bookingRows) {
    const booking = bookingFromRow(row, customersById.get(row.customerId) || store.customers.get(row.customerId));
    bookingIds.add(booking.id);
    store.bookings.set(booking.id, booking);
  }

  const assignmentRows = await prisma.dispatchAssignment.findMany();
  const assignmentIds = new Set();
  for (const row of assignmentRows) {
    const assignment = assignmentFromRow(row);
    assignmentIds.add(assignment.id);
    store.dispatchAssignments.set(assignment.id, assignment);
  }

  if (lastCoreDbIds) {
    for (const id of lastCoreDbIds.customers) if (!customersById.has(id)) store.customers.delete(id);
    for (const id of lastCoreDbIds.bookings) if (!bookingIds.has(id)) store.bookings.delete(id);
    for (const id of lastCoreDbIds.assignments) if (!assignmentIds.has(id)) store.dispatchAssignments.delete(id);
  }
  lastCoreDbIds = { customers: new Set(customersById.keys()), bookings: bookingIds, assignments: assignmentIds };

  return { customers: customerRows.length, bookings: bookingRows.length, assignments: assignmentRows.length };
}

export async function persistCustomer(record) {
  if (!DATABASE_ENABLED || !record?.id) return;
  const row = customerToRow(record);
  await db().customer.upsert({ where: { id: row.id }, update: row, create: row });
}

export async function persistBooking(booking) {
  if (!DATABASE_ENABLED || !booking?.id) return;
  const row = bookingToRow(booking);
  await db().serviceRequest.upsert({ where: { id: row.id }, update: row, create: row });
}

export async function persistAssignment(assignment) {
  if (!DATABASE_ENABLED || !assignment?.id) return;
  const row = assignmentToRow(assignment);
  await db().dispatchAssignment.upsert({ where: { id: row.id }, update: row, create: row });
}

export async function persistAssignmentsForBooking(bookingId) {
  if (!DATABASE_ENABLED) return;
  for (const assignment of store.dispatchAssignments.values()) {
    if (assignment.bookingId === bookingId) await persistAssignment(assignment);
  }
}
