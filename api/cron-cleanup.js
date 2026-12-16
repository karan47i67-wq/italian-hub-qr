export default async function handler(req, res) {
  const sbUrl = 'https://cfiyprmkooojfnwirzjr.supabase.co';
  const sbKey = 'sb_publishable_bX1RRryw6x7I_ryRpVUZbA_sHBHRZ9f';
  try {
    const r = await fetch(`${sbUrl}/rest/v1/rpc/daily_maintenance_cleanup`, {
      method: 'POST',
      headers: { apikey: sbKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    return res.status(200).json({ ok: true, status: r.status, ranAt: new Date().toISOString() });
  } catch (e) {
    return res.status(500).json({ ok: false, error: String(e?.message || e) });
  }
}
