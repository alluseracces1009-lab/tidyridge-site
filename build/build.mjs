#!/usr/bin/env node
// Tidyridge static page builder. Zero dependencies (Node 18+).
// Each file in build/pages/ starts with an HTML comment holding JSON metadata,
// followed by the page's <main> content. This script wraps it in the shared
// layout (head, header, footer) and writes the result to the repo root.
//   node build/build.mjs          build all pages + sitemap.xml
//   node build/build.mjs --check  fail if any generated file is out of date
//
// Macros available inside pages:
//   {{wa:message}}                  WhatsApp href + data-wa (works without JS)
//   {{icon:name}}                   inline SVG icon from the sprite below
//   {{price:key}}                   approved price from config.js, e.g. ₹3,999
//   {{img:path|alt|sizes|class|eager}} responsive <img> from assets/img/<path>-<w>.webp
//                                   (renders nothing if the asset is missing)
//   <!--if:available:svc-->…<!--/if-->   readiness blocks (also interest|hidden)
//   <!--shown:svc-->…<!--/shown:svc-->   section shown unless the service is hidden (can wrap other blocks)
//   <!--siteonly-->…<!--/siteonly-->     only while every non-website service is hidden (nositeonly: the opposite)
//   page meta "service": when that service is hidden the page becomes a noindex redirect to /websites/
//   <!--if:catalogue-->…<!--/if-->  only when the catalogue is enabled (<!--if:nocatalogue--> too)
//   <!--if:img:path-->…<!--/if-->   only when that image exists (and <!--if:noimg:path-->)
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://tidyridge.in';
const VERSION = '3.0.0';

const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'assets/js/config.js'), 'utf8'), sandbox);
const CFG = sandbox.window.TIDYRIDGE_CONFIG;
const READY = CFG.readiness;
const PRICES = CFG.pricing;
const WA = CFG.contact.whatsapp;
const EMAIL = CFG.contact.email;
const CATALOGUE_ON = !!(CFG.catalogue && CFG.catalogue.enabled);
for (const [k, v] of Object.entries(READY)) if (!['available', 'interest', 'hidden'].includes(v)) throw new Error(`readiness.${k}: bad value ${v}`);

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const waLink = text => `https://wa.me/${WA}?text=${encodeURIComponent(text)}`;
const inr = n => '₹' + Number(n).toLocaleString('en-IN');

const SHOWN = svc => READY[svc] !== 'hidden'; // paused services stay in the code but leave the public site
const SITE_ONLY = !['whatsapp-assistant', 'review-care', 'bundle'].some(SHOWN); // websites-only positioning
const NAV = [
  ...(CATALOGUE_ON ? [['/templates/', 'Work']] : []),
  ['/industries/', 'Industries'],
  ['/industries/sarees/', 'Sarees'],
  ['/websites/', 'Packages'],
  ...(SHOWN('whatsapp-assistant') ? [['/whatsapp-assistant/', 'WhatsApp Assistant']] : []),
  ...(SHOWN('review-care') ? [['/review-care/', 'Review Care']] : []),
  ...(SHOWN('bundle') ? [['/bundle/', 'Bundle']] : []),
  ['/#process', 'Process'],
  ['/about/', 'About'],
];

