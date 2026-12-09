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
    /* proposed ~50/50 website split: NOT shown publicly until policy approval */
    "website-starter-advance": 2000,
    "website-starter-balance": 1999,
    "website-premium-advance": 4000,
    "website-premium-balance": 3999
  },

  readiness: {
    "website-starter": "interest",     // delivery process being finalised
    "website-premium": "interest",     // delivery process being finalised
    "whatsapp-assistant": "interest",  // verification in progress
    "review-care": "available",        // enquiries open; paid activation stays off until readiness is verified
    "bundle": "interest"               // depends on the services above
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
    links: {
      "website-starter-advance": null,
      "website-starter-balance": null,
      "website-premium-advance": null,
      "website-premium-balance": null,
      "bundle-premium-upgrade-advance": null,
      "bundle-premium-upgrade-balance": null,
      "whatsapp-assistant-setup": null,
      "whatsapp-assistant-month": null,
      "review-care-month": null,
      "bundle-setup": null,
      "bundle-month": null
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
    enabled: false,
    url: "/catalogue/catalogue.json",
    lookbookPdf: null   // e.g. "/lookbook/tidyridge-lookbook.pdf" once it passes QA
  }
};
