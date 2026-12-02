import test from 'node:test';
import assert from 'node:assert/strict';
import { onRequestPost } from '../functions/api/leads.js';
import { onRequestGet as getListings } from '../functions/api/listings.js';
import { onRequestGet as getHealth } from '../functions/api/health.js';
import { readFileSync } from 'node:fs';

function makeDb() {
  const rows = [];
  return {
    rows,
    prepare(sql) {
      return {
        sql, values: [],
        bind(...values) { this.values = values; return this; },
        async run() {
          const [lead_type, product, company_name, contact, public_contact, location, quantity_mt, details, status] = this.values;
          rows.push({ id: rows.length + 1, lead_type, product, company_name, contact, public_contact, location, quantity_mt, details, status, created_at: new Date().toISOString() });
          return { success: true };
        },
        async all() {
          assert.match(this.sql, /CASE\s+WHEN\s+public_contact\s*=\s*1\s+THEN\s+contact\s+ELSE\s+NULL/i);
          assert.match(this.sql, /WHERE\s+status\s*=\s*'published'/i);
          const results = rows.filter(r => r.status === 'published' && ['Buy', 'Sell'].includes(r.lead_type))
            .sort((a,b) => b.id-a.id)
            .map(r => ({ ...r, contact: r.public_contact === 1 ? r.contact : null }));
          return { results };
        },
        async first() { return { total: rows.length, published: rows.filter(r => r.status === 'published').length }; }
      };
    }
  };
}
const req = (body, origin = 'https://example.pages.dev') => new Request('https://example.pages.dev/api/leads', {
  method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin }, body: JSON.stringify(body)
});
const lead = (extra = {}) => ({ type: 'Sell', product: 'Calcined Bauxite', name: 'Lincoln Bauxite', contact: '+91 9898157784', location: 'Gujarat, India', quantity: '1000', details: 'Al2O3 85-88%', ...extra });

test('buyer listing with consent is public and exposes WhatsApp contact', async () => {
  const DB = makeDb();
  const response = await onRequestPost({ request: req(lead({ type: 'Buy', name: 'ABC Refractories', publicContactConsent: true })), env: { DB } });
  assert.equal(response.status, 201);
  assert.equal(DB.rows[0].lead_type, 'Buy');
  assert.equal(DB.rows[0].public_contact, 1);
  assert.equal(DB.rows[0].contact, '919898157784');
  const data = await (await getListings({ env: { DB } })).json();
  assert.equal(data.listings[0].lead_type, 'Buy');
  assert.equal(data.listings[0].contact, '919898157784');
});

test('buyer listing without consent is public but WhatsApp remains private', async () => {
  const DB = makeDb();
  await onRequestPost({ request: req(lead({ type: 'Buy', publicContactConsent: false })), env: { DB } });
  const data = await (await getListings({ env: { DB } })).json();
  assert.equal(data.listings.length, 1);
  assert.equal(data.listings[0].lead_type, 'Buy');
  assert.equal(data.listings[0].contact, null);
});

test('seller listing with consent is public and exposes normalized WhatsApp contact', async () => {
  const DB = makeDb();
  await onRequestPost({ request: req(lead({ publicContactConsent: true })), env: { DB } });
  const data = await (await getListings({ env: { DB } })).json();
  assert.equal(data.listings[0].lead_type, 'Sell');
  assert.equal(data.listings[0].contact, '919898157784');
});

test('seller listing without consent is public but WhatsApp remains private', async () => {
  const DB = makeDb();
  await onRequestPost({ request: req(lead({ publicContactConsent: false })), env: { DB } });
  const data = await (await getListings({ env: { DB } })).json();
  assert.equal(data.listings.length, 1);
  assert.equal(data.listings[0].lead_type, 'Sell');
  assert.equal(data.listings[0].contact, null);
});

test('public consent requires a valid WhatsApp number, not email', async () => {
  const DB = makeDb();
  const response = await onRequestPost({ request: req(lead({ contact: 'business@example.com', publicContactConsent: true })), env: { DB } });
  assert.equal(response.status, 400);
  assert.equal(DB.rows.length, 0);
});