const ICONS = {
  wa: '<path fill="currentColor" stroke="none" d="M12 2.3C6.6 2.3 2.3 6.6 2.3 11.9c0 1.9.5 3.7 1.5 5.2L2.3 21.7l4.7-1.5c1.5.8 3.2 1.3 5 1.3 5.4 0 9.7-4.3 9.7-9.6S17.4 2.3 12 2.3zm0 17.5c-1.6 0-3.1-.4-4.4-1.3l-.3-.2-2.8.9.9-2.7-.2-.3a7.8 7.8 0 0 1-1.3-4.3c0-4.4 3.6-7.9 8.1-7.9s8.1 3.5 8.1 7.9-3.6 7.9-8.1 7.9zm4.5-5.9c-.2-.1-1.4-.7-1.7-.8-.2-.1-.4-.1-.5.1l-.8.9c-.1.2-.3.2-.5.1-.2-.1-1-.4-2-1.2-.7-.7-1.2-1.4-1.3-1.7-.1-.2 0-.4.1-.5l.4-.4.2-.4v-.4l-.8-1.8c-.2-.4-.4-.4-.5-.4h-.5c-.2 0-.4.1-.7.3-.2.2-.9.9-.9 2.1s.9 2.4 1 2.6c.1.2 1.8 2.7 4.4 3.8.6.3 1.1.4 1.4.5.6.2 1.1.2 1.6.1.5-.1 1.4-.6 1.6-1.1.2-.5.2-1 .2-1.1-.1-.1-.2-.2-.5-.3z"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  bolt: '<path d="M13 3 5 13.5h6L10 21l8-10.5h-6L13 3z"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="m8 12.3 2.8 2.7L16.2 9.5"/>',
  support: '<path d="M4 13v-1a8 8 0 0 1 16 0v1"/><rect x="3" y="13" width="4" height="6" rx="1.5"/><rect x="17" y="13" width="4" height="6" rx="1.5"/><path d="M19 19c0 1.2-1.5 2-4 2h-2"/>',
  monitor: '<rect x="3" y="4" width="18" height="12.5" rx="2"/><path d="M8.5 20h7M12 16.5V20"/>',
  chat: '<path d="M20.5 11.5a8 8 0 0 1-11.7 7.1L4 19.8l1.3-4.3A8 8 0 1 1 20.5 11.5z"/><path d="M8.5 10.5h7M8.5 13.5h4.5"/>',
  star: '<path d="m12 3.2 2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.6l-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5z"/><path d="m3 13 9 5 9-5"/>',
  scissors: '<circle cx="6" cy="7" r="2.6"/><circle cx="6" cy="17" r="2.6"/><path d="M8.2 8.4 20 17M8.2 15.6 20 7"/>',
  clinic: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 8v8M8 12h8"/>',
  cup: '<path d="M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V9z"/><path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16M8 3.5c0 1 1 1.5 1 2.5M12 3.5c0 1 1 1.5 1 2.5"/>',
  dumbbell: '<path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/>',
  doc: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>',
  rupee: '<path d="M7 5h10M7 9h10M7 5c5 0 6 2 6 4s-2 4-6 4l6 6"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.5 5.7 3.5 9s-1 6.3-3.5 9c-2.5-2.7-3.5-5.7-3.5-9S9.5 5.7 12 3z"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.3-4.6L4 8M4 4v4h4M4 13a8 8 0 0 0 14.3 4.6L20 16M20 20v-4h-4"/>',
  phone: '<path d="M6.5 3.5h3l1.5 4-2 1.2a11 11 0 0 0 6.3 6.3l1.2-2 4 1.5v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.5 5.7 2 2 0 0 1 6.5 3.5z"/>',
  shield: '<path d="M12 3 4.5 6v6c0 4.5 3.2 8 7.5 9 4.3-1 7.5-4.5 7.5-9V6L12 3z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
  leaf: '<path d="M5 19c0-8 5-14 15-14 0 10-6 15-14 15"/><path d="M5 19 13 11"/>',
};
const sprite = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">${Object.entries(ICONS).map(([k, v]) => `<symbol id="i-${k}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${v}</symbol>`).join('')}</svg>`;
const icon = (name, cls = 'ico') => { if (!ICONS[name]) throw new Error(`unknown icon ${name}`); return `<svg class="${cls}" aria-hidden="true" focusable="false"><use href="#i-${name}"/></svg>`; };
const mark = `<svg class="mark" viewBox="0 0 32 32" width="34" height="34" aria-hidden="true" focusable="false"><rect width="32" height="32" rx="9" fill="#A3301F"/><rect x="9" y="17" width="4" height="7" rx="2" fill="#F0C2AC"/><rect x="14" y="13" width="4" height="11" rx="2" fill="#F3EEE4"/><rect x="19" y="8" width="4" height="16" rx="2" fill="#fff"/></svg>`;

