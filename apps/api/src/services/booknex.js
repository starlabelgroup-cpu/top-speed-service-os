// BookNex Super Codex service (PT-430).
//
// A read-only architecture/admin layer over the live BookPOS records.
// It owns no tables and writes nothing: partners, devices, slots,
// booking aggregates and outbox counts all come from bookposRepo.
// Book OS remains the single booking authority and payments remain
// NOT_CONNECTED.

import { bookposRepo } from '../db/bookposRepo.js';
import {
  BOOKNEX_ARCHITECTURE,
  BOOKNEX_DISPATCH_CONTRACT,
  BOOKNEX_LABELS,
  BOOKNEX_PRODUCT_FAMILIES,
  buildBooknexOverview,
} from '../data/booknexRegistry.js';
import { BOOKPOS_DIAGNOSTIC_FEE_CENTS, bookposHardwareRegistry } from './bookpos.js';

export async function booknexOverview() {
  const [partners, devices, slots, aggregates] = await Promise.all([
    bookposRepo.listPartners(),
    bookposRepo.listKioskDevices(),
    bookposRepo.listSlotsWithRemaining(),
    bookposRepo.booknexAggregates(),
  ]);
  return buildBooknexOverview({ partners, devices, slots, aggregates });
}

export function booknexArchitecture() {
  return {
    architecture: BOOKNEX_ARCHITECTURE,
    productFamilies: BOOKNEX_PRODUCT_FAMILIES,
    hardware: bookposHardwareRegistry(),
    dispatchContract: BOOKNEX_DISPATCH_CONTRACT,
    labels: BOOKNEX_LABELS,
  };
}

export async function booknexConsole(actor) {
  return {
    me: actor,
    diagnosticFeeCents: BOOKPOS_DIAGNOSTIC_FEE_CENTS,
    overview: await booknexOverview(),
    ...booknexArchitecture(),
    links: {
      bookpos: '/bookpos',
      bookOs: '/book-os',
      pulseStreet: '/pulsestreet',
      intelligenceHq: '/intelligence',
      navigator: '/navigator',
    },
  };
}
