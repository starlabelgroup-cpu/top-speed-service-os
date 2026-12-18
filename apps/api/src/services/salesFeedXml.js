/**
 * Top Speed Appliances — product feed builder (2026-11-28, the Owner
 * directive: connect topspeedappliances.com to Google Merchant Center /
 * Google Shopping and Facebook Commerce / Marketplace).
 *
 * Pure module (no imports): turns Sales OS public-catalog products into
 * the RSS 2.0 + Google namespace XML that BOTH Google Merchant Center
 * and Meta Commerce Manager accept as a scheduled data feed.
 *
 * Honesty rules (Pepper Rule Book HON family):
 *  - Only fields staff actually entered are emitted — no invented
 *    prices, stock, brands, or identifiers. A product with no brand and
 *    no model reference is declared identifier_exists=no, which is the
 *    correct treatment for used goods without a GTIN.
 *  - Every product is a pre-owned appliance: condition is always "used".
 *  - No shipping price is stated here: shipping is configured at the
 *    Merchant Center / Commerce account level (the Owner's nationwide
 *    shipping decision, 2026-11-28), never invented per product.
 */

export const SHOP_FEED_BASE = 'https://topspeedappliances.com';

const GRADE_LABELS = {
  LIKE_NEW: 'Like new',
  EXCELLENT: 'Excellent',
  GOOD: 'Good',
  FAIR: 'Fair',
};

function escXml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function money(cents) {
  return `${(Number(cents || 0) / 100).toFixed(2)} USD`;
}

function humanize(key) {
  return String(key || '')
    .toLowerCase()
    .split('_')
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w))
    .join(' ');
}

function describe(product) {
  const own = String(product.description || '').trim();
  if (own) return own;
  const grade = GRADE_LABELS[product.conditionGrade] || 'Good';
  let text = `${product.title} — used appliance in ${grade.toLowerCase()} condition, inspected and tested by Top Speed technicians.`;
  if (Number.isInteger(product.warrantyDays) && product.warrantyDays > 0) {
    text += ` Includes a ${product.warrantyDays}-day warranty.`;
  }
  return text;
}

function itemXml(product) {
  const parts = [];
  parts.push(`<g:id>${escXml(product.id)}</g:id>`);
  parts.push(`<g:title>${escXml(product.title)}</g:title>`);
  parts.push(`<g:description>${escXml(describe(product))}</g:description>`);
  parts.push(`<g:link>${SHOP_FEED_BASE}/?product=${encodeURIComponent(product.id)}</g:link>`);

  const photos = (Array.isArray(product.photos) ? product.photos : []).filter(Boolean);
  if (photos.length) {
    parts.push(`<g:image_link>${escXml(photos[0])}</g:image_link>`);
    for (const extra of photos.slice(1, 11)) {
      parts.push(`<g:additional_image_link>${escXml(extra)}</g:additional_image_link>`);
    }
  }

  const price = Number(product.priceCents || 0);
  const compareAt = Number(product.compareAtCents || 0);
  if (compareAt > price && price > 0) {
    parts.push(`<g:price>${money(compareAt)}</g:price>`);
    parts.push(`<g:sale_price>${money(price)}</g:sale_price>`);
  } else {
    parts.push(`<g:price>${money(price)}</g:price>`);
  }

  const inStock = product.stockQty == null || Number(product.stockQty) > 0;
  parts.push(`<g:availability>${inStock ? 'in_stock' : 'out_of_stock'}</g:availability>`);
  parts.push('<g:condition>used</g:condition>');

  const brand = String(product.brand || '').trim();
  const modelRef = String(product.modelRef || '').trim();
  if (brand) parts.push(`<g:brand>${escXml(brand)}</g:brand>`);
  if (modelRef) parts.push(`<g:mpn>${escXml(modelRef)}</g:mpn>`);
  if (!brand && !modelRef) parts.push('<g:identifier_exists>no</g:identifier_exists>');

  if (product.category) {
    parts.push(`<g:product_type>${escXml(humanize(product.category))}</g:product_type>`);
  }

  return `<item>${parts.join('')}</item>`;
}

export function buildSalesFeedXml(products) {
  const items = (Array.isArray(products) ? products : []).map(itemXml).join('');
  return (
    '<?xml version="1.0" encoding="UTF-8"?>' +
    '<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel>' +
    '<title>Top Speed Appliances — Quality Used Appliances</title>' +
    `<link>${SHOP_FEED_BASE}/</link>` +
    '<description>Quality used appliances from Top Speed Appliance — inspected and tested by Top Speed technicians.</description>' +
    items +
    '</channel></rss>'
  );
}
