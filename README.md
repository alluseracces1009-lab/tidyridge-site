# Tidyridge website

The tidyridge.in site (services for local businesses), served by GitHub Pages from `main`. Static HTML, CSS and JS: no framework, no runtime dependencies.

## Editing

- Page content: `build/pages/*.html` (JSON metadata comment + `<main>` content).
- Shared header, footer and `<head>`: `build/build.mjs`.
- Styles: `assets/css/site.css`. Behaviour: `assets/js/site.js`.
- **Sales switches** (service readiness, Razorpay links, Google Forms, template catalogue): `assets/js/config.js`.

```bash
npm ci            # once, installs the test tools only
npm run build     # regenerate HTML + sitemap.xml from build/pages
npm run qa        # build check + Playwright/axe client-side QA → qa-reports/
```

Generated files (`index.html`, `services/**`, `about/`, the legal pages, `404.html`, `sitemap.xml`) are committed, because GitHub Pages serves them directly. Don't edit them by hand. `npm run check` fails if they are out of date.

See `docs/` for the integration contract with the website factory, payment-link requirements, policy drafts, Google Form corrections, and the deployment and rollback steps.
