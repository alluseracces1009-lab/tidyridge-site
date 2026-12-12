/* Tidyridge public-site configuration.
   This is the ONE place to switch sales CTAs, payment buttons, forms and the
   template catalogue on or off. Nothing here is secret: never put API keys,
   key secrets or client data in this file (it is public).

   Readiness values per service:
     "available" - deliverable today: normal "Get started" CTA.
     "interest"  - approved price, delivery still in development: CTA becomes
                   "Register interest" and the page shows a development notice.
     "hidden"    - not shown at all.
   Change a value only after the service passes founder QA. */
window.TIDYRIDGE_CONFIG = {
  version: "2.0.0",
  contact: {
    whatsapp: "919035699022",
    email: "tidyridge.briefs@tidyridge.in"
  },

  /* Approved prices (INR). The ONLY place prices live: pages use {{price:key}}
     at build time, so every page, CTA and the catalogue stay consistent.
     Founder-approved 10 Dec 2026. */
  pricing: {
    "website-starter": 3999,
    "website-premium": 7999,
    "whatsapp-assistant-setup": 2999,
    "whatsapp-assistant-month": 999,
    "review-care-month": 799,
    "bundle-setup": 4999,
    "bundle-month": 1499,
    "bundle-premium-upgrade": 4000,
    /* website instalments, founder-approved 11 Dec 2026. Not shown publicly
       until the refund and payment policies are approved. */
    "website-starter-advance": 2000,
    "website-starter-balance": 1999,
    "website-premium-advance": 4000,
    "website-premium-balance": 3999
  },

  readiness: {
    "website-starter": "available",    // founder opened website orders, 12 Dec 2026 (payment by private link per quote)
    "website-premium": "available",    // founder opened website orders, 12 Dec 2026 (payment by private link per quote)
    "whatsapp-assistant": "hidden",  // PAUSED 12 Dec 2026: websites-only focus. Code kept; set back to "interest" to show again.
    "review-care": "hidden",  // PAUSED 12 Dec 2026: websites-only focus. Code kept; set back to "interest" to show again.
    "bundle": "hidden"  // PAUSED 12 Dec 2026: websites-only focus. Code kept; set back to "interest" to show again.
  },

  /* Razorpay Payment Links. Leave null until the founder has created the link in
     the Razorpay dashboard AND the commercial scope + policies are approved.
     Only https://rzp.io/ and https://razorpay.me/ and https://pages.razorpay.com/
     URLs are accepted; anything else is ignored. A button is shown only when
     payments.enabled is true, the link is valid AND the service is "available".
     A payment redirect or screenshot is never treated as verified payment:
     confirm every payment in the Razorpay dashboard. */
  payments: {
    enabled: false,
    /* Razorpay Payment Links are one customer, one payment: they are created
       privately per accepted quotation and sent on WhatsApp/email, NOT placed
       on this public site. Public buttons would need a Razorpay Payment Page
       (one page, many customers) and stay off unless the founder creates and
       verifies one. plan[] documents the approved amount for each kind of link;
       payments.enabled stays false. */
    plan: {
      "website-starter-advance":        { service: "website-starter",    amountKey: "website-starter-advance" },
      "website-starter-balance":        { service: "website-starter",    amountKey: "website-starter-balance" },
      "website-premium-advance":        { service: "website-premium",    amountKey: "website-premium-advance" },
      "website-premium-balance":        { service: "website-premium",    amountKey: "website-premium-balance" },
      "whatsapp-assistant-setup":       { service: "whatsapp-assistant", amountKey: "whatsapp-assistant-setup" },
      "whatsapp-assistant-month":       { service: "whatsapp-assistant", amountKey: "whatsapp-assistant-month", recurring: "manual-monthly-link" },
      "review-care-month":              { service: "review-care",        amountKey: "review-care-month",        recurring: "manual-monthly-link" },
      "bundle-setup":                   { service: "bundle",             amountKey: "bundle-setup" },
      "bundle-month":                   { service: "bundle",             amountKey: "bundle-month",             recurring: "manual-monthly-link" },
      "bundle-premium-upgrade":         { service: "bundle",             amountKey: "bundle-premium-upgrade" }
    },
    links: {
      "website-starter-advance": null,
      "website-starter-balance": null,
      "website-premium-advance": null,
      "website-premium-balance": null,
      "whatsapp-assistant-setup": null,
      "whatsapp-assistant-month": null,
      "review-care-month": null,
      "bundle-setup": null,
      "bundle-month": null,
      "bundle-premium-upgrade": null
    }
  },

  /* Google Forms. Stay off until each form's wording and pre-filled field IDs
     are verified. prefill maps our parameter -> the form's entry.NNNN id; copy
     ids from the form's "Get pre-filled link" output, never guess them. */
  forms: {
    "website-enquiry": { enabled: false, url: null, prefill: { template: null, package: null } },
    "assistant-bundle-enquiry": { enabled: false, url: null, prefill: {} },
    "review-care-enquiry": { enabled: false, url: null, prefill: {} }
  },

  /* Template catalogue published by the website factory (see
     the integration contract with the website factory). Stays hidden until enabled AND the file
     loads AND it contains at least one entry with status "approved". */
  catalogue: {
    /* OFF until the founder signs off the Luxe Salon demo. While off, the
       /templates/ page and links are not built and the publish step leaves
       templates/ out of the website (the imported files stay ready in git). */
    enabled: true,
    url: "/templates/catalogue.json",
    /* Founder-approved templates for the public site. build/import_factory.py
       publishes only ids listed here whose factory status is "demo-ready". */
    approved: ["tr-sal-01-luxe-salon"],
    /* The PDF lookbook is published only after the founder approves it
       (all pages must show real demo photos, not placeholders). */
    pdfApproved: false,
    lookbookPdf: null
  }
};
