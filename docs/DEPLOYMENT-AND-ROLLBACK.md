# Deployment and rollback (tidyridge.in)

**How the site is served:** GitHub Pages from the `main` branch of `alluseracces1009-lab/tidyridge-site`, custom domain `tidyridge.in` (`CNAME`), no Jekyll (`.nojekyll`). There's no build step on GitHub: the generated HTML is committed.

**Production before this work:** `main` @ `54d86cf` ("Merge Phase 2: accurate booking-request wording, hidden demo-form CTA"), (full SHA `54d86cf0df2ec3da26a27b03d596112bf4d1a813`; I could not push a tag from this session, so create one with `git tag prod-pre-v2-20261210 54d86cf && git push origin prod-pre-v2-20261210` if you want it).

## Branches waiting for approval

| Branch | What it is | Merge order |
|---|---|---|
| `hotfix/accuracy-corrections` | Small accuracy patch to the **current** live homepage only (one file) | Can go live first, on its own |
| `upgrade/public-site-v2` | The full redesigned site | After founder review of staging. Supersedes the hotfix |

## Deploy (only after explicit founder approval)

```bash
git checkout main && git pull
git merge --no-ff upgrade/public-site-v2    # or hotfix/accuracy-corrections
npm ci && npm run qa                        # build check + full client QA must pass
git push origin main                        # GitHub Pages republishes in ~1–2 minutes
```

**After deploying, check on a real phone:** the home page loads, the WhatsApp buttons open the right chat, the menu opens and closes, the legal pages load at their old URLs (`/refund.html`, `/terms.html`, `/privacy.html`, `/contact.html`), and `https://tidyridge.in/sitemap.xml` loads.

**Before merging v2:** decide what to do with `docs/` and `TIDYRIDGE-WEBSITE-UPGRADE-REPORT.md`. GitHub Pages publishes every file on `main`, so these internal notes would be reachable by URL (robots.txt only asks search engines not to index them). The recommendation is to move them into a private repo, or delete them in the merge commit.

## Rollback

Fastest (undo the merge, keep history):
```bash
git checkout main && git pull
git revert -m 1 <merge-commit-sha>
git push origin main
```
Emergency (restore the exact old production):
```bash
git checkout main && git reset --hard 54d86cf0df2ec3da26a27b03d596112bf4d1a813
git push --force-with-lease origin main
```
URLs added in v2 (`/services/...`, `/about/`) will return 404 after a rollback. No DNS, domain or Pages settings change in either direction.

## Changing readiness, payments, forms or the catalogue

1. Edit `assets/js/config.js`.
2. `npm run build` (readiness flags are applied at build time so pages work without JavaScript).
3. `npm run qa`.
4. Commit on a branch, review, merge.
