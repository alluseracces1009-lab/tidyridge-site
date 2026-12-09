# Integration contract: tidyridge-site ⇄ tidyridge-website-factory

**Status:** Draft v1 (10 Dec 2026). Proposed by the public-site session. The factory session must accept or amend it before any assets are published.
**Rule:** the factory owns generation, templates, demos, screenshots and the lookbook. tidyridge-site only *publishes approved build outputs* and renders them. No generator code, client configs, `.backups/`, `releases/` or private manifests ever enter this repo.

## 1. Routes (proposed, adjustable)

| Route | Owner of content | Published when |
|---|---|---|
| `/services/websites/` | tidyridge-site | Live now (catalogue section hidden) |
| `/catalogue/catalogue.json` | factory build output | First template passes QA and founder sales sign-off |
| `/demos/{template-id}/` | factory build output (`dist/lookbook/demos/<id>/`) | Same as above, per template |
| `/lookbook/assets/{file}` | factory screenshots (WebP preferred, ≤ 200 KB each) | With its template |
| `/lookbook/` (HTML lookbook) | factory | When the HTML lookbook passes QA |
| `/lookbook/tidyridge-lookbook.pdf` | factory | When the PDF passes QA. The download link only appears if the file answers HTTP 200 |

`/websites/` from the original brief is served by `/services/websites/` to keep all services under one path. If the factory prefers `/websites/`, add a redirect page; don't duplicate content.

## 2. Catalogue file (`/catalogue/catalogue.json`)

Derived from the factory's existing `lookbook/lookbook.config.json` entries plus each template `manifest.json`, so nothing is re-typed by hand. Schema: [`catalogue.schema.json`](catalogue.schema.json). Sample: [`../tests/fixtures/catalogue.sample.json`](../tests/fixtures/catalogue.sample.json).

```json
{
  "schemaVersion": 1,
  "releaseVersion": "2026.12.0",
  "generatedAt": "2026-12-20T10:00:00+05:30",
  "pricingSource": "tidyridge-site/assets/js/config.js + build/pages (founder-approved 10 Dec 2026)",
  "templates": [
    {
      "id": "tr-sal-01-luxe-salon",
      "code": "TR-SAL-01",
      "name": "Luxe Salon",
      "version": "0.1.0",
      "status": "approved",
      "industry": "salon",
      "industryLabel": "Salons and beauty",
      "summary": "Editorial single-page salon showcase…",
      "bestFor": ["Unisex & women's salons"],
      "packages": ["starter"],
      "demoUrl": "/demos/tr-sal-01-luxe-salon/",
      "screenshots": {
        "desktop": "/lookbook/assets/tr-sal-01-desktop.webp",
        "mobile": "/lookbook/assets/tr-sal-01-mobile.webp",
        "alt": "Luxe Salon template with a fictional demo salon"
      },
      "assetProvenance": "demo-assets/LICENCE-REGISTER.csv rows for tr-sal-01"
    }
  ]
}
```

**Rules the public site enforces at runtime** (anything failing is silently dropped; an empty result keeps the section hidden):
- `schemaVersion` must be `1`.
- `status` must be `"approved"`. Draft templates are never shown.
- `id` matches `^[a-z0-9][a-z0-9-]{0,63}$` and equals the factory template ID.
- `demoUrl` starts with `/demos/`; screenshots start with `/lookbook/`. Same-origin relative paths only, no `..`.
- `packages` ⊆ `starter | premium | bundle` (the factory's `package.id` values).
- All text is rendered with `textContent` (no HTML injection).

## 3. Identifiers

| Thing | Format | Source of truth |
|---|---|---|
| Template ID | factory `manifest.id`, e.g. `tr-sal-01-luxe-salon` | factory |
| Display code | factory catalogue code, e.g. `TR-SAL-01` | factory |
| Package ID | `starter`, `premium`, `bundle` | factory `CLIENT-CONFIG-SPEC.md` |
| Premium upgrade in Bundle | factory `addOns: ["premium-upgrade"]` | factory |
| Payment link keys | see `docs/PAYMENT-LINKS.md` | tidyridge-site `config.js` |

## 4. Pricing source

Prices live **only** in tidyridge-site (page copy + `docs/PAYMENT-LINKS.md`). The catalogue must not carry prices, so a template can never show a different price from the pricing table.

## 5. Enquiry parameters

`/services/websites/?template={template-id}&package={starter|premium|bundle}`

- Validated against the patterns above; invalid values are ignored.
- Added to the WhatsApp message as `Package: …` and `Template ID: …`.
- When the website Google Form gets "Template ID" and "Package" questions, put their `entry.NNNN` IDs in `config.js → forms["website-enquiry"].prefill`. IDs must come from the form's **Get pre-filled link** output. Never guess them.
- Nothing is stored in cookies, localStorage or analytics.

## 6. Demo requirements (factory side, already in its QA)

Every demo keeps: `noindex` meta and robots rule, the fictional-business banner, "(Demo)" in the business name, illustrative-price labels, copy-message mode (no live `wa.me` or `tel:` links), and AI-image captions. The public site adds `Disallow: /demos/` to `robots.txt` when demos are published.

## 7. Release handshake

1. Factory tags a release (e.g. `lookbook-2026.12.0`) with its QA report showing all automated checks passing and founder sales sign-off.
2. Factory hands over **only** `dist/lookbook/demos/<id>/`, `catalogue.json`, screenshots and (optionally) the PDF, plus SHA-256 checksums.
3. The public-site session copies them into `catalogue/`, `demos/`, `lookbook/` on a branch, runs `tests/qa.mjs`, then sets `catalogue.enabled: true` (and `lookbookPdf`) in `config.js`.
4. Founder reviews staging, then approves the merge.

## 8. Open items for the factory session

- Confirm the routes in §1, or propose alternatives.
- Emit `catalogue.json` from `scripts/lookbook.mjs` (factory code; this repo will not write it).
- Export screenshots as WebP at 1366×854 (desktop) and 390×844 (mobile).
- Confirm whether `bundle` demos follow Starter limits (CLIENT-CONFIG-SPEC open question 4). The founder decision of 10 Dec says Bundle = Starter, Premium via a +₹4,000 upgrade.
