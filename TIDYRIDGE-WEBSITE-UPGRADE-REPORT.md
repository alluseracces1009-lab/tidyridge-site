# Tidyridge public website upgrade: report

**Date:** 10 December 2026 (IST) · **Staging branch:** `upgrade/public-site-v2` · **Hotfix branch:** `hotfix/accuracy-corrections`
**Production untouched:** `main` @ `54d86cf`, tagged `prod-pre-v2-20261210`. Nothing has been merged or deployed, and no DNS, domain, Pages or Razorpay settings were changed. The factory repo was read only.

**Status: waiting at the deployment approval gate.**

---

## 1. Audit of the existing site (Phase 1)

**Inspected:** live tidyridge.in, the repo (5 branches, 8 files, ~54 KB), legal pages, 4 Google Forms and their response sheets, the Razorpay account (read-only) and the factory Stage A docs.

| Area | Finding |
|---|---|
| Strengths kept | WhatsApp-first journey, illustrative chat story, free Google audit (WhatsApp prefill), founder note, 7-day fix-or-refund commitment, honest "booking request" wording from Phase 2, all legal URLs |
| Unsupported claims | Fictional 3.8→4.7 rating jump, 23→61 reviews, 0%/100% reply rates; "Results" nav pointing at an illustration; "answers every enquiry instantly"; "within hours" review replies; unexplained "Bundle Pro"; unverifiable "first 5 clients" scarcity |
| Pricing gaps | No Starter package; Bundle said "premium website free" (decision: Starter); services sold as "Get started" while delivery isn't ready |
| Trust gaps | Dark marketing page vs. light legal pages looked like two sites; no About page; no service detail pages; no revision, delivery or hosting information |
| Legal inconsistencies | Terms and Refund policy still mention digital templates and planners (leftover from the earlier product). "Setup fee" refund wording doesn't fit one-time website prices. Monthly billing wording can read as automatic. Details in `docs/POLICY-DRAFTS.md` §0 |
| Forms | Website form requires a partner code ("Referred by") and asks for a **payment screenshot before scope**. No template or package field. The bundle form also requires a partner code. Not suitable for direct visitors (`docs/GOOGLE-FORM-CORRECTIONS.md`) |
| Razorpay | One existing link (₹10, paid, Payhip callback). No service links |
| SEO | No canonical, OG, sitemap, robots, structured data, 404 or service pages |
| Accessibility and performance | Faded story text at 25% opacity (contrast), decorative animation everywhere, Google Fonts render-blocking, mobile nav links hidden with no menu |

## 2. Commercial decisions applied (audit update of 10 Dec)

| # | Decision | Where |
|---|---|---|
| 1–4 | Starter ₹3,999 (1 page, ≤6 sections) · Premium ₹7,999 (≤5 pages) · Bundle ₹4,999 + ₹1,499/mo with Starter · Premium upgrade +₹4,000 | Home pricing, Websites, Bundle, JSON-LD |
| 5 | Review Care target: two working days, subject to access and approvals | Home, Review Care, Bundle |
| 6–7 | Bundle Pro removed; fictional statistics and rating changes removed | Staging + hotfix; QA scan blocks them returning |
| 8 | Activity cards labelled "Example"; illustrations captioned as fictional | Staging + hotfix |
| 9 | "Booking requests, not confirmed appointments" stated on home, assistant page and FAQ | Staging + hotfix |
| 10 | ~50/50 website split prepared, **not published** | `docs/PAYMENT-LINKS.md`, `docs/POLICY-DRAFTS.md` §4 |
| 11 | Corrected form wording, no payment screenshot | `docs/GOOGLE-FORM-CORRECTIONS.md` |
| 12 | Delivery, revision, hosting, domain and refund drafts | `docs/POLICY-DRAFTS.md` |

**Readiness flags** (`assets/js/config.js`): Starter, Premium, WhatsApp assistant and Bundle are set to `interest`. They show approved prices, a "being finalised" notice and **Register interest** CTAs. Review Care is set to `available` (Get started). Payments, forms and the catalogue are all off.

## 3. What was built (staging)

- **Design system** (`assets/css/site.css`): warm paper and deep teal, keeping the existing logo mark and teal/mint/gold palette. Newsreader + Figtree self-hosted (OFL, ~88 KB, metric-matched fallbacks). Buttons, nav with accessible mobile menu, cards, pricing, comparison table, terms lists, callouts, FAQ, forms, focus states, CTA band, footer. No framework; the site is still GitHub Pages compatible.
- **Pages:** Home · `/services/websites/` · `/services/whatsapp-assistant/` · `/services/review-care/` · `/services/bundle/` · `/about/` · 404. The legal pages are re-skinned with **text verified word-for-word identical**, and their URLs are unchanged.
- **Builder** (`build/build.mjs`, zero dependencies): shared head, header and footer, readiness blocks, WhatsApp link macros, sitemap. `npm run check` flags stale output.
- **Lookbook-ready components** (hidden): template cards with desktop and mobile previews, industry and package filters, template ID, live-demo link, enquiry with template and package, PDF link that shows only if the file returns 200. Fed by `/catalogue/catalogue.json` per `docs/INTEGRATION-CONTRACT.md` and `docs/catalogue.schema.json`. Only `approved`, same-origin, well-formed entries render; empty or missing data keeps the section hidden.
- **Enquiry parameters:** `/services/websites/?template=…&package=…` are validated and added to the WhatsApp message. Google Form prefill is ready but needs real `entry.` IDs.
- **Payment components:** buttons appear only when payments are enabled, the link is a genuine `rzp.io`/`razorpay.me`/`pages.razorpay.com` URL, and the service is `available`. No fake links.
- **SEO:** unique titles and descriptions, canonical, OG and Twitter cards with a 1200×630 image, ProfessionalService and Service JSON-LD (no address invented), sitemap, robots, semantic landmarks.

