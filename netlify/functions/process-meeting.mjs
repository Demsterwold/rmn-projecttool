// Netlify Background Function: transcribeert audio + stelt taken voor, en schrijft
// het resultaat direct terug naar Supabase. Draait tot 15 minuten (i.p.v. 10 seconden
// bij een gewone functie), nodig voor langere meeting-opnames.
//
// Lange opnames worden aan de opname-kant al automatisch in stukken van ~18 minuten
// geknipt (audio_paths, een lijst). Deze stukken worden PARALLEL getranscribeerd
// (i.p.v. na elkaar) met het gpt-4o-transcribe-model, en daarna in de juiste volgorde
// weer aan elkaar geplakt tot één doorlopend transcript. Tussentijdse voortgang (0-100)
// wordt in de kolom "progress" bijgewerkt zodat de tool een percentage kan tonen.
//
// Vereiste environment variables in Netlify:
//   OPENAI_API_KEY       - voor transcriptie
//   ANTHROPIC_API_KEY     - voor taak-extractie
//   SUPABASE_SERVICE_ROLE_KEY - geheime sleutel (NIET de publishable key) om te mogen schrijven

const SUPABASE_URL = 'https://oxzdddxjcqmhwsxiupic.supabase.co';

async function sbAdmin(method, path, body) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const headers = { apikey: key, Authorization: 'Bearer ' + key };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(SUPABASE_URL + '/rest/v1/' + path, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
  if (!res.ok) { const t = await res.text(); throw new Error('Supabase-fout (' + res.status + '): ' + t.slice(0, 300)); }
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

async function setProgress(noteId, pct) {
  try { await sbAdmin('PATCH', 'meeting_notes?id=eq.' + noteId, { progress: Math.min(99, Math.max(0, Math.round(pct))) }); } catch (e) {}
}

async function transcribeOneFile(path) {
  // Bucket "meeting-audio" is privé: ophalen met de geheime sleutel, niet via een publieke link.
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const audioRes = await fetch(`${SUPABASE_URL}/storage/v1/object/meeting-audio/${path}`, { headers: { apikey: key, Authorization: 'Bearer ' + key } });
  if (!audioRes.ok) throw new Error('Kon audio niet ophalen (' + audioRes.status + ')');
  const audioBlob = await audioRes.blob();

  const form = new FormData();
  form.append('file', audioBlob, 'meeting.webm');
  form.append('model', 'gpt-4o-transcribe');
  form.append('language', 'nl');

  const whisperRes = await fetch('https://api.openai.com/v1/audio/transcriptions', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + process.env.OPENAI_API_KEY },
    body: form
  });
  if (!whisperRes.ok) { const t = await whisperRes.text(); throw new Error('Transcriptie-fout: ' + t.slice(0, 300)); }
  const { text } = await whisperRes.json();
  return text;
}

