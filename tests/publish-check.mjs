#!/usr/bin/env node
// Publication allowlist. Copies ONLY public website files into _site/ and
// scans them for things that must never be published. Exit 1 on any problem.
// GitHub Pages "branch" mode publishes the whole repo; the Actions workflow in
// .github/workflows/pages.yml publishes _site/ only (needs founder approval to switch).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, '_site');
const ALLOW_FILES = ['CNAME', '.nojekyll', 'robots.txt', 'sitemap.xml', '404.html', 'index.html', 'contact.html', 'privacy.html', 'refund.html', 'terms.html'];
const ALLOW_DIRS = ['about', 'bundle', 'contact', 'review-care', 'websites', 'whatsapp-assistant', 'lookbook', 'demos', 'catalogue', 'assets/css', 'assets/js', 'assets/fonts', 'assets/img/templates', 'assets/img/generated'];
const ALLOW_IMG_ROOT = ['favicon.svg', 'og.png'];
const ALLOW_EXT = /\.(html|css|js|json|woff2|txt|svg|png|webp|avif|jpg|xml|pdf)$/i;
const DENY = [[/\b(api[_-]?key|secret|password|passwd|token)\s*[:=]\s*['"][^'"]{8,}/i, 'credential assignment'], [/rzp_(live|test)_[A-Za-z0-9]{8,}/, 'Razorpay key'], [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'private key'], [/AKIA[0-9A-Z]{16}/, 'AWS key'], [/gh[pousr]_[A-Za-z0-9]{30,}/, 'GitHub token'],
  [/blocker|not yet located|POLICY-DRAFTS|PAYMENT-LINKS|internal audit/i, 'internal planning text']];
fs.rmSync(OUT, { recursive: true, force: true });
const problems = [], copied = [];
const copy = rel => { const src = path.join(ROOT, rel); const dst = path.join(OUT, rel); fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.copyFileSync(src, dst); copied.push(rel); };
for (const f of ALLOW_FILES) if (fs.existsSync(path.join(ROOT, f))) copy(f);
for (const f of ALLOW_IMG_ROOT) copy('assets/img/' + f);
const walk = d => fs.existsSync(path.join(ROOT, d)) && fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }).forEach(e => {
  const rel = path.posix.join(d, e.name);
  if (e.isSymbolicLink()) problems.push(`symlink not allowed: ${rel}`);
  else if (e.isDirectory()) walk(rel);
  else if (!ALLOW_EXT.test(e.name)) problems.push(`file type not allowed: ${rel}`);
  else copy(rel);
});
ALLOW_DIRS.forEach(walk);
for (const rel of copied) {
  if (!/\.(html|css|js|json|txt|xml|svg)$/.test(rel)) continue;
  const t = fs.readFileSync(path.join(OUT, rel), 'utf8');
  for (const [re, label] of DENY) if (re.test(t)) problems.push(`${label} in ${rel}`);
}
// what the repo holds that will NOT be published (for the record)
const all = []; const scan = d => fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }).forEach(e => { const rel = path.posix.join(d, e.name); if (['.git', 'node_modules', '_site', 'qa-reports'].includes(e.name)) return; e.isDirectory() ? scan(rel) : all.push(rel.replace(/^\.\//, '')); }); scan('.');
const excluded = all.filter(f => !copied.includes(f));
fs.writeFileSync(path.join(ROOT, 'qa-reports', 'publish-manifest.json'), JSON.stringify({ published: copied.sort(), excluded: excluded.sort(), problems }, null, 1));
console.log(`published ${copied.length} files, excluded ${excluded.length}, problems ${problems.length}`);
problems.forEach(p => console.log('  PROBLEM', p));
process.exit(problems.length ? 1 : 0);
