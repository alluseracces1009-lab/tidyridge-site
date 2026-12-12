// Post-deploy check for tidyridge.in (runs in GitHub Actions after the deploy job).
// 1. Every file in the allowlisted build (_site/) is served live with identical bytes.
// 2. Private paths (build scripts, tests, config, internal docs) are not served.
// Usage: node .github/scripts/publish.mjs && node .github/scripts/verify-live.mjs [https://tidyridge.in]
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const BASE = (process.argv[2] || 'https://tidyridge.in').replace(/\/$/, '');
const SITE = path.resolve('_site');
const PRIVATE = [
  '/build/build.mjs', '/build/import_factory.py', '/tests/qa.mjs', '/package.json', '/package-lock.json',
  '/README.md', '/.github/publish-allowlist.json', '/.github/scripts/publish.mjs', '/.github/workflows/pages.yml',
  '/.gitignore', '/docs/', '/assets/img/intake/MANIFEST.md', '/qa-reports/qa-report.md',
];

const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const files = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const f = path.join(d, e.name);
    if (e.isDirectory()) walk(f); else files.push(f);
  }
})(SITE);

let bad = 0;
const fail = (msg) => { bad++; console.log('FAIL', msg); };
const get = async (url) => {
  for (let i = 0; i < 3; i++) {
    try { return await fetch(url + (url.includes('?') ? '&' : '?') + 'v=' + Date.now(), { redirect: 'manual', cache: 'no-store' }); }
    catch (e) { if (i === 2) throw e; await new Promise(r => setTimeout(r, 2000)); }
  }
};

for (const f of files) {
  const rel = '/' + path.relative(SITE, f).split(path.sep).join('/');
  if (rel === '/CNAME' || rel === '/.nojekyll') continue; // consumed by Pages, not served
  const res = await get(BASE + rel);
  if (res.status !== 200) { fail(`${rel} -> HTTP ${res.status}`); continue; }
  const live = Buffer.from(await res.arrayBuffer());
  if (sha(live) !== sha(fs.readFileSync(f))) fail(`${rel} differs from the allowlisted build`);
}
for (const p of PRIVATE) {
  const res = await get(BASE + p);
  if (res.status === 200) fail(`${p} is publicly served`);
}
const nf = await get(BASE + '/no-such-page-' + Date.now() + '/');
if (nf.status !== 404) fail(`unknown path returns ${nf.status}, expected 404`);

console.log(`${files.length} published files checked, ${PRIVATE.length} private paths probed: ${bad ? bad + ' problem(s)' : 'all good'}`);
process.exit(bad ? 1 : 0);
