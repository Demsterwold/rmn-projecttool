// Noor Bila: transcribeert een opgenomen bila en maakt er samenvatting, besluiten en acties van.
// Achtergrondfunctie. Het transcript wordt NIET bewaard. Het resultaat (voorstel) komt in bila_jobs en
// wacht tot Dorus het controleert. De audio wordt verwijderd zodra het voorstel is opgeslagen.
// Vereist: OPENAI_API_KEY, ANTHROPIC_API_KEY, SUPABASE_SERVICE_ROLE_KEY. Alleen aanroepbaar met een geldige login.
const SUPABASE_URL = 'https://oxzdddxjcqmhwsxiupic.supabase.co';
const PUBLISHABLE_KEY = 'sb_publishable_SpubcyCBwiZaZyjoA-LiCw_276Kf1rJ';

async function sbAdmin(method, path, body) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const headers = { apikey: key, Authorization: 'Bearer ' + key };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(SUPABASE_URL + '/rest/v1/' + path, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
  if (!res.ok) throw new Error('Supabase-fout (' + res.status + '): ' + (await res.text()).slice(0, 300));
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}
const setProgress = (id, pct) => sbAdmin('PATCH', 'bila_jobs?id=eq.' + id, { progress: Math.min(99, Math.max(0, Math.round(pct))) }).catch(() => {});

async function transcribeOneFile(path) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const a = await fetch(`${SUPABASE_URL}/storage/v1/object/meeting-audio/${path}`, { headers: { apikey: key, Authorization: 'Bearer ' + key } });
  if (!a.ok) throw new Error('Kon audio niet ophalen (' + a.status + ')');
  const form = new FormData();
  form.append('file', await a.blob(), 'bila.webm'); form.append('model', 'gpt-4o-transcribe'); form.append('language', 'nl');
  const r = await fetch('https://api.openai.com/v1/audio/transcriptions', { method: 'POST', headers: { Authorization: 'Bearer ' + process.env.OPENAI_API_KEY }, body: form });
  if (!r.ok) throw new Error('Transcriptie-fout: ' + (await r.text()).slice(0, 200));
  return (await r.json()).text;
}

export default async (req) => {
  let jobId;
  try {
    const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
    if (!token) return new Response('Niet ingelogd', { status: 401 });
    const who = await fetch(SUPABASE_URL + '/auth/v1/user', { headers: { apikey: PUBLISHABLE_KEY, Authorization: 'Bearer ' + token } });
    if (!who.ok) return new Response('Niet ingelogd', { status: 401 });
    const body = await req.json(); jobId = body.job; const person = String(body.person || '').slice(0, 60);
    const rows = await sbAdmin('GET', 'bila_jobs?id=eq.' + jobId + '&select=audio_paths');
    const paths = (rows[0] && rows[0].audio_paths) || [];
    if (!paths.length) throw new Error('Geen audio gevonden bij deze opname.');
    await sbAdmin('PATCH', 'bila_jobs?id=eq.' + jobId, { status: 'processing', progress: 5, error: null });

    let done = 0;
    const parts = await Promise.all(paths.map((p, i) => transcribeOneFile(p).then((text) => { done++; setProgress(jobId, 5 + done / paths.length * 55); return { i, text }; })));
    parts.sort((a, b) => a.i - b.i);
    const transcript = parts.map((p) => p.text).join(' ');
    await setProgress(jobId, 65);

    const isMgr = person === 'Elles';
    const prompt = `Je helpt Dorus (Productmanager Video & Audio bij RMN). Hieronder staat het transcript van een bila (1-op-1) met ${person}${isMgr ? ' (zijn leidinggevende)' : ' (teamlid)'}. Maak er een feitelijke, werkgerichte verwerking van. Geen persoonlijke of privezaken, geen gezondheids- of gedragsoordelen: laat die weg.

Geef ALLEEN geldige JSON:
{"summary":"3-6 zinnen, feitelijk","decisions":["..."],"notes":["korte werkgerichte notities"],"tasks_her":["acties voor ${person}"],"tasks_me":["acties voor Dorus"],"next_bila":["onderwerpen voor de volgende bila"],"proposals":[{"text":"wat naar het team kan","person":"Josephine|Lois|Rosella|Esther|onbekend"}]}
${isMgr ? 'Bij Elles: tasks_her blijft leeg; proposals zijn punten die Dorus kan doorzetten naar zijn team. Niets wordt automatisch doorgezet.' : 'proposals blijft leeg.'}
Verzin niets dat niet in het transcript staat.

Transcript:
"""
${transcript.slice(0, 80000)}
"""`;
    await setProgress(jobId, 80);
    const c = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' }, body: JSON.stringify({ model: 'claude-sonnet-4-6', max_tokens: 2500, messages: [{ role: 'user', content: prompt }] }) });
    if (!c.ok) throw new Error('Claude-fout: ' + (await c.text()).slice(0, 200));
    const d = await c.json();
    let p; try { p = JSON.parse(((d.content && d.content[0] && d.content[0].text) || '').replace(/```json|```/g, '').trim()); } catch (e) { throw new Error('Kon het antwoord niet lezen. De audio blijft bewaard, probeer opnieuw.'); }
    if (!p.summary) throw new Error('Geen samenvatting gemaakt. De audio blijft bewaard, probeer opnieuw.');
    const result = { summary: p.summary, decisions: p.decisions || [], notes: p.notes || [], tasks_her: p.tasks_her || [], tasks_me: p.tasks_me || [], next_bila: p.next_bila || [], proposals: p.proposals || [] };
    await sbAdmin('PATCH', 'bila_jobs?id=eq.' + jobId, { result, status: 'ready', progress: 100 });

    // audio definitief verwijderen, pas nadat het voorstel veilig is opgeslagen
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const ok = await Promise.all(paths.map((x) => fetch(`${SUPABASE_URL}/storage/v1/object/meeting-audio/${x}`, { method: 'DELETE', headers: { apikey: key, Authorization: 'Bearer ' + key } }).then((r) => r.ok).catch(() => false)));
    if (ok.every(Boolean)) await sbAdmin('PATCH', 'bila_jobs?id=eq.' + jobId, { audio_paths: [] });
    else console.error('noor-bila: audio niet volledig verwijderd voor', jobId);
  } catch (err) {
    console.error('noor-bila error:', err);
    if (jobId) { try { await sbAdmin('PATCH', 'bila_jobs?id=eq.' + jobId, { status: 'error', error: String(err.message || err).slice(0, 300) }); } catch (e) {} }
  }
};
export const config = { path: '/.netlify/functions/noor-bila', background: true };
