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
  try {
    const r = await fetch(process.env.LLM_URL || 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
      body: JSON.stringify({ model: process.env.LLM_MODEL || 'gemini-3.8-flash', messages })
    });
    const data = await r.json();
    const reply = data && data.choices && data.choices[0] && data.choices[0].message.content;
    if (!r.ok || !reply) { console.error('LLM error', r.status, JSON.stringify(data).slice(0, 500)); return res.status(502).json({ error: 'AI service error ' + r.status }); }
    res.status(200).json({ reply });
  } catch (e) { res.status(502).json({ error: 'AI service unreachable' }); }
}
