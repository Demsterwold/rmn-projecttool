// Noor Inbox: verwerkt een geplakte mailtekst of notitie tot samenvatting, besluiten en actiepunten.
// Er wordt niets opgeslagen in deze functie en de ruwe tekst wordt niet bewaard.
// Vereist ANTHROPIC_API_KEY. Alleen aanroepbaar met een geldige Supabase-login (token in Authorization).
const SUPABASE_URL = 'https://oxzdddxjcqmhwsxiupic.supabase.co';
const PUBLISHABLE_KEY = 'sb_publishable_SpubcyCBwiZaZyjoA-LiCw_276Kf1rJ';
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json' } });

export default async (req) => {
  try {
    const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
    if (!token) return json({ error: 'Niet ingelogd' }, 401);
    const who = await fetch(SUPABASE_URL + '/auth/v1/user', { headers: { apikey: PUBLISHABLE_KEY, Authorization: 'Bearer ' + token } });
    if (!who.ok) return json({ error: 'Niet ingelogd' }, 401);

    const { text, projects } = await req.json();
    if (!text || text.trim().length < 20) return json({ error: 'Plak eerst een tekst' }, 400);
    const list = (projects || []).map((p) => `- ${p.id}: ${p.name}`).join('\n');
    const prompt = `Je helpt Dorus (Productmanager Video & Audio bij RMN). Hij plakt de tekst van een mail of notitie. Maak er een feitelijke, projectgerichte verwerking van. Geen persoonlijke zaken, geen oordelen over personen. Teamleden: Josephine, Lois, Rosella (stagiair).

Bestaande projecten en shows:
${list}

Geef ALLEEN geldige JSON, zonder uitleg:
{"summary":"2-4 zinnen, feitelijk","title":"korte titel van max 8 woorden","decisions":["..."],"actions":[{"text":"...","who":"Dorus|Josephine|Lois|Rosella|onbekend","deadline":"YYYY-MM-DD of null"}],"reminders":["alleen voor Dorus zelf"],"update_line":"max 12 woorden voor de tijdlijn","project_id":"id uit de lijst of null","project_confidence":"hoog|laag","candidates":["ids van mogelijke projecten"],"new_project_name":"naam als dit duidelijk over iets nieuws gaat, anders null"}

Kies project_id alleen als de tekst er duidelijk over gaat (project_confidence hoog). Twijfel je, zet dan project_id op null en noem kandidaten. Verzin niets dat niet in de tekst staat.

Tekst:
"""
${text.slice(0, 20000)}
"""`;
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: 'claude-sonnet-4-6', max_tokens: 2000, messages: [{ role: 'user', content: prompt }] })
    });
    if (!r.ok) return json({ error: 'Claude-fout: ' + (await r.text()).slice(0, 200) }, 502);
    const d = await r.json();
    const raw = (d.content && d.content[0] && d.content[0].text || '').replace(/```json|```/g, '').trim();
    let p; try { p = JSON.parse(raw); } catch (e) { return json({ error: 'Kon het antwoord niet lezen, probeer opnieuw' }, 502); }
    return json({
      summary: p.summary || '', title: p.title || 'Mail', decisions: p.decisions || [], actions: p.actions || [], reminders: p.reminders || [],
      update_line: p.update_line || '', project_id: p.project_id || null, project_confidence: p.project_confidence || 'laag',
      candidates: p.candidates || [], new_project_name: p.new_project_name || null
    });
  } catch (err) { return json({ error: err.message }, 500); }
};