export default async (req) => {
  let noteId;
  try {
    const body = await req.json();
    noteId = body.noteId;
    const { projectId } = body;

    const note = await sbAdmin('GET', 'meeting_notes?id=eq.' + noteId + '&select=audio_path,audio_paths');
    const row = note[0] || {};
    const paths = (row.audio_paths && row.audio_paths.length) ? row.audio_paths : (row.audio_path ? [row.audio_path] : []);
    if (!paths.length) throw new Error('Geen audiobestand gevonden bij deze opname.');

    // 1. Transcriptie: alle stukken PARALLEL, daarna in de juiste volgorde aan elkaar
    // geplakt. Voortgang loopt van 5% naar 60% naarmate stukken terugkomen.
    await setProgress(noteId, 5);
    let done = 0;
    const transcriptParts = await Promise.all(paths.map((path, i) => {
      return transcribeOneFile(path).then(text => {
        done++;
        setProgress(noteId, 5 + (done / paths.length) * 55);
        return { i, text };
      });
    }));
    transcriptParts.sort((a, b) => a.i - b.i);
    const transcript = transcriptParts.map(p => p.text).join(' ');
    await setProgress(noteId, 65);

    // 2. Taken + samenvatting
    const projects = await sbAdmin('GET', 'projects?select=id,name,type');
    const projectList = (projects || []).map(p => `- ${p.id}: ${p.name}`).join('\n');
    const prompt = `Je krijgt het transcript van een werkmeeting (Nederlands). Maak er drie dingen van: (1) een korte, feitelijke samenvatting van wat er besproken is, (2) de besluiten die genomen zijn, (3) concrete, uitvoerbare actiepunten/taken. Blijf feitelijk en projectgericht: laat persoonlijke of privé-opmerkingen weg.

Beschikbare projecten:
${projectList}

Het huidige project waar deze meeting bij is opgenomen is: ${projectId}. Gebruik dat als project_id, tenzij de taak duidelijk over een ander project uit de lijst gaat.

Geef ALLEEN geldige JSON terug, in dit exacte formaat, zonder uitleg ervoor of erna:
{"summary": "3-6 zinnen die samenvatten wat er besproken is, in doorlopende tekst", "decisions": ["kort besluit"], "tasks": [{"text": "korte, concrete taakomschrijving", "project_id": "het bijbehorende project-id uit de lijst", "track": "productie|marketing|distributie|algemeen|taken", "selected": true}]}

Als er geen duidelijke taken of besluiten in het transcript staan, geef dan een lege lijst, maar wel altijd een samenvatting.

Transcript:
"""
${transcript}
"""`;

    await setProgress(noteId, 80);
    const claudeRes = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: 'claude-sonnet-4-6', max_tokens: 2000, messages: [{ role: 'user', content: prompt }] })
    });
    if (!claudeRes.ok) { const t = await claudeRes.text(); throw new Error('Claude-fout: ' + t.slice(0, 300)); }
    const claudeData = await claudeRes.json();
    const raw = claudeData.content?.[0]?.text || '{"tasks": []}';
    const cleaned = raw.replace(/```json|```/g, '').trim();
    let parsed;
    try { parsed = JSON.parse(cleaned); } catch (e) { parsed = { tasks: [] }; }

    // 3. Resultaat wegschrijven: alleen samenvatting, besluiten en actiepunten. Het transcript wordt NIET bewaard.
    if (!parsed.summary) throw new Error('Geen samenvatting gemaakt; audio blijft bewaard zodat opnieuw verwerken kan.');
    const decisions = Array.isArray(parsed.decisions) ? parsed.decisions.filter(Boolean) : [];
    const summaryText = parsed.summary + (decisions.length ? '\n\nBesluiten:\n' + decisions.map(d => '- ' + d).join('\n') : '');
    await sbAdmin('PATCH', 'meeting_notes?id=eq.' + noteId, {
      transcript: null, proposed_tasks: parsed.tasks || [], summary: summaryText, status: 'ready', progress: 100
    });

    // 4. Audio definitief verwijderen uit de opslag (pas NA het succesvol opslaan van de samenvatting).
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const results = await Promise.all(paths.map(path =>
      fetch(`${SUPABASE_URL}/storage/v1/object/meeting-audio/${path}`, { method: 'DELETE', headers: { apikey: key, Authorization: 'Bearer ' + key } })
        .then(r => r.ok).catch(() => false)
    ));
    if (results.every(Boolean)) {
      await sbAdmin('PATCH', 'meeting_notes?id=eq.' + noteId, { audio_paths: [], audio_path: null });
    } else {
      console.error('process-meeting: niet alle audiobestanden konden worden verwijderd voor opname', noteId);
    }
  } catch (err) {
    console.error('process-meeting error:', err);
    if (noteId) {
      try { await sbAdmin('PATCH', 'meeting_notes?id=eq.' + noteId, { status: 'recorded' }); } catch (e2) {}
    }
  }
};

export const config = { path: '/.netlify/functions/process-meeting', background: true };
