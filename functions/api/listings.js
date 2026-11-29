export async function onRequestGet({ request, env }) {
  if (!env.DB) {
    return Response.json(
      { success: false, error: "Database binding DB is missing." },
      { status: 503 }
    );
  }

  try {
    const result = await env.DB.prepare(`
      SELECT
        lead_type AS type,
        product,
        company_name AS name,
        contact,
        location,
        quantity_mt AS quantity,
        details
      FROM launch_leads
      WHERE status = 'published'
      ORDER BY rowid DESC
      LIMIT 100
    `).all();

    return Response.json(
      { success: true, listings: result.results || [] },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return Response.json(
      { success: false, error: "Could not load listings." },
      { status: 500 }
    );
  }
}
