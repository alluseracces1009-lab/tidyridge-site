# Google Form corrections (for the founder to apply in Google Forms)

I can read these forms but not edit them (Drive reports no edit capability for this connector), so please make these changes yourself. Findings come from the public form pages and the response sheets, checked 10 Dec 2026.

| Form | Drive ID |
|---|---|
| Tidyridge – Premium Website Setup | `1sm_cTQsW_ehAddXc3nSqgdIFFtWMpGFQIhcO04ZCzRM` |
| Tidyridge – WhatsApp Agent + Google Reviews Bundle | `1eJBBp9l-5TnXzCmoeQ_fgyGw_GXlrf_oCWN6YP1H_Rk` |
| Tidyridge – WhatsApp Booking Agent | `13nNmWLtBQfvD5U0_PRvejdqw00dQHlp-eRwCxIzfQ6I` |
| Tidyridge – Google Reviews Manager | `1YSgpG5c-Qx0MMpxi193GzXx8m1afp4G7E55jvOBJiug` |

## Problems that block using the forms on the website

1. **Payment screenshot before scope** (Premium Website form): the form asks the customer to pay and send a payment screenshot on WhatsApp before service begins. That conflicts with "confirm scope before payment", and a screenshot is not proof of payment.
2. **Required partner code**: "Referred by" (website form, choices tidy-tr01K/02T/03H only) and "Partner code" (bundle form) are required. A visitor coming straight from the website can't answer honestly.
3. **No template or package field**: the website form can't receive the template ID or package from the website.
4. **Name is outdated**: "Premium Website Setup" now has Starter and Premium packages.

## Corrected wording

**Title:** Tidyridge – Website enquiry
**Description:**
> Tell us about your business and the website you need. We'll reply on WhatsApp within one working day with questions or a written scope and quote. **Please don't pay anything yet.** We only send a Razorpay payment link after you have approved the scope.

**Questions (in order):**
1. Your name *(required)*
2. Business name *(required)*
3. WhatsApp number *(required)*, with help text "We'll contact you here."
4. Email *(optional)*
5. Type of business *(required)*: Salon / beauty · Clinic / dental · Restaurant / café / bakery · Gym / fitness · Other
6. City / area *(required)*
7. **Package you're interested in** *(optional, multiple choice)*. Choice text must be exactly: `Starter website` · `Premium website` · `Bundle` · `Not sure yet` (the website pre-fills these exact words). Help text: "Starter ₹3,999, one page · Premium ₹7,999, up to five pages · Bundle: website + WhatsApp assistant + Review Care."
8. **Template ID (if you picked a design)** *(optional, short answer)*, with help text "Filled in automatically if you came from a design page."
9. Describe your business in 2–3 lines *(required)*
10. How did you hear about us? *(optional)*: Tidyridge website · A Tidyridge partner (enter code below) · Google · Friend · Other
11. Partner code *(optional, short answer)*
12. Best time to contact you on WhatsApp *(required)*: Morning · Afternoon · Evening
13. Consent *(required checkbox)*: "I agree that Tidyridge may contact me on WhatsApp about this enquiry. See the privacy policy: https://tidyridge.in/privacy.html"

**Confirmation message:**
> Thank you! We've received your enquiry and will message you on WhatsApp within one working day. Please don't make any payment until you've received and approved a written scope.

Remove every instruction that asks for payment or a payment screenshot.

**Bundle / assistant / Review Care forms:** apply the same changes: optional partner code, the no-payment-yet note, the consent checkbox, and the "booking requests are confirmed by your staff" wording wherever the assistant is described.

## Connecting the corrected website form to the site

1. In the form, open ⋮ → **Get pre-filled link**, type `TEST-TEMPLATE` in "Template ID", choose "Starter website" in "Package", then press **Get link**.
2. The link looks like `https://docs.google.com/forms/d/e/<PUBLIC_ID>/viewform?usp=pp_url&entry.111=Starter+website&entry.222=TEST-TEMPLATE`.
3. Send me that link, or put it in `assets/js/config.js` yourself:
   ```js
   "website-enquiry": { enabled: true, url: "https://docs.google.com/forms/d/e/<PUBLIC_ID>/viewform",
                        prefill: { template: "entry.222", package: "entry.111" } }
   ```
4. Rebuild, then test on a phone. The site never guesses entry IDs.
