import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { fileURLToPath } from 'node:url';
import authRouter from './routes/auth.js';
import speedyVerifyRouter from './routes/speedyVerify.js';
import accessControlRouter from './routes/accessControl.js';
import layer2Router from './routes/layer2.js';
import emailChangeRouter from './routes/emailChange.js';
import feedbackRouter from './routes/feedback.js';
import googleReviewsRouter from './routes/googleReviews.js';
import topReviewsRouter from './routes/topReviews.js';
import passkeysRouter from './routes/passkeys.js';
import sessionsRouter from './routes/sessions.js';
import { sessionGuard } from './services/sessions.js';
import bookingsRouter from './routes/bookings.js';
import integrationsRouter from './routes/integrations.js';
import cityJobsRouter from './routes/cityJobs.js';
import adsOsIntegrationRouter from './routes/adsOsIntegration.js';
import inboxRouter from './routes/inbox.js';
import bookosRouter from './routes/bookos.js';
import workforceRouter from './routes/workforce.js';
import providerRouter from './routes/provider.js';
import providerPepperRouter from './routes/providerPepper.js';
import flywheelRouter from './routes/flywheel.js';
import commercialRouter from './routes/commercial.js';
import speedyRouter from './routes/speedy.js';
import videoRouter from './routes/video.js';
import connectionsRouter from './routes/connections.js';
import cococaneRouter from './routes/cococane.js';
import connectRouter from './routes/connect.js';
import appPushRouter from './routes/appPush.js';
import pmPortfolioRouter from './routes/pmPortfolio.js';
import pepperListsRouter from './routes/pepperLists.js';
import pepperListsReviewsRouter from './routes/pepperListsReviews.js';
import pepperListsAdsRouter from './routes/pepperListsAds.js';
import pepperListsChannelsRouter from './routes/pepperListsChannels.js';
import pepperListsFacebookRouter from './routes/pepperListsFacebook.js';
import pepperListsGrowthRouter from './routes/pepperListsGrowth.js';
import pepperListsCatalogRouter from './routes/pepperListsCatalog.js';
import pepperListsConnectorsRouter from './routes/pepperListsConnectors.js';
import pepperListsFaviconRouter from './routes/pepperListsFavicon.js';
import pepperListsEnginesRouter from './routes/pepperListsEngines.js';
import aiSearchManagerRouter from './routes/aiSearchManager.js';
import aiCalendarRouter from './routes/aiCalendar.js';
import leadCenterRouter from './routes/leadCenter.js';
import callCenterRouter from './routes/callCenter.js';
import waveOpsRouter from './routes/waveOps.js';
import integrationsRegistryRouter from './routes/integrationsRegistry.js';
import communicationsRouter from './routes/communications.js';
import campaignsRouter from './routes/campaigns.js';
import adNetworkRouter from './routes/adNetwork.js';
import flyRouter from './routes/fly.js';
import flyGlobalRouter from './routes/flyGlobal.js';
import sensorRouter from './routes/sensor.js';
import discoveryRouter from './routes/discovery.js';
import everywhereRouter from './routes/everywhere.js';
import publishingRouter from './routes/publishing.js';
import directRouter from './routes/direct.js';
import geosearchRouter from './routes/geosearch.js';
import pulseStreetRouter from './routes/pulseStreet.js';
import care360Router from './routes/care360.js';
import laundryRouter from './routes/laundry.js';
import bookposRouter from './routes/bookpos.js';
import booknexRouter from './routes/booknex.js';
import intelligenceRouter from './routes/intelligence.js';
import intelligenceHqRouter from './routes/intelligenceHq.js';
import recoveryRouter from './routes/recovery.js';
import adsSuperSystemRouter from './routes/adsSuperSystem.js';
import osDirectoryRouter from './routes/osDirectory.js';
import crmRouter from './routes/crm.js';
import chatsRouter from './routes/chats.js';
import bookingMessagesRouter from './routes/bookingMessages.js';
import bannersRouter from './routes/banners.js';
import paymentsRouter from './routes/payments.js';
import marketingRouter from './routes/marketing.js';
import appRouter from './routes/app.js';
import trackingRouter from './routes/tracking.js';
import adminRouter from './routes/admin.js';
import marketingOsRouter from './routes/marketingOs.js';
import mediaOsRouter from './routes/mediaOs.js';
import facebookOsRouter from './routes/facebookOs.js';
import salesOsRouter from './routes/salesOs.js';
import salesFeedsRouter from './routes/salesFeeds.js';
import campaignEngineRouter from './routes/campaignEngine.js';
import pepperOpsRouter from './routes/pepperOps.js';
import turboSearchRouter from './routes/turboSearch.js';
import turboAiIntegrationRouter from './routes/turboAiIntegration.js';
import consentRegistryRouter from './routes/consentRegistry.js';
import aiGatewayRouter from './routes/aiGateway.js';
import intelligenceNetworkRouter from './routes/intelligenceNetwork.js';
import mediaOsCompleteRouter from './routes/mediaOsComplete.js';
import nearbyReceiverRouter from './routes/nearbyReceiver.js';
import spiderWebAdsRouter from './routes/spiderWebAds.js';
import turboFindRouter from './routes/turboFind.js';
import megaMapReviewsRouter from './routes/megaMapReviews.js';
import jobsOsRouter from './routes/jobsOs.js';
import approvalLogRouter from './routes/approvalLog.js';
import managementLogRouter from './routes/managementLog.js';
import pepperTasksRouter from './routes/pepperTasks.js';
import speedIndexnowRouter from './routes/speedIndexnow.js';
import rankTrackerRouter from './routes/rankTracker.js';
import cspReportRouter from './routes/cspReport.js';
import listingsRouter from './routes/listings.js';
import guidedSessionsRouter from './routes/guidedSessions.js';
import vaultRouter from './routes/vault.js';
import osUpdatesRouter from './routes/osUpdates.js';
import geoRouter from './routes/geo.js';
import videoFactoryRouter from './routes/videoFactory.js';
import creatorSignupRouter from './routes/creatorSignup.js';
import adStudioRouter from './routes/adStudio.js';
import adLibraryRouter from './routes/adLibrary.js';
import cleanoutImagesRouter from './routes/cleanoutImages.js';
import adProvidersRouter from './routes/adProviders.js';
import adPlansRouter from './routes/adPlans.js';
import advertiserLinksRouter from './routes/advertiserLinks.js';
import carePlansRouter from './routes/carePlans.js';
import pepperListsTrustRouter from './routes/pepperListsTrust.js';
import sellerPlansRouter from './routes/sellerPlans.js';
import marketplacePaymentsRouter from './routes/marketplacePayments.js';
import insightsRouter from './routes/insights.js';
import trafficRouter from './routes/traffic.js';
import helpCenterRouter from './routes/helpCenter.js';
import academyRouter from './routes/academy.js';
import navigatorRouter from './routes/navigator.js';
import pepperConsoleRouter from './routes/pepperConsole.js';
import interconnectRouter from './routes/interconnect.js';
import interconnectExactRouter from './routes/interconnectExact.js';
import applianceIntelligenceRouter from './routes/applianceIntelligence.js';
import adPartnershipsRouter from './routes/adPartnerships.js';
import speedPrintRouter from './routes/speedPrint.js';
import applianceXRouter from './routes/applianceX.js';
import media360Router from './routes/media360.js';
import managementRouter from './routes/management.js';
import marketingSeoRouter from './routes/marketingSeo.js';
import marketingGoogleAccountsRouter from './routes/marketingGoogleAccounts.js';
import partsRouter from './routes/parts.js';
import plusSelectRouter from './routes/plusSelect.js';
import speedStockProRouter from './routes/speedStockPro.js';
import financeRouter from './routes/finance.js';
import waveGrowthRouter from './routes/waveGrowth.js';
import notificationsRouter from './routes/notifications.js';
import linkCenterRouter from './routes/linkCenter.js';
import estimateApprovalRouter from './routes/estimateApproval.js';
import messagesRouter from './routes/messages.js';
import twilioVoiceRouter from './routes/twilioVoice.js';
import twilioSmsRouter from './routes/twilioSms.js';
import referralsRouter from './routes/referrals.js';
import superappRouter from './routes/superapp.js';
import handoffRouter from './routes/handoff.js';
import enginesRouter from './routes/engines.js';
import wavePlatformRouter from './routes/wavePlatform.js';
import speedboardRouter from './routes/speedboard.js';
import pulsestreamRouter from './routes/pulsestream.js';
import pulsestreamConnectRouter from './routes/pulsestreamConnect.js';
import adShareRouter from './routes/adShare.js';
import adstreamOsRouter from './routes/adstreamOs.js';
import adGpsRouter from './routes/adGps.js';
import flywheelBridgeRouter from './routes/flywheelBridge.js';
import adRunRouter from './routes/adRun.js';
import superFlyStreamRouter from './routes/superFlyStream.js';
import superFlyTvRouter from './routes/superFlyTv.js';
import headerArtRouter from './routes/headerArt.js';
import lowFlyStreamRouter from './routes/lowFlyStream.js';
import pulsestreetMarketingRouter from './routes/pulsestreetMarketing.js';
import pdfFullPackageRouter from './routes/pdfFullPackage.js';
import flyBookRouter from './routes/flyBook.js';
import streamRouter from './routes/stream.js';
import flyerArtRouter from './routes/flyerArt.js';
import flyersRouter from './routes/flyers.js';
import adVisualsRouter from './routes/adVisuals.js';
import pepperPrintRouter from './routes/pepperPrint.js';
import alertsRouter from './routes/alerts.js';
import adSpendAiRouter from './routes/adSpendAi.js';
import flyEcosystemRouter from './routes/flyEcosystem.js';
import circleFlyersRouter from './routes/circleFlyers.js';
import topsUpdatesRouter from './routes/topsUpdates.js';
import adUpdatesOsRouter from './routes/adUpdatesOs.js';
import speedReviewsRouter from './routes/speedReviews.js';
import nearbyRouter from './routes/nearby.js';
import nearbyEngineRouter from './routes/nearbyEngine.js';
import topConnectRouter from './routes/topConnect.js';
import applianceMasterRouter from './routes/applianceMaster.js';
import flystreamOsRouter from './routes/flystreamOs.js';
import mediaKitRouter from './routes/mediaKit.js';
import superAdsRouter from './routes/superAds.js';
import twoWayMarketingRouter from './routes/twoWayMarketing.js';
import applianceExpressRouter from './routes/applianceExpress.js';
import { authRateLimit, generalRateLimit } from './middleware/rateLimit.js';
import apiGatewayRouter from './routes/apiGateway.js';
import { randomUUID } from 'node:crypto';
import { DATABASE_ENABLED, databaseStatus } from './db/client.js';
import { hydrateStore, refreshCoreBookings } from './db/bookingsRepo.js';
import { providersStatus } from './services/senders.js';
import { speedyStatus } from './services/speedy.js';
import { SERVICE_AREAS } from './config/serviceAreas.js';