function webpSize(file) {
  const b = fs.readFileSync(file);
  if (b.toString('ascii', 0, 4) !== 'RIFF' || b.toString('ascii', 8, 12) !== 'WEBP') throw new Error(`${file}: not WebP`);
  const chunk = b.toString('ascii', 12, 16);
  if (chunk === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  if (chunk === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  if (chunk === 'VP8L') { const n = b.readUInt32LE(21); return [1 + (n & 0x3fff), 1 + ((n >> 14) & 0x3fff)]; }
  throw new Error(`${file}: unknown WebP chunk ${chunk}`);
}
function findVariants(rel) {
  const dir = path.join(ROOT, 'assets/img', path.dirname(rel));
  const base = path.basename(rel);
  if (!fs.existsSync(dir)) return [];
  const re = new RegExp(`^${base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(-\\d+)?\\.webp$`);
  const prefix = path.dirname(rel) === '.' ? '' : path.dirname(rel) + '/';
  return fs.readdirSync(dir).filter(f => re.test(f))
    .map(f => { const [w, h] = webpSize(path.join(dir, f)); return { url: `/assets/img/${prefix}${f}`, w, h }; })
    .sort((a, b) => a.w - b.w);
}
const imgExists = rel => findVariants(rel).length > 0;
function img(rel, alt = '', sizes = '100vw', cls = '', eager = '') {
  const v = findVariants(rel);
  if (!v.length) return '';
  const big = v[v.length - 1];
  const fallback = v.find(x => x.w >= 800) || big;
  const srcset = v.length > 1 ? ` srcset="${v.map(x => `${x.url} ${x.w}w`).join(', ')}" sizes="${esc(sizes)}"` : '';
  const load = eager === 'eager' ? ' loading="eager" fetchpriority="high"' : ' loading="lazy"';
  return `<img src="${fallback.url}"${srcset} width="${big.w}" height="${big.h}" alt="${esc(alt)}"${cls ? ` class="${cls}"` : ''}${load} decoding="async">`;
}

function layout(meta, body) {
  const url = SITE + meta.path;
  const robots = meta.noindex ? '<meta name="robots" content="noindex, follow">\n' : '';
  const canonical = meta.noindex ? '' : `<link rel="canonical" href="${meta.canonical ? SITE + meta.canonical : url}">\n`;
  const org = { '@context': 'https://schema.org', '@type': 'ProfessionalService', name: 'Tidyridge', url: SITE + '/', email: EMAIL, telephone: '+91-90356-99022', areaServed: { '@type': 'Country', name: 'India' }, description: SITE_ONLY ? 'Premium, mobile-first websites for Indian brands and local businesses. Built remotely across India.' : 'Websites, WhatsApp enquiry assistants and Google Review Care for local businesses in India. Set up remotely.' };
  const ld = [meta.path === '/' ? org : null, ...(meta.jsonld || [])].filter(Boolean)
    .map(o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`).join('\n');
  const navLinks = NAV.map(([href, label]) => `<li><a href="${href}"${meta.nav === href ? ' aria-current="page"' : ''}>${label}</a></li>`).join('');
  const refresh = meta.redirect ? `<meta http-equiv="refresh" content="0; url=${meta.redirect}">\n` : '';
  return `<!DOCTYPE html>
<html lang="en-IN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${refresh}<title>${esc(meta.title)}</title>
<meta name="description" content="${esc(meta.description)}">
${robots}${canonical}<meta name="theme-color" content="#1A1612">
<script>document.documentElement.classList.add('js')</script>
<link rel="icon" href="/assets/img/favicon.svg" type="image/svg+xml">
<link rel="preload" href="/assets/fonts/instrument-serif-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/inter-tight-latin-var.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/site.css?v=${VERSION}">
<link rel="stylesheet" href="/assets/css/studio.css?v=${VERSION}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Tidyridge">
<meta property="og:title" content="${esc(meta.ogTitle || meta.title)}">
<meta property="og:description" content="${esc(meta.description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}/assets/img/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:locale" content="en_IN">
<meta name="twitter:card" content="summary_large_image">
${ld}
<script src="/assets/js/config.js?v=${VERSION}" defer></script>
<script src="/assets/js/site.js?v=${VERSION}" defer></script>
</head>
<body class="${meta.bodyClass || ''}">
<a class="skip" href="#main">Skip to content</a>
${sprite}
<header class="site-header" id="top">
  <div class="wrap bar">
    <a class="brand" href="/" aria-label="Tidyridge home">${mark}<span translate="no">Tidyridge</span></a>
    <nav class="primary" id="primary-nav" aria-label="Main"><ul>${navLinks}</ul></nav>
    <a class="btn btn-gold btn-sm head-cta" href="/quote/"><span>Get a Quote</span></a>
    <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="primary-nav"><span class="bars" aria-hidden="true"></span><span class="sr">Menu</span></button>
  </div>
</header>
<main id="main" tabindex="-1">
${body.trim()}
</main>
<footer class="site-footer">
  <div class="wrap foot-grid">
    <div class="foot-brand">
      <a class="brand" href="/">${mark}<span translate="no">Tidyridge</span></a>
      <p>${SITE_ONLY ? 'Premium, mobile-first websites for Indian brands and local businesses. Built remotely, anywhere in India.' : 'Professional websites, WhatsApp enquiry assistants and Google Review Care for local businesses. Set up remotely, anywhere in India.'}</p>
      <p class="small">Tidyridge is operated by an individual seller based in Bengaluru, Karnataka.</p>
      <p class="small">Photographs are AI-generated illustrations (OpenAI). Website previews show real Tidyridge templates with fictional demo businesses.</p>
    </div>
    <nav aria-label="Services"><h2 class="foot-h">Services</h2><ul>
      <li><a href="/websites/">Website packages</a></li>
      <li><a href="/industries/">Websites by industry</a></li>
      <li><a href="/industries/sarees/">Saree and textile websites</a></li>
      <li><a href="/quote/">Get a quote</a></li>
${SHOWN('whatsapp-assistant') ? '\n      <li><a href="/whatsapp-assistant/">WhatsApp enquiry assistant</a></li>' : ''}${SHOWN('review-care') ? '\n      <li><a href="/review-care/">Google Review Care</a></li>' : ''}${SHOWN('bundle') ? '\n      <li><a href="/bundle/">The Business Bundle</a></li>' : ''}${CATALOGUE_ON ? '\n      <li><a href="/templates/">Browse designs</a></li>' : ''}
    </ul></nav>
    <nav aria-label="Company"><h2 class="foot-h">Company</h2><ul>
      <li><a href="/about/">About</a></li>
      <li><a href="/contact/">Contact</a></li>
      <li><a href="/#faq">FAQ</a></li>
    </ul></nav>
    <div><h2 class="foot-h">Talk to us</h2><ul>
      <li><a href="${waLink('Hi Tidyridge! I have a question.')}" data-wa="Hi Tidyridge! I have a question." target="_blank" rel="noopener">WhatsApp +91 90356 99022</a></li>
      <li><a href="mailto:${EMAIL}">${EMAIL}</a></li>
    </ul></div>
  </div>
  <div class="wrap foot-legal">
    <span>© 2026 Tidyridge · Bengaluru</span>
    <span class="legal-links"><a href="/refund.html">Refunds</a><a href="/terms.html">Terms</a><a href="/privacy.html">Privacy</a></span>
  </div>
</footer>
<a class="fab" href="${waLink('Hi Tidyridge! I have a question.')}" data-wa="Hi Tidyridge! I have a question." target="_blank" rel="noopener" aria-label="Chat with Tidyridge on WhatsApp">${icon('wa')}</a>
</body>
</html>
`;
}

function render(file) {
  const src = fs.readFileSync(file, 'utf8');
  const m = src.match(/^<!--\s*([\s\S]*?)\s*-->\s*/);
  if (!m) throw new Error(`${file}: missing metadata comment`);
  const meta = JSON.parse(m[1]);
  if (SITE_ONLY) for (const k of ['title', 'description', 'ogTitle']) if (meta[k + 'SiteOnly']) meta[k] = meta[k + 'SiteOnly'];
  let body = src.slice(m[0].length);
  // Section-level blocks (may contain other blocks): <!--shown:svc-->…<!--/shown:svc--> and <!--siteonly-->…<!--/siteonly--> (or nositeonly)
  body = body.replace(/<!--shown:([a-z-]+)-->([\s\S]*?)<!--\/shown:\1-->/g, (_, svc, inner) => {
    if (!(svc in READY)) throw new Error(`${file}: unknown service ${svc}`);
    return SHOWN(svc) ? inner : '';
  });
  body = body.replace(/<!--(no)?siteonly-->([\s\S]*?)<!--\/\1siteonly-->/g, (_, no, inner) => (SITE_ONLY !== !!no) ? inner : '');
  body = body.replace(/<!--if:(available|interest|hidden):([a-z-]+)-->([\s\S]*?)<!--\/if-->/g, (_, state, svc, inner) => {
    if (!(svc in READY)) throw new Error(`${file}: unknown service ${svc}`);
    return READY[svc] === state ? inner : '';
  });
  body = body.replace(/<!--if:(no)?catalogue-->([\s\S]*?)<!--\/if-->/g, (_, no, inner) => (CATALOGUE_ON !== !!no) ? inner : '');
  body = body.replace(/<!--if:(no)?img:([a-z0-9/_-]+)-->([\s\S]*?)<!--\/if-->/g, (_, no, rel, inner) => (imgExists(rel) !== !!no) ? inner : '');
  body = body.replace(/\{\{price:([a-z-]+)\}\}/g, (_, k) => { if (!(k in PRICES)) throw new Error(`${file}: unknown price ${k}`); return inr(PRICES[k]); });
  body = body.replace(/\{\{img:([^}]+)\}\}/g, (_, a) => img(...a.split('|')));
  body = body.replace(/\{\{icon:([a-z]+)\}\}/g, (_, n) => icon(n));
  body = body.replace(/\{\{wa:([^}]+)\}\}/g, (_, t) => `href="${waLink(t)}" data-wa="${esc(t)}" target="_blank" rel="noopener"`);
  if (/\{\{[a-z]+:/.test(body)) throw new Error(`${file}: unresolved macro ${body.match(/\{\{[^}]*\}\}/)[0]}`);
  return { meta, html: layout(meta, body) };
}

const outputs = [];
for (const f of fs.readdirSync(path.join(ROOT, 'build/pages')).filter(f => f.endsWith('.html')).sort()) {
  let { meta, html } = render(path.join(ROOT, 'build/pages', f));
  if (meta.service && !(meta.service in READY)) throw new Error(`${f}: unknown service ${meta.service}`);
  if (meta.service && !SHOWN(meta.service)) { // paused: keep the URL working, send visitors to websites, keep it out of search
    const m2 = { out: meta.out, path: meta.path, redirect: '/websites/', noindex: true, title: 'Tidyridge websites', description: 'This page has moved. See Tidyridge website packages.' };
    html = layout(m2, '<section class="section light"><div class="wrap narrow"><h1>This page has moved.</h1><p class="lede">See our <a href="/websites/">website packages</a>.</p></div></section>');
    meta = m2;
  }
  if (meta.requires === 'catalogue' && !CATALOGUE_ON) { if (meta.out && fs.existsSync(path.join(ROOT, meta.out))) fs.rmSync(path.join(ROOT, meta.out)); continue; } // never publish unfinished pages (and remove a stale copy)
  outputs.push({ meta, file: path.join(ROOT, meta.out), html });
}
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${outputs.filter(o => !o.meta.noindex && !o.meta.redirect).map(o => `  <url><loc>${SITE}${o.meta.path}</loc></url>`).join('\n')}
</urlset>
`;
outputs.push({ file: path.join(ROOT, 'sitemap.xml'), html: sitemap });

const check = process.argv.includes('--check');
let stale = 0;
for (const o of outputs) {
  if (check) {
    const cur = fs.existsSync(o.file) ? fs.readFileSync(o.file, 'utf8') : '';
    if (cur !== o.html) { console.error('out of date:', path.relative(ROOT, o.file)); stale++; }
  } else {
    fs.mkdirSync(path.dirname(o.file), { recursive: true });
    fs.writeFileSync(o.file, o.html);
    console.log('wrote', path.relative(ROOT, o.file));
  }
}
if (check && stale) process.exit(1);
