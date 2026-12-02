# मोबाइल से एक बार में अपडेट — INDIAN MINERALS MARKET

यह ZIP पूरे project की root directory है। इसे खोलकर अंदर की files को अलग-अलग root पर न रखें; folder paths जस के तस रहने चाहिए।

## इसमें क्या है
- `functions/api/` — health, leads और listings API
- `migrations/` — D1 की दो migration files
- `public/` — homepage, images, manifest और service worker
- `tests/` — automated tests
- `package.json`, `wrangler.toml`, README और deployment notes

## GitHub पर
पूरे project को repository root में रखना है ताकि GitHub में `functions/api/leads.js`, `migrations/...`, `public/index.html` जैसे paths बनें। GitHub मोबाइल website पर folder upload का अनुभव browser/device के अनुसार अलग हो सकता है; अगर वह folder structure नहीं रखता तो commit न करें। ZIP को repository में upload कर देना deployment नहीं है — Cloudflare Pages ZIP को अपने-आप extract नहीं करता।

## Cloudflare पर
- Existing D1 database को delete या recreate नहीं करना है।
- Migration history देखकर सिर्फ pending migrations apply करनी हैं।
- `DB` binding existing database `indian-minerals-market-db` से जुड़ी होनी चाहिए।
- Production deployment और Buyer/Seller live WhatsApp test अलग से जरूरी हैं।

## Security
WhatsApp number केवल स्पष्ट consent के बाद public API response में आता है। Consent न होने पर listing public रहती है, contact private रहता है।
