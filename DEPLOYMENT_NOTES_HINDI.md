# INDIAN MINERALS MARKET — deployment notes (2 Dec 2026)

## Release behaviour
- `functions/api/leads.js` saves both Buy and Sell submissions as published marketplace listings.
- `functions/api/listings.js` returns both listing types with the correct `lead_type` and redacts `contact` unless `public_contact = 1`.
- `public/index.html` normalizes supported Buy/Sell field names, displays Buyer Requirement versus Seller Offer correctly, and creates a WhatsApp link only when the consent flag and a usable contact number are both present.
- `migrations/0002_public_contact_consent.sql` adds the consent flag. It backfills already-published rows because the earlier release only published a lead after public-contact consent.
- `public/sw.js` uses a new cache key so returning visitors fetch the corrected site assets.

## Safe deployment order
1. In Cloudflare D1, inspect migration history for `indian-minerals-market-db`. Do not drop, recreate, or clear the database.
2. If `0001_launch_leads.sql` is not applied, apply it first. If already applied, do not rerun it manually.
3. Apply `0002_public_contact_consent.sql` only if it is still pending. Do not run it twice manually; it contains an `ALTER TABLE` statement.
4. In Cloudflare Pages settings, confirm the production D1 binding is named exactly `DB` and points to `indian-minerals-market-db`.
5. Publish the repository update to the existing `main` branch / existing Pages project.
6. Wait for the deployment to complete. Check `/api/health` and `/api/listings`.
7. Test one Buyer and one Seller submission using a test WhatsApp number controlled by you. Confirm the type label, company name, consent behaviour, and `wa.me` destination.

## Expected public behaviour
- Buyer listing: displays “Buyer requirement”.
- Seller listing: displays “Seller offer”.
- Consent checked with a valid number: matching WhatsApp button is visible.
- Consent not checked: listing remains public, but no phone number or WhatsApp button is exposed.

Do not use a real person's private number in a public test without their permission. Automated tests do not prove that production D1, Pages bindings, deployment, or live WhatsApp links are correct.
