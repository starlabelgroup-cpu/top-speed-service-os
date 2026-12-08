// ─── FLY Global / TeleFly registry (PT-376, 2026-12-08) ─────────────────
// The Fly Global Master Blueprint's (TeleFly 1.0–10.0) product names,
// transcribed from the blueprint sections read in full. This registry
// EXTENDS the PT-375 registry (flyRegistry.js, 647 names) — it does not
// replace it, and the two overlap where the Global blueprint restates
// Enterprise names (FlyWall, FlyStream, FlyPay…); overlaps are the same
// specification entries seen from the sequel package, not duplicates
// built twice. Every entry is SPECIFICATION STATE only: a registry
// entry is not a product, no trademark, domain, carrier agreement or
// integration has been verified (the blueprint's own disclaimer), and
// nothing in this file is connected to anything. The functional
// software in this build is only the PT-375 P0 core plus the PT-376
// sandbox layer (signals, consent evidence, simulated messages,
// network records, budget guard).

export const FLY_GLOBAL_REGISTRY_STATUS = 'SPECIFICATION_ONLY';

export const FLY_GLOBAL_REGISTRY_NOTE = 'Fly Global / TeleFly names from the Fly Global Master Blueprint — specification, not products. Trademark, domain and carrier agreements unverified per the blueprint disclaimer. Name collisions are carried as notes, not resolved, and no duplicate systems are built for existing Top Speed surfaces (Turbo Search, Lead Center, Book OS, Call Center, Media OS).';