try {
  process.loadEnvFile(fileURLToPath(new URL('../.env', import.meta.url)));
} catch {
  // Environment variables may be supplied directly by the host instead.
}

const app = express();
const port = Number(process.env.PORT || 4000);
// CORS_ORIGIN accepts one origin or a comma-separated list (the platform
// ships two front ends — the customer/provider site and the commercial
// platform — plus local dev).
const corsOrigin = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);
// The native mobile apps (Capacitor wraps of Appliance Pro and Appliance
// Connect Pro) run their WebView from these local origins; without them the
// store apps cannot reach the API at all, so they are always allowed.
for (const nativeOrigin of ['capacitor://localhost', 'https://localhost']) {
  if (!corsOrigin.includes(nativeOrigin)) corsOrigin.push(nativeOrigin);
}
// The Top Speed Field Pro mobile tech app (Expo) serves its web build
// from this origin; its sign-in and job calls are browser requests, so
// the origin is always allowed alongside the configured list. (The
// native iOS/Android builds are not browser-CORS-bound.)
for (const appOrigin of ['https://top-speed-field-pro.vercel.app']) {
  if (!corsOrigin.includes(appOrigin)) corsOrigin.push(appOrigin);
}
// The platform's satellite sites are served on their own domains (the
// web project host-routes pepperlists.com, applianceplug.app,
// cleanoutvents.com, appliancepro.app, applianceconnectpro.com,
// fixmyappliancefl.com and topspeedrepairs.com; the Appliance Connect
// web app and the Broward landing fleet serve from their own projects),
// while their JavaScript calls this API at its absolute origin. A
// browser blocks every one of those calls unless the serving origin is
// allowed here — that is what broke Pepper Lists account creation on
// 2026-11-20 ("Failed to fetch": the API was healthy, the preflight
// simply carried no Access-Control-Allow-Origin). These are the
// platform's own domains only; the list stays closed to anything else.
for (const satelliteOrigin of [
  'https://pepperlists.com',
  'https://www.pepperlists.com',
  'https://applianceplug.app',
  'https://www.applianceplug.app',
  'https://cleanoutvents.com',
  'https://www.cleanoutvents.com',
  'https://appliancepro.app',
  'https://www.appliancepro.app',
  'https://applianceconnectpro.com',
  'https://www.applianceconnectpro.com',
  'https://appliance-connect.vercel.app',
  /^https:\/\/top-speed-appliance(-ai)?-[a-z0-9-]+\.vercel\.app$/,
  'https://topspeedrepairs.com',
  'https://www.topspeedrepairs.com',
  'https://fixmyappliancefl.com',
  'https://www.fixmyappliancefl.com',
  'https://browardappliancepros.com',
  'https://www.browardappliancepros.com',
  'https://broward-appliance-services.vercel.app',
  'https://browardapplianceservice.com',
  'https://www.browardapplianceservice.com',
  'https://topspeedappliances.com',
  'https://www.topspeedappliances.com',
  // Ads Library streaming surfaces (2026-11-24): the Total Home
  // satellite and the Appliance Pro portal stream house creatives
  // from their own origins — the slot fetch is a browser read, so
  // their origins belong on this same closed list.
  'https://totalhomeappliance.com',
  'https://www.totalhomeappliance.com',
  'https://appliancepro.net',
  'https://www.appliancepro.net',
  // Booking-load fix (2026-11-24): topspeedappliancerepair.com was
  // missing from this list, so its booking form could not call the API
  // directly and had to post through its own domain's Vercel rewrite
  // proxy — measured 4-15s per submit vs ~0.5s direct. With these
  // origins allowed, its form posts to the API at its absolute origin
  // like the other satellites.
  'https://topspeedappliancerepair.com',
  'https://www.topspeedappliancerepair.com',
  // Florida Appliance Repair satellite (2026-11-29): the landing
  // site's booking form and the fleet embeds call this API from its
  // own origin — without these entries the browser preflight blocks
  // every call, so its form could not submit at all. The operating
  // domain is floridappliancerepair.com (one 'a' — "florid" +
  // "appliance"); the double-a spelling is a different, parked
  // domain and is deliberately NOT allowed.
  'https://floridappliancerepair.com',
  'https://www.floridappliancerepair.com',
  'https://florida-appliance-repair.vercel.app',
  // Turbo AI Powered Search standalone site (2026-11-28): its own
  // Vercel project serves the search page from this origin while its
  // JavaScript calls this API — without the origin here the browser
  // blocked every search/ask call ("Search hit a problem") even
  // though the API itself was healthy.
  'https://turbo-ai-powered-search.vercel.app',
  'https://turbo-vault.vercel.app',
  // ApplianceReferral standalone site (2026-11-30): appliancereferral.com
  // moved to its own repo + Vercel project; its landing resolves referral
  // codes and its customer dashboard reads /referrals/me from this origin —
  // without these entries the browser preflight blocks every call.
  'https://appliancereferral.com',
  'https://www.appliancereferral.com',
  'https://appliancereferral-site.vercel.app',
  // Top Speed Appliance .net (2026-12-08): the .net SPA's pages call
  // this API from their own origin (booking since launch, and the
  // Intelligence HQ SDK module import since the fleet wiring) — the
  // one fleet origin this list was missing; every other fleet origin
  // (flagship, Total Home, Repairs, Cleanout Vents, Shop, Pepper
  // Lists) is already carried above.
  'https://topspeedappliance.net',
  'https://www.topspeedappliance.net',
  // Flagship (2026-12-11, Jobs OS apply): flagship pages call this
  // API at its absolute vercel.app origin (shared/intake-form-shield.js
  // pattern; apps/web/vercel.json proxies only /api/v1/app/*-images),
  // so the flagship origin must be CORS-allowed explicitly rather
  // than relying on the CORS_ORIGIN env alone.
  'https://topspeedserviceos.com',
  'https://www.topspeedserviceos.com',
  // Appliance Plus OS + Appliance Express Sales OS (2026-12-13, APR-20261213-015):
  // storefront booking posts directly to Book OS from this origin;
  // single authority, source APPLIANCE_PLUS, via appliance-plus/appliance-express.
  'https://appliance-plus-app.vercel.app',
]) {
  if (!corsOrigin.includes(satelliteOrigin)) corsOrigin.push(satelliteOrigin);
}

