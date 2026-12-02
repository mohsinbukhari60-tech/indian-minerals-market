# INDIAN MINERALS MARKET — release audit (2 Dec 2026)

## Reviewed files
- `functions/api/leads.js`
- `functions/api/listings.js`
- `functions/api/health.js`
- `public/index.html`
- `public/sw.js`
- `migrations/0001_launch_leads.sql`
- `migrations/0002_public_contact_consent.sql`
- `tests/pages-functions.test.js`
- `package.json` and `wrangler.toml`

## Confirmed release behaviour
- Both Buy and Sell leads are saved as published records with their correct lead type.
- Public listing results include both types.
- The API redacts contact values unless `public_contact = 1`.
- The frontend normalizes supported legacy/current type field names and displays the correct Buyer/Seller label.
- The WhatsApp button is generated only when the API returns an explicit consent flag and contact value.
- The lead API validates product, type, required fields, quantity, request size, JSON, and same-origin submissions; it includes a honeypot field.
- Migration 0002 adds the public-contact consent column and backfills existing published records. It must only be applied once.

## Automated verification
The Node test suite contains 15 tests. Run `npm test` from the project root. A passing result verifies the included API logic with a mocked D1 database and static homepage assertions. It does not verify production Cloudflare settings or live WhatsApp delivery.

## Not verified from this ZIP alone
- Whether migration 0001 and/or 0002 has already been applied to the production D1 database.
- Whether the production Pages project has the `DB` binding pointed at the intended database.
- Whether this ZIP is currently deployed to GitHub `main` or Cloudflare Pages.
- Real Buyer/Seller submissions and WhatsApp routing on the live domain.

## Data safety
Do not drop or recreate the existing D1 database. Inspect migration history and apply only pending migrations.
