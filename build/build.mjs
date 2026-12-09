#!/usr/bin/env node
// Tidyridge static page builder. Zero dependencies (Node 18+).
// Each file in build/pages/ starts with an HTML comment holding JSON metadata,
// followed by the page's <main> content. This script wraps it in the shared
// layout (head, header, footer) and writes the result to the repo root.
//   node build/build.mjs          build all pages + sitemap.xml
//   node build/build.mjs --check  fail if any generated file is out of date
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://tidyridge.in';
const WA = '919035699022';
const EMAIL = 'tidyridge.briefs@tidyridge.in';
const VERSION = '2.0.0';

// Readiness comes from assets/js/config.js so there is one source of truth.
const cfgSandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), 'assets/js/config.js'), 'utf8'), cfgSandbox);
const READY = cfgSandbox.window.TIDYRIDGE_CONFIG.readiness;
const READY_VALUES = new Set(['available', 'interest', 'hidden']);
for (const [k, v] of Object.entries(READY)) if (!READY_VALUES.has(v)) throw new Error(`readiness.${k}: bad value ${v}`);

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const waLink = text => `https://wa.me/${WA}?text=${encodeURIComponent(text)}`;

const NAV = [
  ['/services/websites/', 'Websites'],
  ['/services/whatsapp-assistant/', 'WhatsApp assistant'],
  ['/services/review-care/', 'Review Care'],
  ['/services/bundle/', 'Bundle'],
  ['/#pricing', 'Pricing'],
  ['/about/', 'About'],
];

const mark = `<svg class="mark" viewBox="0 0 32 32" width="32" height="32" aria-hidden="true" focusable="false"><rect width="32" height="32" rx="9" fill="#1F6F68"/><rect x="9" y="17" width="4" height="7" rx="2" fill="#7FE0C8"/><rect x="14" y="13" width="4" height="11" rx="2" fill="#F0B866"/><rect x="19" y="8" width="4" height="16" rx="2" fill="#fff"/></svg>`;
const waIcon = `<svg class="ico" viewBox="0 0 32 32" aria-hidden="true" focusable="false"><use href="#i-wa"/></svg>`;