app.disable('x-powered-by');
app.use(helmet());
app.use(cors({ origin: corsOrigin, credentials: false }));
// API gateway headers (APR-20261214-005): additive only — version + request
// id on every response; echo a client-supplied X-Request-Id for tracing.
app.use((req, res, next) => {
  res.set('X-API-Version', 'v1');
  res.set('X-Request-Id', req.headers['x-request-id'] || randomUUID());
  next();
});
// Photo diagnosis carries a base64 image, so that one path gets a larger
// body limit; it must be registered before the global parser.
// Stripe webhook: signature verification needs the untouched bytes,
// so this path gets a raw parser BEFORE any JSON parser runs.
app.use('/api/v1/payments/webhook', express.raw({ type: 'application/json', limit: '1mb' }));
// Resend inbound webhook: Svix signature verification needs the
// untouched bytes, same discipline as the Stripe webhook above.
app.use('/api/v1/intake/email-received', express.raw({ type: 'application/json', limit: '2mb' }));
app.use('/api/v1/speedy/diagnose', express.json({ limit: '6mb' }));
// Pepper Lists Speedy Brain submissions carry base64 photos/videos to
// the Service Setters (route-capped: photos 6 MB, videos 15 MB, 18 MB
// total), so that path gets its own larger parser, before the global one.
app.use('/api/v1/pepper-lists', express.json({ limit: '30mb' }));
// Advertiser creative uploads (E3, 2026-11-20) carry a base64 image
// data URL (route-capped at 6 MB decoded ≈ 8.4 MB of JSON), so that
// path gets its own parser before the global one — same pattern.
app.use('/api/v1/ad-studio/my-creatives', express.json({ limit: '10mb' }));
// Appliance Plug plate reads and job repair photos carry a base64
// photo (route schemas cap imageDataUrl/dataUrl at 12,000,000 chars)
// under /provider/assignments, and the Pepper photo read carries the
// same under /pepper/photo — both get their own parser before the
// global one, same pattern. Without these, every real camera photo
// (a device JPEG is 1-4 MB) died against the global 100kb parser and
// surfaced as a bare 500 "Internal server error" (the 2026-11-20
// Appliance Plug incident — the first real plate read).
app.use('/api/v1/provider/assignments', express.json({ limit: '14mb' }));
app.use('/api/v1/pepper/photo', express.json({ limit: '14mb' }));
app.use('/api/v1/vault', express.json({ limit: '6mb' }));
app.use('/api/v1/guided-sessions', express.json({ limit: '1mb' }));
// Twilio voice webhooks post application/x-www-form-urlencoded, which the
// JSON parsers below would leave unparsed; give that path its own parser.
app.use('/api/v1/twilio', express.urlencoded({ extended: false, limit: '16kb' }));
// Sign in with Apple (F9, 2026-11-20): Apple's callback is a form POST
// (response_mode=form_post), so that path gets the same treatment.
app.use('/api/v1/auth/apple', express.urlencoded({ extended: false, limit: '16kb' }));
app.use('/api/v1/csp-report', express.json({ type: ['application/json','application/csp-report','application/reports+json'], limit: '32kb' }));
// Appliance Intelligence (Area 148): the package's app.py reads the raw
// request bytes itself (the declared Content-Length governs and the
// Content-Type is ignored), so these paths get a raw parser before the
// global JSON parser — same pattern as the Stripe/Resend webhooks above.
// (Mount restored 2026-12-18: a concurrent push had wiped the import,
// this parser and the mount from server.js after the build went live.)
app.use('/api/v1/appliance-intelligence/api', express.raw({ type: () => true, limit: '2mb' }));
// Top Speed 360 Media OS (Area 150, the Owner 2026-12-17): the supplied
// package's app.py reads request bodies with Flask
// request.get_json(silent=True) semantics (unparseable body -> {}),
// which the global JSON parser would reject first — so this namespace
// gets a raw parser BEFORE the global one, same pattern as the Stripe
// webhook above, and routes/media360.js parses the bytes itself.
app.use('/api/v1/media360', express.raw({ type: '*/*', limit: '10mb' }));
// Tops Updates (Area 153): staff promo image uploads carry a base64
// data URL (route-capped at 4 MB decoded), so that path gets its own
// parser before the global one — same pattern.
app.use('/api/v1/tops-updates', express.json({ limit: '6mb' }));
app.use('/api/v1/flyers/upload', express.json({ limit: '8mb' }));
// PT-829 Nearby bridge: the receiver verifies an HMAC over the RAW
// body, so its path gets a raw parser ahead of the global JSON parser.
app.use('/api/v1/nearby/events', express.raw({ type: 'application/json', limit: '256kb' }));
app.use('/api/v1/spider-web-hooks', express.raw({ type: 'application/json', limit: '256kb' }));
app.use(express.json({ limit: '100kb' }));
app.use('/api/v1', generalRateLimit);
app.use('/api/v1/auth', authRateLimit);
// Speedy Verify shares the auth rate limiter: code entry and recovery
// are credential-shaped surfaces and get the same throttle as login.
app.use('/api/v1/speedy-verify', authRateLimit);
// Work Time Account Access: account creation + password resets are
// credential-shaped too — same throttle as login.
app.use('/api/v1/access-control', authRateLimit);
// Layer 2 — 2-step sign-in: its endpoints live under /auth/layer2/*,
// so the /api/v1/auth auth-rate-limit mount above already throttles
// them (a second mount of the same limiter would double-count).

