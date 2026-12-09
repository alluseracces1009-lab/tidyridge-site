# Razorpay payment links to create (after policy approval)

**Status:** requirements only. No links exist yet. I checked the Razorpay account read-only on 10 Dec 2026: there is exactly one payment link (`plink_U2PupIIVjLnGdM`, ₹10, paid, description "Tidyridge", callback to a Payhip redirect). It looks like an old test or digital-product link and must **not** be reused for services.

Create these as **standard Payment Links** in the Razorpay dashboard (Payment Links → Create → Standard), *not* via the API. Then paste each `https://rzp.io/...` short URL into `assets/js/config.js → payments.links`, set `payments.enabled: true`, and set the service's readiness to `"available"`. Buttons appear only when all three are true.

The ~50/50 website split follows decision 10 of the commercial audit and is **subject to final policy approval**. It is not published on the site yet. The site only says "payment schedule stated in your quote".

| Config key | Purpose | Amount (₹) | Type | Notes |
|---|---|---|---|---|
| `website-starter-advance` | Starter website, advance | 2,000 | Reusable link with fixed amount | Send only after the written scope is agreed |
| `website-starter-balance` | Starter website, balance | 1,999 | Reusable | Before publishing the site |
| `website-premium-advance` | Premium website, advance | 4,000 | Reusable | After scope |
| `website-premium-balance` | Premium website, balance | 3,999 | Reusable | Before publishing |
| `bundle-premium-upgrade-advance` | Premium upgrade inside the Bundle, advance | 2,000 | Reusable | Only with an active Bundle scope |
| `bundle-premium-upgrade-balance` | Premium upgrade, balance | 2,000 | Reusable | Before publishing |
| `whatsapp-assistant-setup` | WhatsApp assistant setup | 2,999 | Reusable | Only when readiness = available |
| `whatsapp-assistant-month` | Assistant, one month | 999 | Reusable | Manual monthly link, **not** auto-billing |
| `review-care-month` | Review Care, one month | 799 | Reusable | No setup fee |
| `bundle-setup` | Bundle setup (includes Starter website) | 4,999 | Reusable | Decide whether the Bundle setup is also split |
| `bundle-month` | Bundle, one month | 1,499 | Reusable | Manual monthly link |

## Rules
- **Custom work:** confirm requirements and the scope in writing before sending any link.
- **Verification:** a payment counts as received only when it shows as `captured` in the Razorpay dashboard (or via the read-only connector). A redirect page, receipt screenshot or customer message is **not** proof.
- **Recurring billing:** none of these links charge automatically. Real auto-billing would need Razorpay Subscriptions (plans + customer mandate), which isn't built or tested. The site says so ("we send each month's link").
- **Per-client links:** for custom totals (extras, discounts), create a one-off link with the client's name in the description and `reference_id` = your order ID. Don't put it in `config.js`.
- **Secrets:** never paste API keys or key secrets into this repo. Payment Links need no keys on the website.

## Decisions still needed
1. Final approval of the 50/50 split, and the rounding (₹2,000 + ₹1,999 for Starter, ₹4,000 + ₹3,999 for Premium).
2. Whether the Bundle setup fee is paid in full upfront or split.
3. What happens to the advance if the client cancels mid-build (see `POLICY-DRAFTS.md` §4).