## 4. QA results (Phase 9)

`npm run qa`: **568 checks passed, 0 failed** (Chromium 158, 10 pages × 6 widths: 360, 390, 768, 1024, 1366, 1440).

Covered: page status, horizontal overflow, broken images, ≥24 px targets, JS console errors, failed requests, axe WCAG 2.1 AA (0 serious or critical), every internal link and anchor, WhatsApp number and message format, mailto, skip link, mobile menu (open, focus, Esc, return focus, navigate), no-JS nav, back/forward/refresh, 404 status, default-hidden payments, forms and catalogue, payment gating (enabled/disabled, non-Razorpay URL, not-ready service), form URL validation and prefill, enquiry-parameter injection attempts, catalogue (draft and XSS entries dropped, filters, missing/empty/PDF-404 states), audit form (validation, message built, not sent), SEO tags, sitemap and robots, banned claims and secret patterns.

**Lighthouse (mobile, median of 3, local server):**

| Page | Perf | A11y | Best Pr. | SEO | LCP | CLS |
|---|---|---|---|---|---|---|
| Home | 100 | 99 → fixed* | 100 | 100 | 0.90 s | 0 |
| Websites | 100 | 100 | 100 | 92 → fixed* | 0.90 s | 0 |
| Review Care | 100 | 100 | 100 | 100 | 0.90 s | 0 |

\*Heading-order and non-crawlable hidden-link findings were fixed after the runs and not re-measured.

**Limitations:** Chromium only (Firefox and WebKit aren't installed here and I didn't install them). Local static server, no CDN or gzip. Lighthouse emulates a phone, so it doesn't replace a real-phone test. No real WhatsApp, form or payment action was taken.

## 5. Hotfix for the current live site (separate approval)

`hotfix/accuracy-corrections` changes only `index.html` on top of production (17 lines). It labels the activity cards as examples, removes the fictional statistics and rating jump, sets the two-working-day target, makes the Bundle include Starter with Premium at +₹4,000, removes Bundle Pro and the "first 5 clients" line, switches unfinished services to "Register interest", and adds a no-guarantee note. The visual design is unchanged. It can go live before v2 if you approve it.

## 6. Remaining blockers (founder decisions)

1. **WhatsApp assistant:** locate or rebuild and test it before switching to `available`.
2. **Website delivery:** factory Starter and Premium production pipelines (Stage C) are not complete.
3. **Bundle:** depends on 1 and 2.
4. **Payment links:** approve the 50/50 split and the Bundle setup split, create links per `docs/PAYMENT-LINKS.md`, then enable.
5. **Policies:** approve the `docs/POLICY-DRAFTS.md` wording (revisions count, delivery days, domain/hosting default, advance refund %, working days). Legal or CA review recommended. Remove the template and planner clauses.
6. **Forms:** apply `docs/GOOGLE-FORM-CORRECTIONS.md`, then send me the pre-filled link.
7. **Lookbook:** factory must emit `catalogue.json`, WebP screenshots and demos, and get founder sales sign-off.
8. **Internal docs:** `docs/` and this report would become public on merge (Pages serves the whole branch). Move them or delete them in the merge.
9. **Wording I added that needs a yes/no:** "monthly check-in" (kept from live) · "we can help you report reviews that break Google's rules" · "we send each month's link" (no auto-billing) · "it does not take payments or give medical, legal or financial advice" · the free audit "within 24 hours" (kept from live).

## 7. Founder acceptance checklist

- [ ] Review the staging screenshots (desktop and mobile, every page) and the before/after comparison
- [ ] Open the branch locally (`npx serve .` or `python -m http.server`) and click through on your phone
- [ ] Confirm every price and the readiness of each service
- [ ] Answer blocker 9 (wording)
- [ ] Decide on internal docs before merge (blocker 8)
- [ ] Approve or reject the **hotfix** separately
- [ ] Approve the v2 merge. Then follow `docs/DEPLOYMENT-AND-ROLLBACK.md`, run `npm run qa`, merge and phone-check

## 8. File map

`build/` sources · `assets/` CSS, JS, fonts, images · generated HTML · `docs/INTEGRATION-CONTRACT.md` · `docs/catalogue.schema.json` · `docs/PAYMENT-LINKS.md` · `docs/POLICY-DRAFTS.md` · `docs/GOOGLE-FORM-CORRECTIONS.md` · `docs/DEPLOYMENT-AND-ROLLBACK.md` · `tests/qa.mjs` · `tests/fixtures/catalogue.sample.json`
