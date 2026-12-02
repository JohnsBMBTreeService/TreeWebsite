# Weekly QA checklist

Run this checklist once a week so broken forms, unanswered calls, or a dead financing link get caught early. Do not mark a check complete unless you actually tested it.

## 1. Quote and estimate forms

Test a real (or clearly labeled test) submission on each of these, and confirm a valid submit lands on `/thank-you.html`:

- [ ] Homepage quote form (`index.html` quote panel → web3forms)
- [ ] At least one city-page quote form (for example Biloxi or Ocean Springs)
- [ ] At least one service-page quote form (for example Tree Removal or Emergency Tree Service)
- [ ] Website chat email quote (optional chatbot form)

On `/thank-you.html` after a quote/estimate submit:

- [ ] The thank-you message is visible
- [ ] `dataLayer` includes a single `lead_form_submit` event (and it does not fire a second time if you refresh the same page load / script re-run)
- [ ] A second *new* valid submission (new navigation to thank-you) can fire again

Photo form (homepage “Submit Your Job Photos”):

- [ ] A valid photo submit lands on `/thank-you.html?source=photo`
- [ ] That visit does **not** fire `lead_form_submit` (photo uploads are not quote leads)

Failed or incomplete submits should still show the existing error / validation behavior and must not redirect to thank-you.

## 2. Phone line and click-to-call

- [ ] Call the published number, **1 (228) 365-5787**, and confirm it rings a staffed line during intended hours
- [ ] From a phone, tap a website `tel:` button (top bar, sticky “Call Now”, and an in-page Call button) and confirm it dials the same number
- [ ] Every clickable `tel:` link has `class="track-call-click"` and `data-dni="phone"` (for click tracking and later Dynamic Number Insertion)
- [ ] Visible phone numbers still read **1 (228) 365-5787** until DNI is actually turned on — do not change the number during QA unless a DNI swap is expected
- [ ] Note missed calls, very short calls, and peak call hours for ad scheduling

Call conversion tracking should use a **60-second minimum call duration** so accidental or short taps are not counted as leads.

## 3. Footer financing link

On the homepage and at least one inner page:

- [ ] The footer shows a **Financing Available** link at the bottom of the page
- [ ] The link has `id="footer-financing-link"` and `class="track-financing-click"`
- [ ] The link opens `https://l.gethearth.com/v1/r/KaFQlcME` in a new tab
- [ ] A financing-link click is tracked as a financing click only — it is **not** a primary lead unless a financing application is submitted

## 4. Lead quality and reporting (weekly review)

- [ ] Compare cost per lead for phone calls vs. form submissions; do not judge performance by form fills alone
- [ ] Classify new leads as **good**, **junk**, or **spam** in the tracking sheet
- [ ] Where supported, pass qualified conversions back into Google Ads as offline conversions
- [ ] Align ad schedules with hours when staff can actually answer the phone

## 5. Sign-off

- Date:
- Tested by:
- Pages / forms tested:
- Issues found:
- Follow-up owner:
