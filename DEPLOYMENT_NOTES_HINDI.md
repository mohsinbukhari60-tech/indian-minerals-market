# INDIAN MINERALS MARKET — Launch release

## Is release mein kya kaam karta hai
- Approved emerald/gold homepage, mountain logo aur approved bauxite mine hero image preserve hain.
- Product category cards ke photos hidden hain; product names aur design preserve hain.
- Fake/demo buyer-seller entries nahi hain. Marketplace sirf D1 database ki published entries dikhata hai.
- `/api/health` D1 connection aur lead counts check karta hai.
- `/api/leads` buyer requirement aur seller offer save karta hai.
- `/api/listings` sirf published listings deta hai.
- User ki explicit permission ke bina WhatsApp contact public nahi hota. Consent + valid WhatsApp number hone par listing publish hoti hai. Consent na ho to lead `pending` rehti hai aur public page par nahi dikhti.
- Public contact WhatsApp button se khulta hai; contact number page par plain text mein display nahi hota.
- Indian (+91) public WhatsApp numbers ke liye exactly 10 mobile digits validate hote hain; extra/missing digits wali entry reject hoti hai.
- Existing D1 tables ko drop ya overwrite nahi kiya gaya.

## GitHub / Cloudflare Pages deployment

1. Existing GitHub repository ka ZIP/backup alag safe rakhein.
2. Is ZIP ke andar ke project files repository root mein upload/replace karein: `public/`, `functions/`, `migrations/`, `tests/`, `package.json`, `wrangler.toml`, `README.md`.
3. Cloudflare Dashboard → Workers & Pages → existing Pages project → Settings → Builds & deployments:
   - Framework preset: None
   - Build command: blank / none
   - Build output directory: `public`
   - Root directory: `/` (repository root)
4. Cloudflare Pages project → Settings → Functions → D1 database bindings:
   - Variable name: `DB`
   - Database: existing `indian-minerals-market-db`
   - Save, then redeploy latest deployment.
5. D1 database mein `launch_leads` table hona zaroori hai. Agar table pehle se hai to migration dobara manually run na karein. Agar table nahi hai, Cloudflare D1 Console mein `migrations/0001_launch_leads.sql` ka SQL ek baar run karein.
6. Deployment ke baad `https://YOUR-PAGES-DOMAIN/api/health` open karein. Expected: `success: true`, `database: connected`.
7. Website se test seller listing submit karein. WhatsApp number country code ke saath dein aur public-contact consent tick karein.
8. Marketplace mein listing dikhni chahiye. WhatsApp button par tap karke correct contact open hona chahiye.
9. Private enquiry test ke liye consent unticked rakhein. Response mein saved/pending message aana chahiye aur listing public marketplace mein nahi dikhni chahiye.
10. D1 Studio mein verify karein:

```sql
SELECT id, lead_type, product, company_name, status, created_at
FROM launch_leads
ORDER BY created_at DESC
LIMIT 20;
```

## Local tests

```bash
npm install
npm test
npm run dev
```

## Abhi kya included nahi hai
- Member registration, secure login aur user dashboards
- Admin moderation dashboard
- Automatic email / WhatsApp notifications
- Uploading product images and lab reports

Yeh release functional public marketplace intake MVP hai. Login/notification features ko active batakar dikhaya nahi gaya hai. Marketplace sirf buyer-seller introductions facilitate karta hai; product quality, documents, payment, shipment aur contract ki verification buyer/seller ki zimmedari hai.
