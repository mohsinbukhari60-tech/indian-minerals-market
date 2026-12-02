const PRODUCTS = new Set([
  "Raw Bauxite", "Calcined Bauxite", "High Alumina Cement",
  "Refractory Bricks", "White Fused Alumina", "Brown Fused Alumina",
  "Other Bauxite Products"
]);
const clean = (value, max) => String(value ?? "").trim().slice(0, max);
const reply = (data, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });

export async function onRequestPost({ request, env }) {
  if (!env.DB) return reply({ success: false, error: "Database binding DB is not configured for this Pages deployment." }, 503);
  const origin = request.headers.get("Origin");
  if (origin && origin !== new URL(request.url).origin) return reply({ success: false, error: "Request origin not allowed." }, 403);
  let raw;
  try { raw = await request.text(); } catch { return reply({ success: false, error: "Could not read the submission." }, 400); }
  if (new TextEncoder().encode(raw).byteLength > 12000) return reply({ success: false, error: "Submission is too large." }, 413);
  let body;
  try { body = JSON.parse(raw); } catch { return reply({ success: false, error: "Invalid request." }, 400); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return reply({ success: false, error: "Invalid request." }, 400);
  // Bot honeypot: silently accept, but never store.
  if (clean(body.website, 200)) return reply({ success: true, message: "Your enquiry has been received for review." }, 202);

  const type = clean(body.type, 8);
  const product = clean(body.product, 80);
  const name = clean(body.name, 90);
  let contact = clean(body.contact, 100);
  const location = clean(body.location, 100);
  const details = clean(body.details, 1200);
  const quantity = body.quantity === "" || body.quantity == null ? null : Number(body.quantity);
  if (!["Buy", "Sell"].includes(type) || !PRODUCTS.has(product) || !name || !contact ||
      (quantity !== null && (!Number.isFinite(quantity) || quantity < 0 || quantity > 100000000))) {
    return reply({ success: false, error: "Please check the required fields and try again." }, 400);
  }
  // Both Buy and Sell cards are public. A WhatsApp number is public only
  // when the submitter explicitly consents; otherwise contact remains private.
  const publicContact = body.publicContactConsent === true;
  if (publicContact) {
    const digits = contact.replace(/\D/g, "");
    if (digits.length < 8 || digits.length > 15) {
      return reply({ success: false, error: "For a public WhatsApp button, enter a valid number with country code (8–15 digits)." }, 400);
    }
    if (digits.startsWith("91") && (digits.length !== 12 || !/[6-9]/.test(digits[2]))) {
      return reply({ success: false, error: "For an Indian WhatsApp number, enter +91 followed by exactly 10 mobile digits." }, 400);
    }
    contact = digits;
  }
  const status = "published";
  try {
    await env.DB.prepare(`INSERT INTO launch_leads
      (lead_type, product, company_name, contact, public_contact, location, quantity_mt, details, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`) 
      .bind(type, product, name, contact, publicContact ? 1 : 0, location, quantity, details, status).run();
    const message = publicContact
      ? `Your ${type === "Buy" ? "buyer requirement" : "seller offer"} is live. Visitors can contact you on WhatsApp.`
      : `Your ${type === "Buy" ? "buyer requirement" : "seller offer"} is live. Your contact number is hidden because public-contact consent was not given.`;
    return reply({ success: true, status, message }, 201);
  } catch (error) {
    console.error("Lead insert failed", error);
    return reply({ success: false, error: "The marketplace could not save this lead. Please check the D1 binding and launch_leads table." }, 503);
  }
}
