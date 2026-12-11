#!/usr/bin/env node
// Builds _site/ from an explicit allowlist (.github/publish-allowlist.json) and
// scans it. Exit 1 on any problem. Only _site/ is uploaded to GitHub Pages.
// Note: this controls what the WEBSITE serves. Everything committed to this
// public repository is still visible on GitHub, so never commit private files.
import fs from 'node:fs';
import path from 'node:path';
const ROOT = process.cwd();
const OUT = path.join(ROOT, '_site');
const A = JSON.parse(fs.readFileSync(path.join(ROOT, '.github/publish-allowlist.json'), 'utf8'));
// Template catalogue is published only when switched on in config.js (founder sign-off).
const vm = await import('node:vm'); const sb = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'assets/js/config.js'), 'utf8'), sb);
const CATALOGUE_ON = !!(sb.window.TIDYRIDGE_CONFIG.catalogue || {}).enabled;
if (!CATALOGUE_ON) A.dirs = (A.dirs || []).filter(d => d !== 'templates' && !d.startsWith('templates/'));
const EXT = new RegExp(`\\.(${A.extensions.join('|')})$`, 'i');
const DENY = [
  [/\b(api[_-]?key|secret|password|passwd|token)\s*[:=]\s*['"][^'"]{8,}/i, 'credential assignment'],
  [/rzp_(live|test)_[A-Za-z0-9]{8,}/, 'Razorpay key'], [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'private key'],
  [/AKIA[0-9A-Z]{16}/, 'AWS key'], [/gh[pousr]_[A-Za-z0-9]{30,}/, 'GitHub token'],
  [/not yet located|POLICY-DRAFTS|PAYMENT-LINKS|GOOGLE-FORM-CORRECTIONS|internal audit|commercial blocker/i, 'internal planning text'],
];
fs.rmSync(OUT, { recursive: true, force: true });
const problems = [], copied = [];
const copy = rel => { const dst = path.join(OUT, rel); fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.copyFileSync(path.join(ROOT, rel), dst); copied.push(rel); };
for (const f of A.required || []) if (!fs.existsSync(path.join(ROOT, f))) problems.push(`required file missing: ${f}`);
for (const f of A.files) { const p = path.join(ROOT, f); if (!fs.existsSync(p)) continue; if (fs.lstatSync(p).isSymbolicLink()) problems.push(`symlink not allowed: ${f}`); else copy(f); }
const walk = d => fs.existsSync(path.join(ROOT, d)) && fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }).forEach(e => {
  const rel = path.posix.join(d, e.name);
  if (e.isSymbolicLink()) problems.push(`symlink not allowed: ${rel}`);
  else if (e.isDirectory()) walk(rel);
  else if (!EXT.test(e.name)) problems.push(`file type not allowed: ${rel}`);
  else copy(rel);
});
(A.dirs || []).forEach(walk);
for (const rel of copied) {
  if (!/\.(html|css|js|json|txt|xml|svg)$/i.test(rel) && rel !== 'CNAME') continue;
  const t = fs.readFileSync(path.join(OUT, rel), 'utf8');
  for (const [re, label] of DENY) if (re.test(t)) problems.push(`${label} in ${rel}`);
}
const cname = fs.existsSync(path.join(OUT, 'CNAME')) ? fs.readFileSync(path.join(OUT, 'CNAME'), 'utf8').trim() : '';
if (A.domain && cname !== A.domain) problems.push(`CNAME is "${cname}", expected "${A.domain}"`);
console.log(`template catalogue: ${CATALOGUE_ON ? 'ON (templates/ published)' : 'OFF (templates/ not published)'}`);
console.log(`published ${copied.length} files:`); copied.sort().forEach(f => console.log('  ' + f));
problems.forEach(p => console.log('PROBLEM ' + p));
process.exit(problems.length ? 1 : 0);