test('invalid Indian WhatsApp number with extra digits is rejected', async () => {
  const DB = makeDb();
  const response = await onRequestPost({ request: req(lead({ contact: '+91 989815778460', publicContactConsent: true })), env: { DB } });
  assert.equal(response.status, 400);
  assert.equal(DB.rows.length, 0);
});

test('private contact can be an email address', async () => {
  const DB = makeDb();
  const response = await onRequestPost({ request: req(lead({ contact: 'buyer@example.com', type: 'Buy', publicContactConsent: false })), env: { DB } });
  assert.equal(response.status, 201);
  assert.equal(DB.rows[0].public_contact, 0);
});

test('unsupported product is rejected', async () => {
  const DB = makeDb();
  const response = await onRequestPost({ request: req(lead({ product: 'Bentonite' })), env: { DB } });
  assert.equal(response.status, 400);
  assert.equal(DB.rows.length, 0);
});

test('cross-origin form submission is rejected', async () => {
  const DB = makeDb();
  const response = await onRequestPost({ request: req(lead(), 'https://attacker.example'), env: { DB } });
  assert.equal(response.status, 403);
  assert.equal(DB.rows.length, 0);
});

test('honeypot submission is accepted but never stored', async () => {
  const DB = makeDb();
  const response = await onRequestPost({ request: req(lead({ website: 'bot-filled' })), env: { DB } });
  assert.equal(response.status, 202);
  assert.equal(DB.rows.length, 0);
});

test('health reports database counts', async () => {
  const DB = makeDb();
  await onRequestPost({ request: req(lead({ publicContactConsent: true })), env: { DB } });
  await onRequestPost({ request: req(lead({ type: 'Buy' })), env: { DB } });
  const data = await (await getHealth({ env: { DB } })).json();
  assert.equal(data.success, true);
  assert.equal(data.saved_leads, 2);
  assert.equal(data.published_listings, 2);
});

test('homepage keeps Buy/Sell labels and renders a type-specific WhatsApp button only for consented contacts', () => {
  const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  assert.match(html, /normalizeListingType\(rawType\)/);
  assert.match(html, /const contact=publicContact\?x\.contact:null/);
  assert.doesNotMatch(html, /public_contact===undefined\?x\.contact/);
  assert.match(html, /WhatsApp \$\{x\.type==="Buy"\?"Buyer":"Seller"\}/);
  assert.match(html, /I agree to publish this WhatsApp number on my public listing/);
  assert.match(html, /x\.lead_type\?\?x\.type\?\?x\.listing_type/);
  assert.match(html, /x\.company_name\|\|x\.name/);
  assert.match(html, /x\.quantity_mt\?\?x\.quantity\?\?x\.qty/);
  const migration = readFileSync(new URL('../migrations/0002_public_contact_consent.sql', import.meta.url), 'utf8');
  assert.match(migration, /ADD COLUMN public_contact/);
  assert.match(migration, /WHERE status = 'published'/);
});

test('lead API returns a clear 503 when the D1 binding is missing', async () => {
  const response = await onRequestPost({ request: req(lead()), env: {} });
  assert.equal(response.status, 503);
  const data = await response.json();
  assert.equal(data.success, false);
});

test('lead API rejects malformed JSON without writing to D1', async () => {
  const DB = makeDb();
  const request = new Request('https://example.pages.dev/api/leads', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://example.pages.dev' }, body: '{not-json'
  });
  const response = await onRequestPost({ request, env: { DB } });
  assert.equal(response.status, 400);
  assert.equal(DB.rows.length, 0);
});

test('lead API rejects oversized submissions before parsing or storing', async () => {
  const DB = makeDb();
  const request = new Request('https://example.pages.dev/api/leads', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://example.pages.dev' }, body: JSON.stringify({ details: 'x'.repeat(13000) })
  });
  const response = await onRequestPost({ request, env: { DB } });
  assert.equal(response.status, 413);
  assert.equal(DB.rows.length, 0);
});
