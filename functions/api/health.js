export async function onRequestGet({ env }) {
  if (!env.DB) {
    return Response.json(
      { success: false, error: "Database binding DB is missing." },
      { status: 503 }
    );
  }

  try {
    const total = await env.DB.prepare(
      "SELECT COUNT(*) AS count FROM launch_leads"
    ).first();

    const published = await env.DB.prepare(
      "SELECT COUNT(*) AS count FROM launch_leads WHERE status = 'published'"
    ).first();

    return Response.json({
      success: true,
      database: "connected",
      totalLeads: total?.count ?? 0,
      publishedListings: published?.count ?? 0
    }, {
      headers: { "Cache-Control": "no-store" }
    });
  } catch (error) {
    return Response.json(
      { success: false, error: "Database check failed." },
      { status: 500 }
    );
  }
}