const sprite = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><symbol id="i-wa" viewBox="0 0 32 32"><path fill="currentColor" d="M16 3C8.8 3 3 8.7 3 15.8c0 2.5.7 4.9 2 7L3 29l6.4-2c2 1.1 4.3 1.7 6.6 1.7 7.2 0 13-5.7 13-12.8S23.2 3 16 3zm0 23.4c-2.1 0-4.1-.6-5.9-1.7l-.4-.3-3.8 1.2 1.2-3.7-.3-.4a10.4 10.4 0 0 1-1.7-5.7C5.1 9.9 10 5.2 16 5.2s10.9 4.7 10.9 10.6S22 26.4 16 26.4zm6-7.9c-.3-.2-1.9-1-2.2-1.1-.3-.1-.5-.2-.7.2-.2.3-.8 1-1 1.2-.2.2-.4.2-.7.1-.3-.2-1.4-.5-2.6-1.6-1-.9-1.6-1.9-1.8-2.2-.2-.3 0-.5.1-.7l.5-.6c.2-.2.2-.3.3-.6.1-.2 0-.4 0-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.3-1.2 1.1-1.2 2.8s1.2 3.2 1.4 3.5c.2.2 2.4 3.6 5.8 5 .8.4 1.4.6 1.9.7.8.3 1.5.2 2.1.1.6-.1 1.9-.8 2.2-1.5.3-.7.3-1.4.2-1.5-.1-.2-.3-.3-.6-.4z"/></symbol></svg>`;

function layout(meta, body) {
  const url = SITE + meta.path;
  const title = meta.title;
  const robots = meta.noindex ? '<meta name="robots" content="noindex, follow">' : '';
  const canonical = meta.noindex ? '' : `<link rel="canonical" href="${url}">`;
  const org = {
    '@context': 'https://schema.org',
    '@type': 'ProfessionalService',
    name: 'Tidyridge',
    url: SITE + '/',
    email: EMAIL,
    telephone: '+91-90356-99022',
    areaServed: { '@type': 'Country', name: 'India' },
    description: 'Websites, WhatsApp AI enquiry assistants and Google review care for local businesses in India. Set up remotely.',
  };
  const ld = [meta.path === '/' ? org : null, ...(meta.jsonld || [])].filter(Boolean)
    .map(o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`).join('\n');
  const navLinks = NAV.map(([href, label]) => {
    const cur = meta.nav === href ? ' aria-current="page"' : '';
    return `<li><a href="${href}"${cur}>${label}</a></li>`;
  }).join('');
  const demoMsg = 'Hi Tidyridge! I\'d like a free demo for my business.';
  return `<!DOCTYPE html>
<html lang="en-IN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(meta.description)}">
${robots}${canonical}
<meta name="theme-color" content="#0F3B37">
<script>document.documentElement.classList.add('js')</script>
<link rel="icon" href="/assets/img/favicon.svg" type="image/svg+xml">
<link rel="preload" href="/assets/fonts/figtree-latin-var.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/newsreader-latin-var.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/site.css?v=${VERSION}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Tidyridge">
<meta property="og:title" content="${esc(meta.ogTitle || title)}">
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
    <a class="brand" href="/" aria-label="Tidyridge home">${mark}<span>Tidyridge</span></a>
    <nav class="primary" id="primary-nav" aria-label="Main">
      <ul>${navLinks}</ul>
    </nav>
    <a class="btn btn-primary btn-sm head-cta" aria-label="Book a demo on WhatsApp" href="${waLink(demoMsg)}" data-wa="${esc(demoMsg)}" target="_blank" rel="noopener">${waIcon}<span>Book a demo</span></a>
    <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="primary-nav"><span class="bars" aria-hidden="true"></span><span class="sr">Menu</span></button>
  </div>
</header>
<main id="main" tabindex="-1">
${body.trim()}
</main>
<footer class="site-footer">
  <div class="wrap foot-grid">
    <div class="foot-brand">
      <a class="brand" href="/">${mark}<span>Tidyridge</span></a>
      <p>Websites, WhatsApp enquiry assistants and Google review care for local businesses. Set up remotely, anywhere in India.</p>
      <p class="small">Tidyridge is operated by an individual seller based in Bengaluru, Karnataka.</p>
    </div>
    <nav aria-label="Services"><h2 class="foot-h">Services</h2><ul>
      <li><a href="/services/websites/">Business websites</a></li>
      <li><a href="/services/whatsapp-assistant/">WhatsApp AI assistant</a></li>
      <li><a href="/services/review-care/">Google Review Care</a></li>
      <li><a href="/services/bundle/">The Bundle</a></li>
    </ul></nav>
    <nav aria-label="Company"><h2 class="foot-h">Company</h2><ul>
      <li><a href="/about/">About</a></li>
      <li><a href="/contact.html">Contact</a></li>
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
<a class="fab" href="${waLink('Hi Tidyridge! I have a question.')}" data-wa="Hi Tidyridge! I have a question." target="_blank" rel="noopener" aria-label="Chat with Tidyridge on WhatsApp">${waIcon}</a>
</body>
</html>
`;
}

function parse(file) {
  const src = fs.readFileSync(file, 'utf8');
  const m = src.match(/^<!--\s*([\s\S]*?)\s*-->\s*/);
  if (!m) throw new Error(`${file}: missing metadata comment`);
  const meta = JSON.parse(m[1]);
  let body = src.slice(m[0].length);
  // <!--if:available:svc--> ... <!--/if--> and <!--if:interest:svc--> ... <!--/if-->
  body = body.replace(/<!--if:(available|interest|hidden):([a-z-]+)-->([\s\S]*?)<!--\/if-->/g, (_, state, svc, inner) => {
    if (!(svc in READY)) throw new Error(`${file}: unknown service ${svc}`);
    return READY[svc] === state ? inner : '';
  });
  // {{wa:message}} -> WhatsApp href + data attribute (keeps no-JS fallback working)
  body = body.replace(/\{\{wa:([^}]+)\}\}/g, (_, t) => `href="${waLink(t)}" data-wa="${esc(t)}" target="_blank" rel="noopener"`);
  body = body.replace(/\{\{icon:wa\}\}/g, waIcon);
  return { meta, body };
}

const pagesDir = path.join(ROOT, 'build/pages');
const outputs = [];
for (const f of fs.readdirSync(pagesDir).filter(f => f.endsWith('.html')).sort()) {
  const { meta, body } = parse(path.join(pagesDir, f));
  outputs.push({ meta, file: path.join(ROOT, meta.out), html: layout(meta, body) });
}
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${outputs.filter(o => !o.meta.noindex).map(o => `  <url><loc>${SITE}${o.meta.path}</loc></url>`).join('\n')}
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
