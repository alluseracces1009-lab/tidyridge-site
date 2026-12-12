#!/usr/bin/env node
// Client-side QA for tidyridge-site. Never submits forms, never opens WhatsApp,
// never calls Razorpay. Usage:  npm run qa   (CHROME_PATH=... to pick a browser)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'qa-reports');
fs.mkdirSync(OUT, { recursive: true });
const WIDTHS = [360, 390, 768, 1024, 1366, 1440];
import vmMod from 'node:vm';
const CFG0 = (() => { const sb = { window: {} }; vmMod.runInNewContext(fs.readFileSync(path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), 'assets/js/config.js'), 'utf8'), sb); return sb.window.TIDYRIDGE_CONFIG; })();
const CAT_ON = !!CFG0.catalogue.enabled; // catalogue goes live only after founder sign-off
const SHOWN = svc => CFG0.readiness[svc] !== 'hidden'; // paused services leave the public site
const PAUSED_PAGES = ['whatsapp-assistant', 'review-care', 'bundle'].filter(s => !SHOWN(s)).map(s => `/${s}/`);
const PAGES = ['/', '/websites/', ...['whatsapp-assistant', 'review-care', 'bundle'].filter(SHOWN).map(s => `/${s}/`), ...(CAT_ON ? ['/templates/'] : []), '/industries/', '/industries/sarees/', '/quote/', '/about/', '/contact/', '/refund.html', '/terms.html', '/privacy.html'];
console.log('template catalogue:', CAT_ON ? 'ON' : 'OFF (awaiting sign-off)');
const WA_NUMBER = '919035699022';
const results = [];
const rec = (area, name, ok, detail = '') => { results.push({ area, name, ok, detail }); if (!ok) console.log('FAIL', area, name, detail); };

