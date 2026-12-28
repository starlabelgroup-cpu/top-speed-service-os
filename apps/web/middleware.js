// Geo gate — Ramone's order, 2026-12-27 23:53 EST: "Block
// non-Florida traffic at the edge on all sites."
// Top Speed Appliance serves South Florida. Page visits from
// outside Florida are answered at the edge with a branded notice
// and the public phone number, so a mis-located real customer
// always has a way through.
//
// Deliberate exemptions:
// - Search + AI crawlers (Googlebot, GPTBot, ClaudeBot,
//   PerplexityBot, ChatGPT-User, and peers): the engines crawl
//   from outside Florida. Blocking them would erase the sites
//   from Google and from every AI engine's answers — the
//   opposite of the business's discovery program.
// - Machine paths: /api, robots.txt, sitemap.xml, icons, and
//   static assets are not page visits.
const CRAWLER_UA = /(googlebot|adsbot-google|mediapartners-google|google-inspectiontool|google-extended|bingbot|duckduckbot|yandexbot|applebot|facebookexternalhit|twitterbot|linkedinbot|slackbot|telegrambot|whatsapp|petalbot|gptbot|oai-searchbot|chatgpt-user|claudebot|claude-web|anthropic-ai|perplexitybot|perplexity-user|ccbot|cohere-ai|meta-externalagent|amazonbot|bytespider)/i;
const ASSET_PATH = /\.(js|css|png|jpe?g|svg|webp|gif|ico|json|txt|xml|woff2?|mp4|webmanifest|map)$/i;

export function geoGateDecision({ path, ua, country, region }) {
  if (path.startsWith('/api/') || path === '/robots.txt' || path === '/sitemap.xml') return 'pass';
  if (ASSET_PATH.test(path)) return 'pass';
  if (CRAWLER_UA.test(ua || '')) return 'pass';
  if (country === 'US' && region === 'FL') return 'pass';
  return 'block';
}

const BLOCKED_HTML = `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Top Speed Appliance — South Florida Service Area</title>
<style>body{margin:0;font-family:Arial,Helvetica,sans-serif;background:#101014;color:#fff;display:flex;min-height:100vh;align-items:center;justify-content:center;padding:24px;box-sizing:border-box}.card{max-width:520px;text-align:center}.brand{font-size:30px;font-weight:900;letter-spacing:.5px}.brand span{color:#E94362}h1{font-size:22px;margin:18px 0 10px}p{color:#c9cfda;line-height:1.55}.call{display:inline-block;margin-top:16px;background:#E94362;color:#fff;font-weight:800;font-size:20px;padding:14px 26px;border-radius:10px;text-decoration:none}</style>
</head><body><div class="card">
<div class="brand">GET TOP <span>SPEED.</span></div>
<h1>We serve South Florida</h1>
<p>Top Speed Appliance repairs and services appliances across Broward, Palm Beach, and Miami-Dade. This website is available in our South Florida service area.</p>
<p>If you are a South Florida customer seeing this page by mistake, call us and we will take care of you right away:</p>
<a class="call" href="tel:+18444607038">(844) 460-7038</a>
<p style="margin-top:18px;font-size:13px;">Monday–Friday, 8 AM – 7 PM</p>
</div></body></html>`;

export const config = {
  matcher: ['/((?!_vercel).*)'],
};

export default function middleware(request) {
  const url = new URL(request.url);
  const decision = geoGateDecision({
    path: url.pathname,
    ua: request.headers.get('user-agent') || '',
    country: request.headers.get('x-vercel-ip-country') || '',
    region: request.headers.get('x-vercel-ip-country-region') || '',
  });
  if (decision === 'pass') return;
  return new Response(BLOCKED_HTML, {
    status: 403,
    headers: { 'content-type': 'text/html; charset=utf-8', 'x-geo-gate': 'south-florida-only' },
  });
}
