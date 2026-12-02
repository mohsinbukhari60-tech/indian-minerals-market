export async function onRequestGet({ env }) {
  if (!env.DB) return Response.json({ success: false, error: "D1 binding DB is not configured." }, { status: 503 });
  try {
    // Both listing types are public; contact is returned only after explicit consent.
    const result = await env.DB.prepare(`SELECT id, lead_type, product, company_name,
        CASE WHEN public_contact = 1 THEN contact ELSE NULL END AS contact,
        public_contact, location, quantity_mt, details, created_at
      FROM launch_leads
      WHERE status = 'published' AND lead_type IN ('Buy', 'Sell')
      ORDER BY created_at DESC LIMIT 100`).all();
    return Response.json({ success: true, listings: result.results || [] }, { headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
  } catch (error) {
    console.error("Public listings query failed", error);
    return Response.json({ success: false, error: "Could not load published listings." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
