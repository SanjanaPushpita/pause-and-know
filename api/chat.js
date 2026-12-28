// Vercel serverless function. The key stays on the server (Vercel env var), never in the page.
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const key = process.env.LLM_API_KEY;
  if (!key) return res.status(500).json({ error: 'LLM_API_KEY is not set' });
  const list = Array.isArray(req.body && req.body.messages) ? req.body.messages.slice(-12) : [];
  const messages = list
    .filter(m => ['user', 'assistant'].includes(m.role) && typeof m.content === 'string' && m.content)
    .map(m => ({ role: m.role, content: m.content.slice(0, 4000) }));
  if (!messages.length) return res.status(400).json({ error: 'No message' });
  messages.unshift({ role: 'system', content: 'You are a supportive, concise assistant for university students in Bangladesh. Reply in the language the user writes in (Bangla, Banglish or English). Do not ask for names or contact details. You are not a therapist; if someone may be in danger, urge them to contact emergency services (999) or a trusted person now.' });
  const base = 'https://generativelanguage.googleapis.com/v1beta/openai';
  const url = process.env.LLM_URL || base + '/chat/completions';
  const auth = { Authorization: 'Bearer ' + key.trim() };
  const ask = async model => {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...auth }, body: JSON.stringify({ model, messages }) });
    const text = await r.text();
    let data; try { data = JSON.parse(text); } catch (e) { data = {}; }
    if (Array.isArray(data)) data = data[0] || {};
    const reply = data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    return { ok: r.ok && !!reply, status: r.status, reply, why: (data.error && data.error.message) || text.slice(0, 200) };
  };
  try {
    const tried = [process.env.LLM_MODEL, 'gemini-3.8-flash', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'].filter(Boolean);
    let out;
    for (const m of tried) { out = await ask(m); if (out.ok || ![404, 429, 503].includes(out.status)) break; }
    if (!out.ok && out.status === 404 && !process.env.LLM_URL) {
      // none of those names work for this key: ask Google which models it has
      const list = await (await fetch(base + '/models', { headers: auth })).json();
      const found = (list.data || []).map(m => m.id.replace(/^models\//, ''))
        .filter(id => /^gemini.*flash/.test(id) && !/image|tts|audio|live|embed/.test(id) && !tried.includes(id)).sort().reverse();
      for (const m of found.slice(0, 4)) { out = await ask(m); if (out.ok) break; }
    }
    if (out.ok) return res.status(200).json({ reply: out.reply });
    console.error('LLM error', out.status, out.why);
    res.status(502).json({ error: 'AI service error ' + out.status + ': ' + String(out.why).slice(0, 200) });
  } catch (e) { res.status(502).json({ error: 'AI service unreachable: ' + e.message }); }
}