export const GLOBAL_FAMILIES = [
  {
    family: 'TeleFly channels (§01)',
    modules: ['FlySMS', 'FlyMMS', 'FlyRCS', 'FlyCall', 'FlyVoice', 'FlyConnect', 'FlyNumber', 'FlyDial', 'FlyMail', 'FlyNotify', 'FlyChat', 'FlyVideo', 'FlyLeads', 'FlyReserve', 'FlyCRM', 'FlyWall', 'FlyStream', 'FlyLocal', 'FlyTrack', 'FlyAI'],
  },
  {
    family: 'Pillar — Communications (§02)',
    modules: ['FlyPhone', 'FlyTalk', 'FlyText', 'FlyDial', 'FlyNumber', 'FlyLine', 'FlyInbox', 'FlyRoute', 'FlyQueue', 'FlyFax', 'FlyMeet', 'FlyRelay', 'FlySwitch'],
  },
  {
    family: 'Pillar — Advertising (§02)',
    modules: ['FlyWall', 'FlyStream', 'FlyCast', 'FlySpot', 'FlyBanner', 'FlyReach', 'FlyTarget', 'FlyGeo', 'FlyPush', 'FlyCoupon', 'FlyScreen', 'FlyAudio', 'FlyTV', 'FlyExchange'],
  },
  {
    family: 'Pillar — Commerce (§02)',
    modules: ['FlyShop', 'FlyDeals', 'FlyOrder', 'FlyPay', 'FlyBook', 'FlyReserve', 'FlyQuote', 'FlyCart', 'FlyRewards', 'FlyMarket', 'FlySell', 'FlySubscribe'],
  },
  {
    family: 'Pillar — Intelligence (§02)',
    modules: ['FlyMind', 'FlyAgent', 'FlyPredict', 'FlySense', 'FlyOptimize', 'FlyData', 'FlyInsights', 'FlyGuard', 'FlyVerify', 'FlyPulse', 'FlyFlow'],
  },
  {
    family: 'Pillar — Access & subscriptions (§02)',
    modules: ['FlyPass', 'FlyPublisher'],
  },
  {
    family: 'Telecommunications grid (§03)',
    modules: ['FlySignal', 'FlyWave', 'FlyTower', 'FlyHub', 'FlyBridge', 'FlyLink', 'FlyPort', 'FlyMesh', 'FlyCloud', 'FlyEdge', 'FlyTraffic', 'FlySearch', 'FlyDiscover', 'FlyRadar', 'FlyScout', 'FlyProspect', 'FlyConvert', 'FlyFollow', 'FlyRecall', 'FlyReturn', 'FlyConnectPro', 'FlyDesk', 'FlyReception', 'FlyOffice', 'FlyOperator', 'FlyAssist', 'FlyTranscribe', 'FlyTranslate', 'FlyListen', 'FlySurvey', 'FlyReview', 'FlyIdentity', 'FlyTrust', 'FlyConsent', 'FlyShield', 'FlyLedger', 'FlyCredit', 'FlyMeter', 'FlySettlement', 'FlyStudio', 'FlyPhonePro', 'FlySequence'],
  },
  {
    family: 'Super network (§04)',
    modules: ['FlyNet', 'FlyFusion', 'FlyCard', 'FlyChannel', 'FlyCast', 'FlyDemand', 'FlyFranchise'],
  },
  {
    family: 'Commercial infrastructure (§05)',
    modules: ['FlyConnect360', 'FlyID', 'FlyLink', 'FlyStream360', 'FlyIntent', 'FlyBot', 'FlyMeter', 'FlyEdge', 'FlyDeveloper', 'FlyCarrier'],
  },
  {
    family: 'Commercial internet & exchange (§06)',
    modules: ['FlyAccess', 'FlyLive', 'FlyStation', 'FlyExchange', 'FlyAdServer', 'FlyAgency', 'FlyWebStudio', 'FlySearch', 'FlyRetailMedia', 'FlyReceipt'],
  },
  {
    family: 'Audience & publishing (§07)',
    modules: ['FlyUniverse', 'FlyAudience', 'FlyRewards', 'FlyClub', 'FlyDeals', 'FlyCoupon', 'FlyGames', 'FlyWatch', 'FlyListen', 'FlyNews', 'FlyGuide', 'FlyAlert', 'FlyFollow', 'FlyCommunity', 'FlySavings', 'FlyEvents', 'FlyReferral', 'FlyPacket', 'FlyInbox'],
  },
  {
    family: 'FlyLab (§07)',
    modules: ['FlyAR', 'FlyBeacon', 'FlyVision', 'FlyVoiceSearch', 'FlyAgentCommerce', 'FlySmartScreen', 'FlyVehicle', 'FlyIoT', 'FlyContext', 'FlyDemandForecast', 'FlyVirtualStore', 'FlyDigitalTwin', 'FlyTranslateLive', 'FlyAccessibility', 'FlyPredictiveService'],
  },
  {
    family: 'Automation supergrid (§08)',
    modules: ['FlyGrid', 'FlyTrigger', 'FlyAuto', 'FlyReport', 'FlyHub'],
  },
  {
    family: 'Commercial signal network (§09)',
    modules: ['FlySignal', 'FlyFrequency', 'FlyReceiver', 'FlyTransmitter', 'FlyRelay', 'FlyZone', 'FlyPulse', 'FlyOpportunity', 'FlyReserve', 'FlyCommerceGraph', 'FlyProof'],
  },
  {
    family: 'Marketing on demand (§10)',
    modules: ['FlyOnDemand', 'FlySwitch', 'FlyBurst', 'FlyCapacity', 'FlyDemandAI'],
  },
  {
    family: 'Fly360 industry editions (§05)',
    modules: ['Fly360 Home', 'Fly360 Auto', 'Fly360 Property', 'Fly360 Retail', 'Fly360 Food', 'Fly360 Fresh', 'Fly360 Trade', 'Fly360 Fashion', 'Fly360 Tech', 'Fly360 Industrial', 'Fly360 Professional', 'Fly360 Logistics', 'Fly360 Media', 'Fly360 Agency'],
  },
  {
    family: 'FlyStation virtual stations (§08)',
    modules: ['FlyStation 001 National', 'FlyStation 002 Regional', 'FlyStation 003 Local', 'FlyStation 004 Mobile', 'FlyStation 005 Voice', 'FlyStation 006 Video', 'FlyStation 007 Audio', 'FlyStation 008 Flyers', 'FlyStation 009 Search', 'FlyStation 010 Acquisition', 'FlyStation 011 B2B', 'FlyStation 012 Retail', 'FlyStation 013 Bookings', 'FlyStation 014 Publisher', 'FlyStation 015 AI'],
  },
  {
    family: 'Telecom products (§09)',
    modules: ['FlyNumberPro', 'FlyExtension', 'FlyPBX', 'FlySIP', 'FlyRTC', 'FlyIVR', 'FlyTransfer', 'FlyCallback', 'FlyVoicemail', 'FlyConference', 'FlyMessageCenter', 'FlyRCSStudio', 'FlyChatConnect', 'FlyVideoConnect', 'FlyTranslateConnect', 'FlyCallIntelligence', 'FlyAgentAssist', 'FlyQuality'],
  },
];

const seen = new Set();
export const GLOBAL_ALL_NAMES = [];
for (const fam of GLOBAL_FAMILIES) {
  for (const name of fam.modules) {
    if (!seen.has(name)) {
      seen.add(name);
      GLOBAL_ALL_NAMES.push(name);
    }
  }
}

export const GLOBAL_COLLISIONS = [
  { name: 'FlyConnect / FlyConnectPro / FlyConnect360', note: 'Telecom product names in the Global blueprint; distinct from the Appliance Connect customer app family. Registry note only — no rename, no duplicate build.' },
  { name: 'FlyOffice', note: 'Blueprint §03 reception/office product line; distinct from the Top Speed Office OS workstation suite. Registry note only.' },
  { name: 'FlyBook', note: 'Already noted in PT-375 (booking vs publishing). The Service OS booking contract stays the only booking path.' },
  { name: 'FlyMarket', note: 'Already noted in PT-375 (retail vs produce). FreshRoute stays the produce system of record.' },
  { name: 'FlySearch', note: 'Blueprint discovery name; Turbo AI Powered Search stays the search system of record. Registry only.' },
  { name: 'FlyLeads / FlyCRM', note: 'Blueprint communications names; Lead Center (PT-314) and the CRM pipeline stay the systems of record. Registry only.' },
  { name: 'FlyReceipt', note: 'Blueprint §06 receipt-scanning concept with its own restriction (no unrestricted third-party use). Registry only — nothing built.' },
];