app.get('/api/v1/health', async (req, res) => {
  const database = await databaseStatus();
  res.json({
    status: 'ok',
    service: 'Top Speed Service OS API',
    version: 'v1',
    mode: DATABASE_ENABLED ? 'database' : 'phase-1-in-memory-skeleton',
    database,
    persistence: {
      accounts: DATABASE_ENABLED ? 'database' : 'in-memory',
      bookings: DATABASE_ENABLED ? 'database' : 'in-memory',
      referralsAndNotifications: DATABASE_ENABLED ? 'database' : 'in-memory',
    },
    notifications: providersStatus(),
    speedy: speedyStatus(),
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/v1/service-areas', (req, res) => {
  res.json({ data: SERVICE_AREAS });
});

// API gateway surface (APR-20261214-005): OpenAPI/docs/Postman/manifest.
// Public read-only, mounted before hydration + sessionGuard; the router
// itself applies no auth (shared-prefix trap) and performs no writes.
app.use('/api/v1', apiGatewayRouter);
app.use('/api', apiGatewayRouter);

// Cold-start hydration: serverless instances are stateless, so the working
// store is loaded from the database once before the routers serve traffic.
// Mutations write through to the database inside the routes, so a
// cold-started instance always begins from the real data. This runs inside
// the Express pipeline (after the body parsers), NOT in a wrapper around
// the app — awaiting before the app takes the request breaks body streams
// on Vercel (see api/index.js).
let hydration = null;
let hydratedAt = 0;
let coreRefresh = null;
const CORE_REFRESH_TTL_MS = 15000;
app.use('/api/v1', async (req, res, next) => {
  if (!DATABASE_ENABLED) return next();
  if (!hydration) {
    hydration = hydrateStore()
      .then((counts) => {
        hydratedAt = Date.now();
        return counts;
      })
      .catch((error) => {
        // Do not cache a failed hydration — the next request retries.
        hydration = null;
        throw error;
      });
  }
  try {
    await hydration;
  } catch (error) {
    return next(error);
  }
  // Core-data freshness (2026-11-30): a warm instance's store is a
  // snapshot from its cold start, so a booking created through another
  // instance stayed invisible here until this instance recycled — Book OS
  // queues, boards and scorecards flickered and live bookings appeared
  // to vanish. When the snapshot is older than the TTL, re-read the
  // dispatch core (customers, bookings, assignments) from the database
  // before serving. A failed refresh serves the snapshot rather than
  // failing the request, and still stamps the clock so a sick database
  // is retried at most once per TTL.
  if (Date.now() - hydratedAt > CORE_REFRESH_TTL_MS) {
    if (!coreRefresh) {
      coreRefresh = refreshCoreBookings()
        .catch((error) => {
          console.error('core refresh failed (serving snapshot)', error?.message || error);
        })
        .then(() => {
          hydratedAt = Date.now();
        })
        .finally(() => {
          coreRefresh = null;
        });
    }
    await coreRefresh;
  }
  return next();
});

// Device-session revocation guard (2026-11-20, F3): refuses a
// bearer token whose recorded session the account holder signed out.
// Fail-open by construction (services/sessions.js) — it can never
// lock anyone out; tokens without an sid are untouched.
app.use('/api/v1', sessionGuard);

app.use('/api/v1', authRouter);
app.use('/api/v1', passkeysRouter);
app.use('/api/v1', sessionsRouter);
app.use('/api/v1/speedy-verify', speedyVerifyRouter);
app.use('/api/v1', accessControlRouter);
app.use('/api/v1', layer2Router);
app.use('/api/v1', emailChangeRouter);
app.use('/api/v1', feedbackRouter);
app.use('/api/v1', googleReviewsRouter);
app.use('/api/v1', topReviewsRouter);
app.use('/api/v1', bookingsRouter);
app.use('/api/v1', integrationsRouter);
app.use('/api/v1', cityJobsRouter);
app.use('/api/v1', adsOsIntegrationRouter);
app.use('/api/v1', inboxRouter);
app.use('/api/v1', bookosRouter);
app.use('/api/v1', workforceRouter);
app.use('/api/v1', providerRouter);
app.use('/api/v1', providerPepperRouter);
app.use('/api/v1', flywheelRouter);
app.use('/api/v1', commercialRouter);
app.use('/api/v1', speedyRouter);
app.use('/api/v1', paymentsRouter);
app.use('/api/v1', marketingRouter);
app.use('/api/v1', videoRouter);
app.use('/api/v1', connectionsRouter);
app.use('/api/v1', cococaneRouter);
app.use('/api/v1', connectRouter);
app.use('/api/v1', appPushRouter);
app.use('/api/v1', pmPortfolioRouter);
app.use('/api/v1', pepperListsRouter);
app.use('/api/v1', pepperListsReviewsRouter);
app.use('/api/v1', pepperListsAdsRouter);
app.use('/api/v1', pepperListsChannelsRouter);
app.use('/api/v1', pepperListsFacebookRouter);
app.use('/api/v1', pepperListsGrowthRouter);
app.use('/api/v1', pepperListsCatalogRouter);
app.use('/api/v1', pepperListsConnectorsRouter);
app.use('/api/v1', pepperListsFaviconRouter);
app.use('/api/v1', pepperListsEnginesRouter);
app.use('/api/v1', aiSearchManagerRouter);
app.use('/api/v1', aiCalendarRouter);
app.use('/api/v1', leadCenterRouter);
app.use('/api/v1', callCenterRouter);
app.use('/api/v1', waveOpsRouter);
app.use('/api/v1', integrationsRegistryRouter);
app.use('/api/v1', communicationsRouter);
app.use('/api/v1', campaignsRouter);
app.use('/api/v1', adNetworkRouter);
app.use('/api/v1', flyRouter);
app.use('/api/v1', flyGlobalRouter);
app.use('/api/v1', sensorRouter);
app.use('/api/v1', discoveryRouter);
app.use('/api/v1', everywhereRouter);
app.use('/api/v1', publishingRouter);
app.use('/api/v1', directRouter);
app.use('/api/v1', geosearchRouter);
app.use('/api/v1', pulseStreetRouter);
app.use('/api/v1', care360Router);
app.use('/api/v1', laundryRouter);
app.use('/api/v1', bookposRouter);
app.use('/api/v1', booknexRouter);
app.use('/api/v1', intelligenceRouter);
app.use('/api/v1', intelligenceHqRouter);
app.use('/api/v1', recoveryRouter);
app.use('/api/v1', adsSuperSystemRouter);
app.use('/api/v1', osDirectoryRouter);
app.use('/api/v1', crmRouter);
app.use('/api/v1', chatsRouter);
app.use('/api/v1', bookingMessagesRouter);
app.use('/api/v1', bannersRouter);
app.use('/api/v1', appRouter);
app.use('/api/v1', trackingRouter);
app.use('/api/v1', adminRouter);
app.use('/api/v1', marketingOsRouter);
app.use('/api/v1', mediaOsRouter);
app.use('/api/v1', facebookOsRouter);
app.use('/api/v1', salesOsRouter);
app.use('/api/v1', salesFeedsRouter);
app.use('/api/v1', campaignEngineRouter);
app.use('/api/v1', pepperOpsRouter);
app.use('/api/v1', turboSearchRouter);
app.use('/api/v1', turboAiIntegrationRouter);
app.use('/api/v1', consentRegistryRouter);
app.use('/api/v1', nearbyReceiverRouter);
app.use('/api/v1', spiderWebAdsRouter); // Spider Web Ad Networks (PT-893): per-system connector registry + credentialed intake + signed webhooks for every ad system — scoped paths only (/spider-web, /spider-web-hooks), no unscoped gate
app.use('/api/v1', aiGatewayRouter);
app.use('/api/v1', intelligenceNetworkRouter);
app.use('/api/v1', mediaOsCompleteRouter);
app.use('/api/v1', turboFindRouter);
app.use('/api/v1', megaMapReviewsRouter);
// Jobs OS apply (2026-12-11): public POST /jobs/apply + staff
// /jobs-os/applications; gates are per-route inside the router.
app.use('/api/v1', jobsOsRouter);
// Pepper Approval Log staff door (P-132 / D-107): entries served only
// behind staff auth at GET /approval-log/entries; gate is per-route.
app.use('/api/v1', approvalLogRouter);
// Management Verification Log staff door (APR-20261219-002 / PT-671):
// POST/GET /management-log behind per-route staff auth; gate is per-route.
app.use('/api/v1', managementLogRouter);
app.use('/api/v1', pepperTasksRouter);
app.use('/api/v1', speedIndexnowRouter);
// City Rank Tracker staff door (P-142 / D-122): baseline served only
// behind staff auth at GET /rank-tracker/entries; gate is per-route.
app.use('/api/v1', rankTrackerRouter);
app.use('/api/v1', cspReportRouter);
app.use('/api/v1', listingsRouter);
app.use('/api/v1', guidedSessionsRouter);
app.use('/api/v1', vaultRouter);
app.use('/api/v1', osUpdatesRouter);
app.use('/api/v1', geoRouter);
app.use('/api/v1', videoFactoryRouter);
app.use('/api/v1', creatorSignupRouter);
app.use('/api/v1', adStudioRouter);
app.use('/api/v1', adLibraryRouter);
app.use('/api/v1', cleanoutImagesRouter);
app.use('/api/v1', adProvidersRouter);
app.use('/api/v1', adPlansRouter);
app.use('/api/v1', advertiserLinksRouter);
app.use('/api/v1', carePlansRouter);
app.use('/api/v1', pepperListsTrustRouter);
app.use('/api/v1', sellerPlansRouter);
app.use('/api/v1', marketplacePaymentsRouter);
app.use('/api/v1', insightsRouter);
app.use('/api/v1', trafficRouter);
app.use('/api/v1', helpCenterRouter);
app.use('/api/v1', academyRouter);
app.use('/api/v1', navigatorRouter);
app.use('/api/v1', pepperConsoleRouter);
app.use('/api/v1', interconnectRouter);
app.use('/api/v1', interconnectExactRouter);
app.use('/api/v1', applianceIntelligenceRouter);
// Ad Partnerships V5 (Area 149): private staff workspace; every route
// is staff-gated inside the router (per-route gate only).
app.use('/api/v1', adPartnershipsRouter);
// Speed Print (Area 151): internal branding & print production; every
// route is staff-gated inside the router (per-route gate only).
app.use('/api/v1', speedPrintRouter);
// Appliance X (Area 148 record system) in the Connect + Connect Pro
// doors: read-only record views folded from Service OS / Book OS;
// every route carries its own per-route gate inside the router.
app.use('/api/v1', applianceXRouter);
app.use('/api/v1', media360Router);
app.use('/api/v1', managementRouter);
app.use('/api/v1', marketingSeoRouter);
app.use('/api/v1', marketingGoogleAccountsRouter);
app.use('/api/v1', partsRouter);
app.use('/api/v1', plusSelectRouter);
app.use('/api/v1', speedStockProRouter);
app.use('/api/v1', financeRouter);
app.use('/api/v1', waveGrowthRouter);
app.use('/api/v1', notificationsRouter);
app.use('/api/v1', linkCenterRouter);
app.use('/api/v1', estimateApprovalRouter);
app.use('/api/v1', messagesRouter);
app.use('/api/v1', twilioVoiceRouter);
app.use('/api/v1', twilioSmsRouter);
app.use('/api/v1', referralsRouter);
app.use('/api/v1', superappRouter);
app.use('/api/v1', handoffRouter);
app.use('/api/v1', enginesRouter);
app.use('/api/v1', wavePlatformRouter);
app.use('/api/v1', speedboardRouter);
app.use('/api/v1', pulsestreamRouter);
app.use('/api/v1', pulsestreamConnectRouter);
app.use('/api/v1', adShareRouter);
app.use('/api/v1', adstreamOsRouter);
app.use('/api/v1', adGpsRouter);
app.use('/api/v1', flywheelBridgeRouter);
app.use('/api/v1', adRunRouter);
app.use('/api/v1', superFlyStreamRouter);
app.use('/api/v1', superFlyTvRouter);
app.use('/api/v1', headerArtRouter);
app.use('/api/v1', lowFlyStreamRouter);
app.use('/api/v1', pulsestreetMarketingRouter);
app.use('/api/v1', pdfFullPackageRouter);
app.use('/api/v1', flyBookRouter);
app.use('/api/v1', streamRouter);
app.use('/api/v1', flyerArtRouter);
app.use('/api/v1', flyersRouter);
app.use('/api/v1', adVisualsRouter);
app.use('/api/v1', pepperPrintRouter);
app.use('/api/v1', alertsRouter);
app.use('/api/v1', adSpendAiRouter);
app.use('/api/v1', flyEcosystemRouter);
app.use('/api/v1', circleFlyersRouter);
// Tops Updates (Area 153): inner promotion system; staff routes are
// staff-gated inside the router (per-route gate only).
app.use('/api/v1', topsUpdatesRouter);
// Ad Updates OS (Area 156): operating console for the Ad Updates system;
// staff routes are staff-gated inside the router (per-route gate only).
app.use('/api/v1', adUpdatesOsRouter);
// Speed Reviews (Area 157): the unified review system — console data,
// per-job cases and the public tracked review link; staff routes are
// staff-gated inside the router (per-route gate only).
app.use('/api/v1', speedReviewsRouter);
app.use('/api/v1', nearbyRouter); // Nearby (Area 158): local-intelligence foundation — event spine + envelope (13 types), 15-agent registry, sources/signals/opportunities/alerts, honest NOT_CONFIGURED gates; staff routes path-scoped inside the router
app.use('/api/v1', nearbyEngineRouter); // Nearby 5.0 engine link (Area 158, PT-707/708): the Owner's Codex package as production engine — secret-gated handoff receiver (nearby.lead.approved -> QUALIFIED opportunity, deduped by eventId) + staff console proxy to the engine API; config via NEARBY_API_URL / NEARBY_API_KEY / NEARBY_WEBHOOK_SECRET, honestly NOT_CONFIGURED until set
app.use('/api/v1', topConnectRouter); // Top Connect Super OS (Area 161, PT-708): workstation link to the Owner's Top Connect package — staff proxy reads (city 411, businesses, service requests); config via TOPCONNECT_API_URL / TOPCONNECT_TENANT_ID, honestly NOT_CONFIGURED until set
app.use('/api/v1', applianceMasterRouter); // Appliance Master (Area 160): industry-oversight OS — 9 domains x 6 repair categories, AI stack (Muse brain), decision layer, coordination map, Facebook installation gates, code-file intake; staff routes path-scoped inside the router
app.use('/api/v1', flystreamOsRouter);
app.use('/api/v1', mediaKitRouter);
app.use('/api/v1', superAdsRouter);
app.use('/api/v1', twoWayMarketingRouter);
// Appliance Express (Area 155): shops & stores directory; public
// register reads inside the router, no router-level gate.
app.use('/api/v1', applianceExpressRouter);

app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

app.use((error, req, res, next) => {
  // Body-parser failures are client errors with honest messages —
  // never flatten them into a bare 500 (an oversized photo upload
  // reading "Internal server error" was the 2026-11-20 Plug incident).
  if (error?.type === 'entity.too.large') {
    return res.status(413).json({ error: 'That upload is too large — retake the photo or pick a smaller one' });
  }
  if (error?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'That request body was not valid JSON' });
  }
  console.error(error);
  res.status(500).json({ error: 'Internal server error' });
});

const isMain = process.argv[1] === fileURLToPath(import.meta.url);
if (isMain) {
  if (DATABASE_ENABLED) {
    const counts = await hydrateStore();
    console.log(`Database hydrated: ${counts.bookings} bookings, ${counts.customers} customers, ${counts.assignments} assignments, ${counts.providers} providers.`);
  }
  app.listen(port, () => {
    console.log(`Top Speed Service OS API listening on http://localhost:${port}/api/v1`);
    console.log(DATABASE_ENABLED
      ? 'Storage mode: PostgreSQL via Prisma (accounts + bookings on database).'
      : 'Storage mode: in-memory Phase 1 skeleton (set DATABASE_URL for the real database).');
  });
}

export default app;


