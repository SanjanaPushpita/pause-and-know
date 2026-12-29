// Forwards study or quick-feedback results to your private Google Sheet.
// SHEET_URL stays safely in Vercel env vars (never exposed in the browser).
export default async function handler(req, res) {
  const { SHEET_URL, STUDY_CODE } = process.env;
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  if (!SHEET_URL) return res.status(500).json({ error: 'SHEET_URL is not set' });

  const b = req.body || {};

  // Mode 1: Quick 30-second Feedback from normal app (no password needed for friends)
  if (b.mode === 'feedback') {
    const pid = String(b.pid || 'Guest').replace(/[^A-Za-z0-9 _.-]/g, '').slice(0, 30) || 'Guest';
    const ratings = (b.ratings && typeof b.ratings === 'object') ? b.ratings : null;
    if (!ratings) return res.status(400).json({ error: 'missing feedback data' });
    try {
      const r = await fetch(SHEET_URL.trim(), {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify({ pid, items: [], ratings })
      });
      const t = await r.text();
      if (!r.ok || !t.includes('"saved"')) return res.status(502).json({ error: 'Google Sheet did not confirm' });
      return res.status(200).json({ saved: true });
    } catch (e) {
      return res.status(502).json({ error: 'Google Sheet unreachable' });
    }
  }

  // Mode 2: Original ?study=1 moderator mode (preserved for teammate)
  if (!STUDY_CODE) return res.status(500).json({ error: 'STUDY_CODE is not set' });
  if (String(b.code || '') !== STUDY_CODE.trim()) return res.status(403).json({ error: 'wrong study code' });
  if (!/^P(0[1-9]|1[0-5])$/.test(b.pid) || !Array.isArray(b.items) || b.items.length > 40) return res.status(400).json({ error: 'bad data' });
  try {
    const r = await fetch(SHEET_URL.trim(), {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: JSON.stringify({ pid: b.pid, items: b.items, ratings: b.ratings })
    });
    const t = await r.text();
    if (!r.ok || !t.includes('"saved"')) return res.status(502).json({ error: 'Google Sheet did not confirm' });
    res.status(200).json({ saved: true });
  } catch (e) {
    res.status(502).json({ error: 'Google Sheet unreachable' });
  }
}