const PRODUCTS = new Set([
  "Raw Bauxite", "Calcined Bauxite", "High Alumina Cement",
  "Refractory Bricks", "White Fused Alumina", "Brown Fused Alumina",
  "Other Bauxite Products"
]);

const clean = (value, max) => String(value ?? "").trim().slice(0, max);

const reply = (data, status = 200) =>
  Response.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff"
    }
  });

export async function onRequestPost({ request, env }) {
  if (!env.DB) {
    return reply({
      success: false,
      error: "Database binding DB is not configured."
    }, 503);
  }

  const origin = request.headers.get("Origin");
  if (origin && origin !== new URL(request.url).origin) {
    return reply({ success: false, error: "Request origin not allowed." }, 403);
  }

  let raw;
  try {
    raw = await request.text();
  } catch {
    return reply({ success: false, error: "Could not read submission." }, 400);
  }

  if (new TextEncoder().encode(raw).byteLength > 12000) {
    return reply({ success: false, error: "Submission is too large." }, 413);
  }

  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return reply({ success: false, error: "Invalid request." }, 400);
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return reply({ success: false, error: "Invalid request." }, 400);
  }

  if (clean(body.website, 200)) {
    return reply({ success: true, message: "Received for review." }, 202);
  }

  const type = clean(body.type, 8);
  const product = clean(body.product, 80);
  const name = clean(body.name, 90);
  let contact = clean(body.contact, 100);
  const location = clean(body.location, 100);
  const details = clean(body.details, 1200);
  const quantity = body.quantity === "" || body.quantity == null
    ? null : Number(body.quantity);

  if (
    !["Buy", "Sell"].includes(type) ||
    !PRODUCTS.has(product) ||
    !name ||
    !contact ||
    (quantity !== null &&
      (!Number.isFinite(quantity) || quantity < 0 || quantity > 100000000))
  ) {
    return reply({
      success: false,
      error: "Please check the required fields."
    }, 400);
  }

  let status = "pending";

  if (body.publicContactConsent === true) {
    const digits = contact.replace(/\D/g, "");

    if (digits.length < 8 || digits.length > 15) {
      return reply({
        success: false,
        error: "Enter a WhatsApp number with country code (8–15 digits)."
      }, 400);
    }

    contact = digits;
    status = "published";
  }

  try {
    await env.DB.prepare(`
      INSERT INTO launch_leads
      (lead_type, product, company_name, contact, location,
       quantity_mt, details, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      type, product, name, contact, location,
      quantity, details, status
    ).run();

    return reply({
      success: true,
      status,
      message: status === "published"
        ? "Your listing is live. Visitors can contact your business on WhatsApp."
        : "Your lead was saved privately for review."
    }, status === "published" ? 201 : 202);

  } catch (error) {
    console.error("Lead insert failed", error);
    return reply({
      success: false,
      error: "Could not save lead. Check D1 binding and launch_leads table."
    }, 503);
  }
      }
