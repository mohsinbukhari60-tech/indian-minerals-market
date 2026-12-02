# INDIAN MINERALS MARKET

Cloudflare Pages project for the bauxite marketplace.

- Static website: `public/`
- Cloudflare Pages Functions: `functions/api/`
- D1 binding: `DB`
- D1 database: `indian-minerals-market-db`
- Migrations: `migrations/`
- Automated tests: `tests/`

## Buyer / Seller and WhatsApp behaviour

- Buyer requirements and Seller offers are both published as their correct type.
- A WhatsApp number is returned by the public listings API only when the submitter explicitly checks the public-contact consent box.
- Without consent, the listing remains public but the contact value is redacted.
- The platform does not verify products, laboratory reports, counterparties, payments, or commercial terms.

## Local checks

Run `npm test` (Node.js 18+). For local Cloudflare Pages development, run `npm install` and then `npm run dev`.

## Production deployment

1. Confirm the Pages project has the D1 binding named `DB` pointing to `indian-minerals-market-db`.
2. Check migration status before applying anything. Apply pending migrations only; do not delete or recreate the database.
3. Deploy the project to the existing Cloudflare Pages project `indian-minerals-market`.
4. Verify `/api/health` and `/api/listings`, then test one Buyer and one Seller enquiry with a test WhatsApp number controlled by you.

See `DEPLOYMENT_NOTES_HINDI.md` and `INSTALL_ONCE_HINDI.md` for the release checklist.
