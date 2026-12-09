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

  readiness: {
    "website-starter": "interest",     // Starter production delivery under development
    "website-premium": "interest",     // Premium production delivery under development
    "whatsapp-assistant": "interest",  // existing assistant not yet located / verified
    "review-care": "available",        // manual service, no build dependency
    "bundle": "interest"               // bundle functionality not verified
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

  /* Google Forms. Off until the corrected wording (docs/GOOGLE-FORM-CORRECTIONS.md)
     is applied: today the forms require a partner code and ask for a payment
     screenshot before scope is confirmed, so they are not suitable for direct
     website visitors. prefill maps our parameter -> the form's entry.NNNN id;
     copy ids from the form's "Get pre-filled link" output, never guess them. */
  forms: {
    "website-enquiry": { enabled: false, url: null, prefill: { template: null, package: null } },
    "assistant-bundle-enquiry": { enabled: false, url: null, prefill: {} },
    "review-care-enquiry": { enabled: false, url: null, prefill: {} }
  },

  /* Template catalogue published by the website factory (see
     docs/INTEGRATION-CONTRACT.md). Stays hidden until enabled AND the file
     loads AND it contains at least one entry with status "approved". */
  catalogue: {
    enabled: false,
    url: "/catalogue/catalogue.json",
    lookbookPdf: null   // e.g. "/lookbook/tidyridge-lookbook.pdf" once it passes QA
  }
};