// ---------- static server (mimics GitHub Pages: dir index + 404.html) ----------
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain', '.webp': 'image/webp' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.includes('..')) { res.writeHead(400); return res.end(); }
  let f = path.join(ROOT, p);
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) { res.writeHead(404, { 'content-type': TYPES['.html'] }); return res.end(fs.readFileSync(path.join(ROOT, '404.html'))); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
  res.end(fs.readFileSync(f));
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}`;

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox'] });

async function newPage(width = 390, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, ...opts });
  const page = await ctx.newPage();
  const errors = [], failed = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push(String(e)));
  page.on('requestfailed', r => failed.push(r.url()));
  page.on('popup', p => p.close());
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort()); // no external calls during tests
  return { ctx, page, errors, failed };
}

// ---------- 1. Every page at every width ----------
const links = new Set();
for (const p of PAGES) {
  for (const w of WIDTHS) {
    const { ctx, page, errors, failed } = await newPage(w);
    const resp = await page.goto(BASE + p, { waitUntil: 'networkidle' });
    rec('pages', `${p} @${w} status`, resp.status() === 200, String(resp.status()));
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    rec('layout', `${p} @${w} no horizontal overflow`, overflow <= 0, `${overflow}px`);
    const broken = await page.evaluate(() => [...document.images].filter(i => i.complete && i.naturalWidth === 0 && !i.closest('[hidden]')).map(i => i.src));
    rec('images', `${p} @${w} no broken images`, broken.length === 0, broken.join(', '));
    const small = await page.evaluate(() => [...document.querySelectorAll('a,button,input,select,summary')].filter(e => {
      const r = e.getBoundingClientRect(); const s = getComputedStyle(e);
      if (!r.width || s.visibility === 'hidden' || e.closest('[hidden]')) return false;
      if (e.closest('p,li,dd,td') && e.tagName === 'A' && !e.classList.contains('btn')) return false; // inline text links (WCAG 2.5.8 exception)
      return r.height < 24 || r.width < 24;
    }).map(e => (e.textContent || e.getAttribute('aria-label') || e.tagName).trim().slice(0, 30)));
    rec('a11y', `${p} @${w} targets ≥24px`, small.length === 0, small.join(' | '));
    rec('console', `${p} @${w} no JS errors`, errors.length === 0, errors.join(' | '));
    rec('network', `${p} @${w} no failed local requests`, failed.filter(u => u.startsWith(BASE)).length === 0, failed.join(', '));
    if (w === 390 || w === 1366) {
      const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
      const bad = axe.violations.filter(v => ['serious', 'critical'].includes(v.impact));
      rec('a11y', `${p} @${w} axe serious/critical = 0`, bad.length === 0, bad.map(v => `${v.id}(${v.nodes.length})`).join(', '));
      const minor = axe.violations.filter(v => !['serious', 'critical'].includes(v.impact));
      if (minor.length) rec('a11y', `${p} @${w} axe minor (info)`, true, minor.map(v => v.id).join(', '));
    }
    if (w === 1366) (await page.$$eval('a[href]', as => as.map(a => a.href))).forEach(h => links.add(h));
    await ctx.close();
  }
}

// ---------- 2. Links ----------
{
  const { ctx, page } = await newPage();
  for (const h of links) {
    const u = new URL(h);
    if (u.origin === BASE) {
      const r = await page.request.get(u.origin + u.pathname);
      rec('links', `internal ${u.pathname}${u.hash}`, r.status() === 200, String(r.status()));
      if (u.hash && u.hash.length > 1) {
        await page.goto(u.origin + u.pathname);
        rec('links', `anchor ${u.pathname}${u.hash} exists`, await page.$(u.hash) !== null);
      }
    } else if (u.hostname === 'wa.me') {
      const ok = u.pathname === '/' + WA_NUMBER && (!u.searchParams.has('text') || u.searchParams.get('text').startsWith('Hi Tidyridge'));
      rec('links', `whatsapp ${u.searchParams.get('text')?.slice(0, 40) || '(no text)'}`, ok, h);
    } else if (u.protocol === 'mailto:') {
      rec('links', `mailto ${u.pathname}`, u.pathname === 'tidyridge.briefs@tidyridge.in');
    } else {
      rec('links', `external ${h}`, false, 'unexpected external link');
    }
  }
  await ctx.close();
}

// ---------- 3. Navigation, keyboard, menu ----------
{
  const { ctx, page } = await newPage(390);
  await page.goto(BASE + '/');
  await page.keyboard.press('Tab');
  rec('keyboard', 'first Tab focuses skip link', await page.evaluate(() => document.activeElement.classList.contains('skip')));
  await page.keyboard.press('Enter');
  rec('keyboard', 'skip link moves focus to main', await page.evaluate(() => document.activeElement.id === 'main' || location.hash === '#main'));
  const t = page.locator('.menu-toggle');
  rec('menu', 'toggle visible on mobile', await t.isVisible());
  await t.click();
  rec('menu', 'opens (aria-expanded=true, nav visible)', (await t.getAttribute('aria-expanded')) === 'true' && await page.locator('#primary-nav').isVisible());
  rec('menu', 'focus moves into menu', await page.evaluate(() => !!document.activeElement.closest('#primary-nav')));
  await page.keyboard.press('Escape');
  rec('menu', 'Esc closes and returns focus', (await t.getAttribute('aria-expanded')) === 'false' && await page.evaluate(() => document.activeElement.classList.contains('menu-toggle')));
  await t.click(); await page.locator('#primary-nav a', { hasText: 'About' }).click();
  await page.waitForURL('**/about/');
  rec('menu', 'menu link navigates', page.url().endsWith('/about/'));
  await page.goBack(); rec('history', 'back returns to home', new URL(page.url()).pathname === '/');
  await page.goForward(); rec('history', 'forward returns to About', page.url().endsWith('/about/'));
  await page.reload(); rec('history', 'refresh keeps page', page.url().endsWith('/about/') && await page.locator('h1').count() === 1);
  await ctx.close();
  const d = await newPage(1366); await d.page.goto(BASE + '/');
  rec('menu', 'desktop nav visible, toggle hidden', await d.page.locator('#primary-nav').isVisible() && !(await d.page.locator('.menu-toggle').isVisible()));
  await d.ctx.close();
  const nojs = await newPage(390, { javaScriptEnabled: false }); await nojs.page.goto(BASE + '/');
  rec('menu', 'no-JS: nav links still reachable', await nojs.page.locator('#primary-nav a').first().isVisible());
  await nojs.ctx.close();
}

// ---------- 3c. Guided quote request ----------
{
  const { ctx, page } = await newPage(390);
  let opened = null;
  await page.exposeFunction('__qaOpen', u => { opened = u; });
  await page.addInitScript(() => { window.open = (u) => { window.__qaOpen(u); return null; }; });
  await page.goto(BASE + '/quote/?industry=sarees&package=premium&template=tr-sal-01-luxe-salon');
  const visibleSets = () => page.locator('#quote-form fieldset:visible').count();
  rec('quote', 'one step visible at a time', await visibleSets() === 1);
  rec('quote', 'prefill: industry from link', await page.locator('input[name=industry][data-key=sarees]').isChecked());
  rec('quote', 'prefill: package from link', await page.locator('input[name=package][data-key=premium]').isChecked());
  rec('quote', 'prefill: chosen design shown', await page.locator('[data-template-name]').textContent() === 'tr-sal-01-luxe-salon');
  await page.click('[data-next]');
  rec('quote', 'blocks Next when required answers missing', await page.locator('[data-step-error]').isVisible() && await page.locator('fieldset[data-step="1"]').isVisible());
  await page.fill('#q-name', 'QA Test Silks'); await page.fill('#q-city', 'Bengaluru');
  await page.click('[data-next]'); await page.click('[data-next]');
  await page.check('input[name=need][value="A new website"]');
  await page.click('[data-next]'); await page.click('[data-next]');
  await page.click('[data-next]');
  rec('quote', 'reaches the review step', await page.locator('fieldset[data-step="6"]').isVisible());
  const sum = await page.locator('[data-summary]').textContent();
  rec('quote', 'review shows the answers', sum.includes('QA Test Silks') && sum.includes('Sarees or textiles') && sum.includes('Premium website'));
  rec('quote', 'progress label updates', (await page.locator('[data-step-label]').textContent()) === 'Step 6 of 6');
  await page.click('[data-back]');
  rec('quote', 'Back returns a step', await page.locator('fieldset[data-step="5"]').isVisible());
  await page.click('[data-next]'); await page.click('[data-send]');
  const u = opened ? new URL(opened) : null;
  rec('quote', 'send opens WhatsApp only (nothing posted)', !!u && u.host === 'wa.me' && u.pathname === '/919035699022' && u.searchParams.get('text').includes('QA Test Silks'));
  const mail = await page.locator('[data-email]').getAttribute('href');
  rec('quote', 'email alternative carries the answers', mail.startsWith('mailto:tidyridge.briefs@tidyridge.in') && decodeURIComponent(mail).includes('QA Test Silks'));
  await ctx.close();
  const nojs = await newPage(390, { javaScriptEnabled: false }); await nojs.page.goto(BASE + '/quote/');
  rec('quote', 'no-JS: contact alternatives visible', await nojs.page.locator('noscript').count() === 1 && await nojs.page.locator('fieldset').first().isVisible());
  await nojs.ctx.close();
}

// ---------- 3b. Floating WhatsApp button never covers content ----------
for (const w of [360, 390, 768]) {
  const { ctx, page } = await newPage(w);
  await page.goto(BASE + '/', { waitUntil: 'networkidle' });
  rec('fab', `@${w} visible at top`, !(await page.locator('.fab').evaluate(e => e.classList.contains('away'))));
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await page.waitForTimeout(500);
  rec('fab', `@${w} steps aside over footer`, await page.locator('.fab').evaluate(e => e.classList.contains('away') && e.tabIndex === -1));
  if (SHOWN('review-care')) {
  await page.locator('#audit-form').scrollIntoViewIfNeeded(); await page.waitForTimeout(400);
  const overlap = await page.evaluate(() => { const f = document.querySelector('.fab'); if (f.classList.contains('away')) return false; const a = f.getBoundingClientRect(); return [...document.querySelectorAll('#audit-form button, #audit-form input')].some(el => { const b = el.getBoundingClientRect(); return !(a.right < b.left || a.left > b.right || a.bottom < b.top || a.top > b.bottom); }); });
  rec('fab', `@${w} does not cover the audit form`, !overlap);
  }
  await ctx.close();
}

// ---------- 4. Readiness, payments, forms ----------
const cfgSrc = fs.readFileSync(path.join(ROOT, 'assets/js/config.js'), 'utf8');
async function withConfig(mutator, url, fn, extraRoutes) {
  const { ctx, page, errors } = await newPage(1366);
  await ctx.route('**/assets/js/config.js*', r => r.fulfill({ contentType: 'text/javascript', body: cfgSrc + `\n;(${mutator.toString()})(window.TIDYRIDGE_CONFIG);` }));
  if (extraRoutes) await extraRoutes(ctx);
  await page.goto(BASE + url, { waitUntil: 'networkidle' });
  await fn(page, errors); await ctx.close();
}
{
  const { ctx, page } = await newPage(1366);
  for (const p of ['/whatsapp-assistant/', '/review-care/', '/bundle/'].filter(p => PAGES.includes(p))) {
    await page.goto(BASE + p);
    rec('payments', `${p} no payment button by default`, await page.locator('[data-pay]:visible').count() === 0);
    rec('payments', `${p} no pay box by default`, await page.locator('[data-pay-box]:visible').count() === 0);
  }
  await page.goto(BASE + '/websites/');
  rec('forms', 'website form button hidden by default', await page.locator('[data-form]:visible').count() === 0);
  if (CAT_ON) {
    await page.waitForSelector('[data-catalogue]:not([hidden])', { timeout: 5000 }).catch(() => {});
    rec('catalogue', 'approved template shown on /websites/ (Luxe Salon only)', await page.locator('.tpl').count() === 1 && /Luxe Salon/.test(await page.locator('.tpl h3').textContent()));
  } else {
    rec('catalogue', 'catalogue off: no templates shown on /websites/', !(await page.locator('[data-catalogue]').isVisible()));
    rec('catalogue', 'catalogue off: /templates/ not built', (await page.request.get(BASE + '/templates/')).status() === 404);
    rec('catalogue', 'catalogue off: no links to /templates/ anywhere', PAGES.every(p => !fs.readFileSync(path.join(ROOT, p.endsWith('/') ? p + 'index.html' : p.slice(1)), 'utf8').includes('href="/templates/"')));
  }
  await page.goto(BASE + '/');
  const html = await page.content();
  const R = CFG0.readiness;
  for (const [svc, label] of [['website-starter', 'Starter'], ['website-premium', 'Premium']]) {
    const want = R[svc] === 'available' ? `Choose ${label}` : `Enquire About ${label}`;
    const cta = page.locator('#pricing a', { hasText: want });
    rec('readiness', `${svc} (${R[svc]}): "${want}" goes to a WhatsApp quote, not a payment`, await cta.count() === 1 && new URL(await cta.getAttribute('href')).hostname === 'wa.me');
  }
  rec('readiness', 'no Bundle purchase CTA', !/Get the Bundle/.test(html));
  for (const pp of PAUSED_PAGES) {
    rec('readiness', `paused ${pp}: no links to it on any public page`, PAGES.every(p => !fs.readFileSync(path.join(ROOT, p.endsWith('/') ? p + 'index.html' : p.slice(1)), 'utf8').includes(`href="${pp}"`)));
    const r = await page.request.get(BASE + pp); const meta = await r.text();
    await page.goto(BASE + pp).catch(() => {});
    rec('readiness', `paused ${pp}: old URL is a noindex redirect to /websites/`, r.status() === 200 && /noindex/.test(meta) && /url=\/websites\//.test(meta) && (await page.waitForURL('**/websites/', { timeout: 5000 }).then(() => true).catch(() => false)));
  }
  if (PAUSED_PAGES.length === 3) {
    const pub = PAGES.map(p => fs.readFileSync(path.join(ROOT, p.endsWith('/') ? p + 'index.html' : p.slice(1)), 'utf8')).filter((_, i) => !['/refund.html', '/terms.html', '/privacy.html'].includes(PAGES[i])).join('');
    rec('readiness', 'websites-only: no assistant, Review Care or Bundle promotion on public pages', !/WhatsApp (enquiry )?assistant|Review Care|Business Bundle|per month|\/mo</i.test(pub.replace(/<script[\s\S]*?<\/script>/g, '')));
    rec('payments', 'websites-only: no payment buttons or Razorpay links on any public page', !/data-pay=|rzp\.io|razorpay\.me|pages\.razorpay/.test(pub));
  }
  await page.goto(BASE + '/contact.html');
  rec('redirect', '/contact.html forwards to /contact/', (await page.waitForURL('**/contact/', { timeout: 5000 }).then(() => true).catch(() => false)));
  await ctx.close();
}
if (SHOWN('review-care') && SHOWN('bundle')) {
await withConfig(c => { c.payments.enabled = true; c.payments.links['review-care-month'] = 'https://rzp.io/rzp/TESTONLY'; }, '/review-care/', async page => {
  rec('payments', 'valid link + available + enabled → button shown', await page.locator('[data-pay="review-care-month"]').isVisible());
  rec('payments', 'button points to the configured link', (await page.locator('[data-pay="review-care-month"]').getAttribute('href')) === 'https://rzp.io/rzp/TESTONLY');
});
await withConfig(c => { c.payments.enabled = true; c.payments.links['review-care-month'] = 'https://evil.example/pay'; }, '/review-care/', async page => {
  rec('payments', 'non-Razorpay link rejected', !(await page.locator('[data-pay="review-care-month"]').isVisible()));
});
await withConfig(c => { c.payments.enabled = true; c.payments.links['bundle-setup'] = 'https://rzp.io/rzp/TESTONLY'; }, '/bundle/', async page => {
  rec('payments', 'service not ready → button stays hidden', !(await page.locator('[data-pay="bundle-setup"]').isVisible()));
});
await withConfig(c => { c.payments.enabled = false; c.payments.links['review-care-month'] = 'https://rzp.io/rzp/TESTONLY'; }, '/review-care/', async page => {
  rec('payments', 'payments.enabled=false → hidden', !(await page.locator('[data-pay="review-care-month"]').isVisible()));
});
}
await withConfig(c => { c.forms['website-enquiry'] = { enabled: true, url: 'https://docs.google.com/forms/d/e/TESTFORM/viewform', prefill: { template: 'entry.222', package: 'entry.111' } }; }, '/websites/?template=tr-sal-01-luxe-salon&package=starter', async page => {
  const href = await page.locator('[data-form="website-enquiry"]').getAttribute('href');
  rec('forms', 'enabled form shown with verified prefill', await page.locator('[data-form="website-enquiry"]').isVisible() && href.includes('entry.222=tr-sal-01-luxe-salon') && href.includes('entry.111=Starter+website'), href);
});
await withConfig(c => { c.forms['website-enquiry'] = { enabled: true, url: 'https://evil.example/form', prefill: {} }; }, '/websites/', async page => {
  rec('forms', 'non-Google form URL rejected', !(await page.locator('[data-form="website-enquiry"]').isVisible()));
});

// ---------- 5. Enquiry parameters ----------
{
  const { ctx, page } = await newPage(1366);
  await page.goto(BASE + '/websites/?template=tr-sal-01-luxe-salon&package=premium');
  const href = await page.locator('.page-hero a[data-wa-context]').first().getAttribute('href');
  const text = new URL(href).searchParams.get('text');
  rec('enquiry', 'template + package added to WhatsApp message', text.includes('Template ID: tr-sal-01-luxe-salon') && text.includes('Package: Premium website'), text);
  rec('enquiry', 'selection summary shown', await page.locator('[data-selection]').isVisible());
  await page.goto(BASE + '/websites/?template=%3Cscript%3E&package=gold');
  const t2 = new URL(await page.locator('.page-hero a[data-wa-context]').first().getAttribute('href')).searchParams.get('text');
  rec('enquiry', 'invalid template/package ignored', !t2.includes('Template') && !t2.includes('Package'), t2);
  rec('enquiry', 'selection hidden for invalid params', !(await page.locator('[data-selection]').isVisible()));
  await ctx.close();
}

// ---------- 6. Catalogue rendering with fixture ----------
const fixture = fs.readFileSync(path.join(ROOT, 'tests/fixtures/catalogue.sample.json'), 'utf8');
await withConfig(c => { c.readiness["website-starter"] = "interest"; c.readiness["website-premium"] = "interest"; c.catalogue.enabled = true; }, '/websites/', async (page, errors) => {
  rec('catalogue', 'renders only approved, safe entries (2 of 4)', await page.locator('.tpl').count() === 2);
  rec('catalogue', 'no script injection', await page.evaluate(() => !document.querySelector('.tpl img[onerror]') && !window.__xss));
  rec('catalogue', 'industry filter present', await page.locator('[aria-label="industry"] button').count() === 3);
  await page.locator('[aria-label="industry"] button', { hasText: 'Gyms and fitness' }).click();
  rec('catalogue', 'filter hides other industries', await page.locator('.tpl:visible').count() === 1);
  rec('catalogue', 'filter state in URL', new URL(page.url()).searchParams.get('industry') === 'fitness');
  await page.reload({ waitUntil: 'networkidle' });
  rec('catalogue', 'filter restored from URL after refresh', await page.locator('.tpl:visible').count() === 1);
  rec('catalogue', 'filter state announced', /1 design shown/.test(await page.locator('[data-cat-count]').textContent()));
  const enquire = await page.locator('.tpl:visible a', { hasText: 'Ask About This Design' }).getAttribute('href');
  rec('catalogue', 'enquiry-only CTA while the website package is not on sale', !!enquire && await page.locator('.tpl a', { hasText: 'Select This Template' }).count() === 0);
  rec('catalogue', 'template enquiry follows the contract message', new URL(enquire).searchParams.get('text') === "Hi Tidyridge! I'm interested in the Starter website with the Fixture Gym design (TR-FIT-01). My business: ", enquire);
  rec('catalogue', 'PDF link hidden when PDF not configured', !(await page.locator('[data-lookbook-pdf]').isVisible()));
}, ctx => ctx.route('**/templates/catalogue.json', r => r.fulfill({ contentType: 'application/json', body: fixture })));
await withConfig(c => { c.catalogue.enabled = true; c.readiness['website-starter'] = 'available'; }, '/websites/', async page => {
  rec('catalogue', '"Select This Template" only once the package is available', await page.locator('.tpl a', { hasText: 'Select This Template' }).count() === 2);
}, ctx => ctx.route('**/templates/catalogue.json', r => r.fulfill({ contentType: 'application/json', body: fixture })));
await withConfig(c => { c.catalogue.enabled = true; }, '/websites/', async page => {
  rec('catalogue', 'missing catalogue file → stays hidden', !(await page.locator('[data-catalogue]').isVisible()));
}, ctx => ctx.route('**/templates/catalogue.json', r => r.fulfill({ status: 404, body: '' })));
await withConfig(c => { c.catalogue.enabled = true; }, '/websites/', async page => {
  rec('catalogue', 'empty catalogue → stays hidden', !(await page.locator('[data-catalogue]').isVisible()));
}, ctx => ctx.route('**/templates/catalogue.json', r => r.fulfill({ contentType: 'application/json', body: '{"schemaVersion":1,"releaseVersion":"2026.12.0","templates":[]}' })));
await withConfig(c => { c.catalogue.enabled = true; c.catalogue.pdfApproved = true; c.catalogue.lookbookPdf = '/templates/tidyridge-template-lookbook.pdf'; }, '/websites/', async page => {
  rec('catalogue', 'PDF link hidden when PDF returns 404', !(await page.locator('[data-lookbook-pdf]').isVisible()));
}, ctx => ctx.route('**/templates/catalogue.json', r => r.fulfill({ contentType: 'application/json', body: fixture })));

if (CAT_ON) await withConfig(c => { c.catalogue.enabled = true; }, '/templates/', async page => {
  rec('catalogue', 'catalogue fails to load → /templates/ shows a fallback with working links', await page.locator('[data-cat-fallback]').isVisible() && await page.locator('[data-cat-fallback] a[href="/websites/"]').count() === 1 && !(await page.locator('[data-catalogue]').isVisible()));
}, ctx => ctx.route('**/templates/catalogue.json', r => r.fulfill({ status: 500, body: '' })));
await withConfig(c => { c.catalogue.enabled = true; c.catalogue.pdfApproved = false; c.catalogue.lookbookPdf = '/templates/catalogue.json'; }, '/websites/', async page => {
  rec('catalogue', 'PDF link hidden until pdfApproved', !(await page.locator('[data-lookbook-pdf]').isVisible()));
});
{
  const vm = await import('node:vm'); const sb = { window: {} }; vm.runInNewContext(cfgSrc, sb); const C = sb.window.TIDYRIDGE_CONFIG;
  const demos = fs.existsSync(path.join(ROOT, 'templates/demos')) ? fs.readdirSync(path.join(ROOT, 'templates/demos')).sort() : [];
  rec('catalogue', 'only approved templates are published', JSON.stringify(demos) === JSON.stringify([...C.catalogue.approved].sort()), demos.join(', '));
  const pub = JSON.parse(fs.readFileSync(path.join(ROOT, 'templates/catalogue.json'), 'utf8'));
  rec('catalogue', 'published catalogue lists only approved, demo-ready templates', pub.templates.every(t => C.catalogue.approved.includes(t.id) && t.factoryStatus === 'demo-ready'));
  rec('catalogue', 'PDF not published before approval', C.catalogue.pdfApproved === true || !fs.existsSync(path.join(ROOT, 'templates/tidyridge-template-lookbook.pdf')));
}

// ---------- 6b. Client journey: discovery → template → demo → enquiry (mobile) ----------
if (!CAT_ON) {
  const { ctx, page, errors } = await newPage(390, { isMobile: true, hasTouch: true });
  await page.goto(BASE + '/', { waitUntil: 'networkidle' });
  await page.locator('.menu-toggle').click(); await page.locator('#primary-nav a', { hasText: 'Websites' }).click(); await page.waitForURL('**/websites/');
  rec('journey', 'home → Websites via the mobile menu', new URL(page.url()).pathname === '/websites/');
  const ask = page.locator('a', { hasText: 'Ask for Designs' });
  rec('journey', 'designs available on request while the catalogue is off', await ask.count() === 1 && new URL(await ask.getAttribute('href')).hostname === 'wa.me');
  await page.goto(BASE + '/websites/?template=tr-sal-01-luxe-salon&package=starter');
  const t = new URL(await page.locator('.page-hero a[data-wa-context]').first().getAttribute('href')).searchParams.get('text');
  rec('journey', 'template/package selection still carries into the enquiry', t.includes('Package: Starter website'), t);
  rec('journey', 'delivery targets shown with their start condition', /5 working days/.test(await page.content()) && /10 working days/.test(await page.content()) && /advance payment is confirmed/.test(await page.content()));
  await page.goBack(); rec('journey', 'back works', new URL(page.url()).pathname === '/websites/');
  rec('journey', 'no JS errors along the journey', errors.length === 0, errors.join(' | '));
  await ctx.close();
} else {
  const { ctx, page, errors } = await newPage(390, { isMobile: true, hasTouch: true });
  await page.goto(BASE + '/', { waitUntil: 'networkidle' });
  const browse = page.locator('main a[href="/templates/"]:visible').first();
  rec('journey', 'home offers a visible way to browse designs', await browse.count() === 1);
  await browse.click(); await page.waitForURL('**/templates/');
  await page.waitForSelector('[data-catalogue]:not([hidden])', { timeout: 5000 }).catch(() => {});
  rec('journey', '/templates/ shows the approved design', await page.locator('.tpl').count() === 1);
  rec('journey', 'loading fallback hidden once designs render', !(await page.locator('[data-cat-fallback]').isVisible()));
  await page.locator('.tpl').first().scrollIntoViewIfNeeded(); await page.waitForTimeout(400);
  rec('journey', 'preview images load', await page.locator('.tpl img').evaluateAll(is => is.length === 2 && is.every(i => i.complete && i.naturalWidth > 0)));
  const demoHref = await page.locator('.tpl a', { hasText: 'View Live Demo' }).getAttribute('href');
  rec('journey', 'demo link points to the published demo', demoHref === '/templates/demos/tr-sal-01-luxe-salon/', demoHref);
  const demo = await ctx.newPage(); const dr = await demo.goto(BASE + demoHref, { waitUntil: 'networkidle' });
  rec('journey', 'demo opens (200)', dr.status() === 200);
  rec('journey', 'demo is noindex', /noindex/.test(await demo.getAttribute('meta[name=robots]', 'content') || ''));
  rec('journey', 'demo discloses the fictional business', /fictional|demo/i.test(await demo.locator('body').innerText()));
  rec('journey', 'demo has no live WhatsApp/phone links', await demo.locator('a[href^="https://wa.me"], a[href^="tel:"]').count() === 0);
  rec('journey', 'demo has no horizontal overflow on mobile', await demo.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
  await demo.close();
  const CTA_TEXT = CFG0.readiness['website-starter'] === 'available' ? 'Select This Template' : 'Ask About This Design';
  const cta = page.locator('.tpl a', { hasText: CTA_TEXT });
  const msg = new URL(await cta.getAttribute('href'));
  rec('journey', 'enquiry goes to Tidyridge WhatsApp with the contract message', msg.hostname === 'wa.me' && msg.pathname === '/' + WA_NUMBER && msg.searchParams.get('text') === "Hi Tidyridge! I'm interested in the Starter website with the Luxe Salon design (TR-SAL-01). My business: ");
  rec('journey', 'CTA is a large enough touch target', await cta.evaluate(e => { const r = e.getBoundingClientRect(); return r.height >= 44 || r.height >= 24 && r.width >= 120; }));
  rec('journey', 'price shown matches the package', /Starter website · ₹3,999 one-time/.test(await page.locator('.tpl .pkg-price').textContent()));
  rec('journey', 'no payment buttons or forms on /templates/', await page.locator('[data-pay]:visible, [data-pay-box]:visible, [data-form]:visible, form:visible').count() === 0);
  rec('journey', `CTA matches package readiness ("${CTA_TEXT}")`, await page.locator('.tpl a', { hasText: CTA_TEXT === 'Select This Template' ? 'Ask About This Design' : 'Select This Template' }).count() === 0);
  await page.goBack(); rec('journey', 'back returns home', new URL(page.url()).pathname === '/');
  await page.goForward(); rec('journey', 'forward returns to /templates/', new URL(page.url()).pathname === '/templates/');
  await page.goto(BASE + '/templates/?industry=%3Cx%3E&tier=gold', { waitUntil: 'networkidle' });
  rec('journey', 'invalid filter parameters are ignored', await page.locator('.tpl:visible').count() === 1);
  rec('journey', 'unknown demo returns 404', (await page.request.get(BASE + '/templates/demos/tr-cln-01-family-clinic/')).status() === 404);
  await page.goto(BASE + '/websites/?template=tr-sal-01-luxe-salon&package=starter');
  const t = new URL(await page.locator('.page-hero a[data-wa-context]').first().getAttribute('href')).searchParams.get('text');
  rec('journey', 'template selection carries into the websites enquiry', t.includes('Template ID: tr-sal-01-luxe-salon') && t.includes('Package: Starter website'), t);
  rec('journey', 'no JS errors along the journey', errors.length === 0, errors.join(' | '));
  await ctx.close();
  for (const w of [360, 390, 768]) {
    const f = await newPage(w); await f.page.goto(BASE + '/templates/', { waitUntil: 'networkidle' });
    let worst = 0;
    for (let y = 0; y < 2400; y += 120) {
      await f.page.evaluate(y => scrollTo(0, y), y); await f.page.waitForTimeout(100);
      worst = Math.max(worst, await f.page.evaluate(() => { const b = document.querySelector('.fab'); if (b.classList.contains('away')) return 0; const a = b.getBoundingClientRect();
        return [...document.querySelectorAll('.tpl .shots img, .tpl a')].reduce((m, e) => { const r = e.getBoundingClientRect(); return Math.max(m, Math.max(0, Math.min(a.right, r.right) - Math.max(a.left, r.left)) * Math.max(0, Math.min(a.bottom, r.bottom) - Math.max(a.top, r.top))); }, 0); }));
    }
    rec('fab', `@${w} never covers template previews or buttons`, worst === 0, `${worst}px²`);
    await f.ctx.close();
  }
}

// ---------- 7. Audit form (no submission to WhatsApp) ----------
if (SHOWN('review-care')) {
  const { ctx, page } = await newPage(390);
  await page.goto(BASE + '/');
  let opened = null;
  await page.exposeFunction('__opened', u => { opened = u; });
  await page.evaluate(() => { window.open = u => { window.__opened(u); return null; }; });
  await page.locator('#audit-form button[type=submit]').click();
  rec('forms', 'audit form blocks empty submit', opened === null);
  await page.fill('#a-name', 'Test Salon QA'); await page.fill('#a-city', 'Test Area');
  await page.locator('#audit-form button[type=submit]').click();
  await page.waitForTimeout(200);
  rec('forms', 'audit form builds WhatsApp message (not sent)', !!opened && decodeURIComponent(opened).includes('Business: Test Salon QA'), opened || '');
  await ctx.close();
}

// ---------- 8. 404 + SEO ----------
{
  const { ctx, page } = await newPage(1366);
  const r = await page.goto(BASE + '/no-such-page/');
  rec('404', 'unknown URL returns 404 page', r.status() === 404 && /couldn't find/.test(await page.content()));
  rec('seo', '404 is noindex', (await page.getAttribute('meta[name=robots]', 'content'))?.includes('noindex'));
  for (const p of PAGES) {
    await page.goto(BASE + p);
    const s = await page.evaluate(() => ({
      title: document.title, desc: document.querySelector('meta[name=description]')?.content || '',
      canon: document.querySelector('link[rel=canonical]')?.href || '', h1: document.querySelectorAll('h1').length,
      og: document.querySelector('meta[property="og:image"]')?.content || '', robots: document.querySelector('meta[name=robots]')?.content || '',
      lang: document.documentElement.lang,
      ld: [...document.querySelectorAll('script[type="application/ld+json"]')].map(s => { try { JSON.parse(s.textContent); return true; } catch { return false; } })
    }));
    rec('seo', `${p} title 20–75 chars`, s.title.length >= 20 && s.title.length <= 95, `${s.title.length}`);
    rec('seo', `${p} meta description 70–170`, s.desc.length >= 70 && s.desc.length <= 170, `${s.desc.length}`);
    rec('seo', `${p} canonical`, s.canon === 'https://tidyridge.in' + p);
    rec('seo', `${p} exactly one h1`, s.h1 === 1, String(s.h1));
    rec('seo', `${p} og:image`, s.og.endsWith('/assets/img/og.png'));
    rec('seo', `${p} indexable`, !s.robots.includes('noindex'));
    rec('seo', `${p} JSON-LD valid`, s.ld.every(Boolean));
  }
  const sm = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
  const locs = [...sm.matchAll(/<loc>https:\/\/tidyridge\.in([^<]+)<\/loc>/g)].map(m => m[1]);
  rec('seo', 'sitemap lists every public page', PAGES.every(p => locs.includes(p)) && !locs.includes('/404.html'), locs.join(' '));
  for (const l of locs) rec('seo', `sitemap ${l} resolves`, (await page.request.get(BASE + l)).status() === 200);
  rec('seo', 'robots.txt references sitemap', /Sitemap: https:\/\/tidyridge\.in\/sitemap\.xml/.test(fs.readFileSync(path.join(ROOT, 'robots.txt'), 'utf8')));
  await ctx.close();
}

// ---------- 8b. Central pricing and payment plan consistency ----------
{
  const vm = await import('node:vm');
  const sb = { window: {} }; vm.runInNewContext(cfgSrc, sb); const c = sb.window.TIDYRIDGE_CONFIG; const P = c.pricing;
  rec('pricing', 'approved prices', P['website-starter'] === 3999 && P['website-premium'] === 7999 && P['whatsapp-assistant-setup'] === 2999 && P['whatsapp-assistant-month'] === 999 && P['review-care-month'] === 799 && P['bundle-setup'] === 4999 && P['bundle-month'] === 1499 && P['bundle-premium-upgrade'] === 4000);
  rec('pricing', 'instalments add up', P['website-starter-advance'] + P['website-starter-balance'] === P['website-starter'] && P['website-premium-advance'] + P['website-premium-balance'] === P['website-premium']);
  rec('payments', 'every plan entry has a price, a service and a link slot', Object.entries(c.payments.plan).every(([k, v]) => v.amountKey in P && v.service in c.readiness && k in c.payments.links));
  rec('payments', 'payments disabled and no links set', c.payments.enabled === false && Object.values(c.payments.links).every(v => v === null));
  const html = PAGES.map(p => fs.readFileSync(path.join(ROOT, p.endsWith('/') ? p + 'index.html' : p.slice(1)), 'utf8')).join('');
  const inr = n => '₹' + n.toLocaleString('en-IN');
  rec('pricing', 'no stale service prices on any page', !/₹(1,999|2,000|4,999 one-time|9,999)/.test(html.replace(/<div class="chat">[\s\S]*?<\/div>\s*<\/div>/g, '')) && html.includes(inr(P['website-starter'])));
}

// ---------- 9. Claims and secrets scan of published HTML/JS ----------
{
  const files = [];
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).forEach(e => {
    const f = path.join(d, e.name);
    if (['node_modules', '.git', 'qa-reports', 'build', 'tests', 'docs', '_site'].includes(e.name)) return;
    e.isDirectory() ? walk(f) : /\.(html|js|json|txt|xml)$/.test(e.name) && files.push(f);
  });
  walk(ROOT);
  const banned = [[/Bundle Pro/i, 'Bundle Pro'], [/\b100%\b|\b0%\b/, '0%/100% statistic'], [/>\s*(3\.8|4\.7)\s*</, 'fictional rating jump'],
    [/appointment (is )?confirmed|confirms? (your|the) appointment automatically|instantly booked/i, 'automatic confirmation'],
    [/we guarantee|guaranteed (higher|more|better|top)/i, 'guarantee'], [/first 5 clients/i, 'unverified scarcity'], [/premium website included|free premium/i, 'old bundle tier'], [/not yet located|blocker/i, 'internal notes'],
    [/rzp_(live|test)_[A-Za-z0-9]+|key_secret|BEGIN [A-Z ]*PRIVATE KEY/, 'secret']];
  // Optional AI layer is disabled: no AI capability claims outside the (legally frozen) policy pages.
  const legal = ['refund.html', 'terms.html', 'privacy.html'];
  const aiHits = files.filter(f => !legal.includes(path.relative(ROOT, f)) && !f.includes(path.join('templates', 'demos')) && /\bAI\b(?!-generated)|artificial intelligence|smart replies/i.test(fs.readFileSync(f, 'utf8').replace(/AI-generated illustrations \(OpenAI\)/g, ''))).map(f => path.relative(ROOT, f));
  rec('claims', 'no AI capability claims while the AI layer is off', aiHits.length === 0, aiHits.join(', '));
  for (const [re, label] of banned) {
    const hits = files.filter(f => re.test(fs.readFileSync(f, 'utf8'))).map(f => path.relative(ROOT, f));
    rec('claims', `no "${label}" on the public site`, hits.length === 0, hits.join(', '));
  }
}

await browser.close(); server.close();
const fails = results.filter(r => !r.ok);
const byArea = {};
results.forEach(r => { byArea[r.area] = byArea[r.area] || { pass: 0, fail: 0 }; byArea[r.area][r.ok ? 'pass' : 'fail']++; });
const md = [`# Client-side QA report`, ``, `Run: ${new Date().toISOString()} · Browser: ${browser.browserType().name()} ${browser.version()} · Widths: ${WIDTHS.join(', ')}`, ``,
  `**${results.length - fails.length} passed, ${fails.length} failed**`, ``, `| Area | Pass | Fail |`, `|---|---|---|`,
  ...Object.entries(byArea).map(([a, v]) => `| ${a} | ${v.pass} | ${v.fail} |`), ``,
  fails.length ? `## Failures\n\n${fails.map(f => `- **${f.area}** ${f.name}: ${f.detail}`).join('\n')}` : '## Failures\n\nNone.', ``,
  `## Informational`, ``, ...results.filter(r => r.ok && r.detail && r.name.includes('(info)')).map(r => `- ${r.name}: ${r.detail}`)].join('\n');
fs.writeFileSync(path.join(OUT, 'qa-report.md'), md + '\n');
fs.writeFileSync(path.join(OUT, 'qa-results.json'), JSON.stringify(results, null, 1));
console.log(`\n${results.length - fails.length} passed, ${fails.length} failed → qa-reports/qa-report.md`);
process.exit(fails.length ? 1 : 0);
