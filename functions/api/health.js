export async function onRequestGet({ env }) {
  if (!env.DB) return Response.json({ success: false, error: "D1 binding DB is not configured for this Pages deployment." }, { status: 503 });
  try {
    const result = await env.DB.prepare("SELECT COUNT(*) AS total, SUM(CASE WHEN status = 'published' THEN 1 ELSE 0 END) AS published FROM launch_leads").first();
    return Response.json({ success: true, project: "INDIAN MINERALS MARKET", status: "running", database: "connected", saved_leads: Number(result?.total || 0), published_listings: Number(result?.published || 0) }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Health check failed", error);
    return Response.json({ success: false, project: "INDIAN MINERALS MARKET", status: "degraded", database: "unavailable", error: "The launch_leads table is not accessible. Check the D1 binding and schema." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
