/* Noor: Team en bila. Per teamlid: bila's, to-do's voor haar / voor mij / voor de volgende bila. Elles heeft een eigen bila-weergave. Alleen werkgerichte notities. */
(function () {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const nav = document.querySelector('.top-nav');
  const btn = document.createElement('button'); btn.className = 'top-nav-btn'; btn.id = 'navTeam'; btn.textContent = 'Team en bila'; nav.appendChild(btn);
  const view = document.createElement('div'); view.id = 'teamView'; view.className = 'hidden'; $('homeView').parentNode.insertBefore(view, $('homeView'));
  const X = { id: 'team', show() { view.classList.remove('hidden'); btn.classList.add('active'); load(); }, hide() { view.classList.add('hidden'); btn.classList.remove('active'); } };
  window.__noor.register(X); btn.addEventListener('click', () => window.__noor.open(X));
  if (new URLSearchParams(location.search).get('view') === 'team') setTimeout(() => window.__noor.open(X, true), 0);
  const S = { arch: [], showArch: false, form: false, hours: [], projs: [], okr: null, people: [], bilas: [], tasks: [], sel: null, bilaSel: null, draft: null, busy: '', text: '', err: '', rec: null, jobId: null };
  const fd = (d) => (d ? new Date(d).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short', year: 'numeric' }) : '');
  const person = () => S.people.find((p) => p.id === S.sel);
  async function load() {
    view.innerHTML = '<div class="state-msg">Laden\u2026</div>';
    try {
      const [p, b, t] = await Promise.all([sbSelect('team_members', 'select=*&order=order_num.asc'), sbSelect('bilas', 'select=*&order=bila_date.desc'), sbSelect('team_tasks', 'select=*&order=created_at.asc')]);
      const td = new Date().toISOString().slice(0, 10); S.people = p.filter((x) => !(x.active_to && x.active_to <= td)); S.arch = p.filter((x) => x.active_to && x.active_to <= td); S.bilas = b; S.tasks = t;
      try { S.hours = await sbSelect('format_assignments', 'select=*&order=created_at.asc'); } catch (e) { S.hours = []; }
      try { S.projs = await sbSelect('projects', 'select=id,name,assignee&assignee=not.is.null&order=name.asc'); } catch (e) { S.projs = []; }
      try { const o = await sbSelect('okr_snapshots', 'select=krs,items,uploaded_at&order=uploaded_at.desc&limit=1'); S.okr = o[0] || null; } catch (e) { S.okr = null; }
      if (!S.sel || !S.people.find((x) => x.id === S.sel)) S.sel = (S.people[0] || {}).id;
      draw(); if (!S.jobTried) { S.jobTried = true; resumeJob(); }
    } catch (e) { view.innerHTML = '<div class="state-msg">Kon Team en bila niet laden (' + esc(e.message) + ').</div>'; }
  }
  const taskRow = (t) => '<div class="nd-row"><button class="nd-chk" data-a="done" data-id="' + t.id + '" aria-label="Afvinken"><span></span></button><div class="nd-t"><b>' + esc(t.text) + '</b>' + (t.due_date ? '<div class="nd-s">Deadline ' + fd(t.due_date) + '</div>' : '') + '</div></div>';
  function taskBlock(title, key, p) {
    const list = S.tasks.filter((t) => t.person_id === p.id && t.for_whom === key && !t.done_at);
    return '<section class="nd-card" style="flex:1 1 260px"><h3>' + title + '</h3>' + (list.map(taskRow).join('') || '<p class="nd-s" style="margin:4px 0">Niets open.</p>') + '<div style="display:flex;gap:6px;margin-top:8px"><input data-new="' + key + '" placeholder="Nieuwe taak\u2026" style="flex:1"><button data-a="add" data-k="' + key + '">Toevoegen</button></div></section>';
  }
  function list(arr) { return arr && arr.length ? '<ul style="margin:4px 0;padding-left:18px">' + arr.map((x) => '<li>' + esc(typeof x === 'string' ? x : x.text) + '</li>').join('') + '</ul>' : '<p class="nd-s">\u2014</p>'; }
  function okrFor(p) {
    if (!S.okr || !S.okr.items) return [];
    const n = p.name.toLowerCase(), out = [];
    S.okr.items.forEach((it) => {
      const own = [it.wie, it.wie2].some((w) => w && String(w).toLowerCase().includes(n));
      const lines = [it.wat, it.status, it.toelichting, it.actie].filter(Boolean).join('\n').split('\n').filter((l) => l.toLowerCase().includes(n));
      if (own || lines.length) out.push({ sect: it.sect, kr: it.kr, wat: String(it.wat).split('\n')[0], regels: lines.length ? lines : [], status: it.status });
    });
    return out;
  }
  function okrCard(p) {
    if (!S.okr) return '<section class="nd-card" style="margin-top:16px"><h3>Uit de OKR</h3><p class="nd-s">Nog geen OKR-bestand. Upload de Excel op de OKR-pagina, dan staan hier de punten voor ' + esc(p.name) + '.</p></section>';
    const list = okrFor(p);
    return '<section class="nd-card" style="margin-top:16px"><h3>Uit de OKR voor ' + esc(p.name) + ' <span class="nd-s" style="text-transform:none;letter-spacing:0">(stand van ' + fd(S.okr.uploaded_at) + ')</span></h3>' + (list.length ? list.map((i) => '<div class="nd-row"><div class="nd-t"><b>' + esc(i.wat) + '</b>' + i.regels.filter((l) => l !== i.wat).map((l) => '<div class="nd-s">' + esc(l) + '</div>').join('') + '<div class="nd-s">' + esc([i.sect, i.kr].filter(Boolean).join(' \u00b7 ')) + '</div></div><button class="nd-link" data-a="okrnext" data-t="' + esc(i.wat) + '">Naar volgende bila</button></div>').join('') : '<p class="nd-s">Geen punten in de OKR die op ' + esc(p.name) + ' staan.</p>') + '</section>';
  }
  function capBar(total, cap) {
    const pc = Math.round(total / cap * 100), over = total > cap;
    return '<div style="margin-top:10px"><div style="display:flex;justify-content:space-between" class="nd-s"><span>Werkweek</span><span><b style="color:' + (over ? '#f5a524' : 'var(--text)') + '">' + (Math.round(total * 10) / 10) + '</b> van ' + cap + ' uur \u00b7 ' + pc + '%' + (over ? ' (te veel)' : '') + '</span></div><div style="height:8px;border-radius:99px;background:rgba(255,255,255,.10);margin-top:4px;overflow:hidden"><div style="height:8px;border-radius:99px;background:' + (over ? '#f5a524' : 'linear-gradient(90deg,#22d3c5,#4c9aff)') + ';width:' + Math.min(100, pc) + '%"></div></div></div>';
  }
  function hoursCard(p) {
    const mine = S.hours.filter((h) => h.person_id === p.id); const total = mine.reduce((s, h) => s + Number(h.hours || 0), 0);
    const projs = S.projs.filter((x) => x.assignee === p.id);
    return '<div class="nd-grid" style="margin-top:16px"><section class="nd-card" style="flex:1 1 320px"><h3>Uren per week</h3>' + (mine.map((h) => '<div class="nd-row"><div class="nd-t"><b>' + esc(h.label) + '</b></div><span class="nd-pill">' + Number(h.hours) + ' u</span><button class="nd-link" data-a="hdel" data-id="' + h.id + '" aria-label="Verwijderen">\u00d7</button></div>').join('') || '<p class="nd-s" style="margin:4px 0">Nog niets toegewezen.</p>') + capBar(total, Number(p.capacity) || 36) + '<div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap"><input id="hLabel" placeholder="Waar mee bezig\u2026" style="flex:1 1 140px"><input id="hHours" type="number" step="0.5" min="0" placeholder="uren" style="width:80px"><button data-a="hadd">Toevoegen</button></div><p class="nd-s" style="margin:6px 0 0">Formats koppel je ook op de OKR-pagina aan een persoon.</p></section><section class="nd-card" style="flex:1 1 260px"><h3>Projecten van ' + esc(p.name) + '</h3>' + (projs.map((x) => '<div class="nd-row"><div class="nd-t"><button class="nd-link" data-a="proj" data-id="' + x.id + '">' + esc(x.name) + '</button></div></div>').join('') || '<p class="nd-s" style="margin:4px 0">Geen projecten toegewezen. Dat doe je op de projectpagina.</p>') + '</section></div>';
  }
  function manageHtml(p) {
    let m = '';
    if (S.form) m += '<div class="nd-card" style="margin-bottom:10px;flex:1 1 100%"><h3>Teamlid toevoegen</h3><div style="display:flex;gap:6px;flex-wrap:wrap"><input id="tmName" placeholder="Naam" style="flex:1 1 140px"><input id="tmRole" placeholder="Functie (optioneel)" style="flex:1 1 140px"><select id="tmLoc"><option>Nederland</option><option>Belgi\u00eb</option><option>Anders</option></select><input id="tmCap" type="number" min="0" step="1" value="36" style="width:80px" title="Uren per week"><button class="primary" data-a="tmsave">Toevoegen</button><button class="ghost" data-a="tmform">Annuleren</button></div></div>';
    if (p && !p.is_manager) m += '<div class="nd-s" style="margin-bottom:10px;display:flex;gap:10px;flex-wrap:wrap;align-items:center">Werkweek <input id="tmCapEdit" type="number" min="0" step="1" value="' + (Number(p.capacity) || 36) + '" style="width:70px"> uur <button class="nd-link" data-a="tmarch">Archiveren (bijv. als iemand stopt)</button></div>';
    if (S.arch.length) m += '<div class="nd-s" style="margin-bottom:10px"><button class="nd-link" data-a="tmarchtog">' + (S.showArch ? 'Verberg' : 'Toon') + ' gearchiveerd (' + S.arch.length + ')</button></div>' + (S.showArch ? S.arch.map((x) => '<div class="nd-s" style="margin-bottom:6px">' + esc(x.name) + ' <button class="nd-link" data-a="tmrestore" data-id="' + x.id + '">Terugzetten</button> <button class="nd-link" data-a="tmdel" data-id="' + x.id + '">Definitief verwijderen</button></div>').join('') : '');
    return m;
  }
  function draw() {
    const p = person(); if (!p) { view.innerHTML = '<div class="state-msg">Geen teamleden gevonden.</div>'; return; }
    const mgr = p.is_manager;
    let h = '<h2 style="margin:0 0 12px;font-size:20px">Team en bila</h2><div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px">' + S.people.map((x) => '<button data-a="sel" data-id="' + x.id + '" class="' + (x.id === S.sel ? 'primary' : '') + '">' + esc(x.is_manager ? x.name + ' (mijn bila)' : x.name + (x.location && x.location !== 'Nederland' ? ' \u00b7 ' + x.location : '')) + '</button>').join('') + '<button data-a="tmform" class="ghost">+ Teamlid</button></div>' + manageHtml(p);
    const mine = S.bilas.filter((b) => b.person_id === p.id);
    const cur = mine.find((b) => b.id === S.bilaSel) || mine[0];
    h += '<div class="nd-grid"><section class="nd-card" style="flex:2 1 420px"><h3>Nieuwe bila met ' + esc(p.name) + '</h3><p class="nd-s">Druk op REC en voer het gesprek. Noor luistert mee, maakt er samenvatting, besluiten en acties van en verwijdert de opname daarna definitief. Het transcript wordt niet bewaard.</p>' + recBlock(p) + '<p class="nd-s" style="margin-top:12px">Liever zelf tekst plakken? Dat kan ook (alleen werkgerichte zaken):</p><textarea id="tmText" rows="6" style="width:100%;box-sizing:border-box" placeholder="Aantekeningen of transcript\u2026">' + esc(S.text) + '</textarea><div style="margin-top:8px"><button class="primary" data-a="proc"' + (S.busy ? ' disabled' : '') + '>' + (S.busy || 'Verwerk met Noor') + '</button></div>' + (S.err ? '<p class="nd-s" style="color:#f1a5a2">' + esc(S.err) + '</p>' : '');
    if (S.draft) {
      const d = S.draft;
      h += '<div style="border-top:1px solid var(--border);margin-top:12px;padding-top:10px"><b>Voorstel</b><p>' + esc(d.summary) + '</p><div class="nd-s">Besluiten</div>' + list(d.decisions) + '<div class="nd-s">Notities</div>' + list(d.notes) + (mgr ? '' : '<div class="nd-s">Voor ' + esc(p.name) + '</div>' + list(d.tasks_her)) + '<div class="nd-s">Voor jou</div>' + list(d.tasks_me) + '<div class="nd-s">Voor de volgende bila</div>' + list(d.next_bila) + (mgr && d.proposals.length ? '<div class="nd-s">Kan naar het team (jij beslist)</div>' + list(d.proposals.map((x) => (x.person && x.person !== 'onbekend' ? x.person + ': ' : '') + x.text)) : '') + '<div style="margin-top:8px;display:flex;gap:8px"><button class="primary" data-a="save">Opslaan</button><button data-a="drop">Weggooien</button></div></div>';
    }
    h += '</section><section class="nd-card" style="flex:1 1 260px"><h3>Eerdere bila\u2019s</h3>' + (mine.map((b) => '<div class="nd-row"><div class="nd-t"><button class="nd-link" data-a="open" data-id="' + b.id + '">' + fd(b.bila_date) + '</button><div class="nd-s">' + esc((b.summary || '').slice(0, 90)) + '</div></div></div>').join('') || '<p class="nd-s">Nog geen bila\u2019s vastgelegd.</p>') + '</section></div>';
    if (cur) {
      h += '<section class="nd-card" style="margin-top:16px"><h3>Bila ' + fd(cur.bila_date) + '</h3><p>' + esc(cur.summary) + '</p><div class="nd-s">Besluiten</div>' + list(cur.decisions) + '<div class="nd-s">Notities</div>' + list(cur.notes);
      if (mgr && cur.proposals && cur.proposals.length) h += '<div class="nd-s" style="margin-top:6px">Voorstellen voor het team</div>' + cur.proposals.map((x, i) => '<div class="nd-row"><div class="nd-t"><b>' + esc(x.text) + '</b></div>' + S.people.filter((q) => !q.is_manager).map((q) => '<button class="nd-link" data-a="fwd" data-b="' + cur.id + '" data-i="' + i + '" data-p="' + q.id + '">Zet door aan ' + esc(q.name) + '</button>').join('') + '</div>').join('');
      h += '</section>';
    }
    if (!mgr) h += hoursCard(p) + okrCard(p);
    h += '<div class="nd-grid" style="margin-top:16px">' + (mgr ? taskBlock('Voor jou (uit bila\u2019s met Elles)', 'me', p) + taskBlock('Voor de volgende bila', 'next_bila', p) : taskBlock('Voor ' + esc(p.name), 'her', p) + taskBlock('Voor jou', 'me', p) + taskBlock('Voor de volgende bila', 'next_bila', p)) + '</div>';
    view.innerHTML = h;
  }

  // ---- Opname in de bila ----
  const fmtT = (n) => String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');
  function recBlock(p) {
    const r = S.rec;
    if (r && r.pid !== p.id) return '<p class="nd-s">Er loopt een opname voor een ander teamlid.</p>';
    if (r && r.stage === 'rec') return '<div style="display:flex;align-items:center;gap:12px"><button class="primary" data-a="recstop" style="background:#e5484d">\u25A0 Stop en verwerk</button><span id="tmRecT" class="nd-s">\u25CF ' + fmtT(r.secs) + '</span></div>';
    if (r && r.stage === 'upload') return '<p class="nd-s">Opname wordt veilig opgeslagen\u2026</p>';
    if (r && r.stage === 'work') return '<div class="nd-s">Noor verwerkt de opname\u2026 ' + (r.progress || 0) + '%</div><div class="nd-bar"><i style="width:' + (r.progress || 0) + '%"></i></div><p class="nd-s">Je kunt dit venster open laten of later terugkomen: het voorstel blijft klaarstaan.</p>';
    return '<button class="primary" data-a="recstart"' + (S.busy ? ' disabled' : '') + '>\u25CF REC</button>';
  }
  async function recStart() {
    if (!requireOwner()) return; const p = person(); if (!p || S.rec) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      S.rec = { pid: p.id, stage: 'rec', secs: 0, stream, paths: [], final: false, mr: null };
      S.err = ''; S.draft = null;
      recSegment();
      S.rec.timer = setInterval(() => { S.rec.secs++; const el = $('tmRecT'); if (el) el.textContent = '\u25CF ' + fmtT(S.rec.secs); }, 1000);
      draw();
    } catch (e) { S.err = 'Kon de microfoon niet gebruiken: ' + e.message; draw(); }
  }
  function recSegment() {
    const r = S.rec; const chunks = [];
    const mime = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : (MediaRecorder.isTypeSupported('audio/mp4') ? 'audio/mp4' : '');
    const mr = new MediaRecorder(r.stream, mime ? { mimeType: mime } : undefined); r.mr = mr;
    mr.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
    mr.onstop = async () => {
      try { r.paths.push(await uploadAudioChunk('bila', new Blob(chunks, { type: mr.mimeType || 'audio/webm' }))); }
      catch (e) { S.err = 'Een deel van de opname kon niet worden opgeslagen: ' + e.message; }
      if (r.final) return recFinish();
      recSegment();
    };
    mr.start();
    clearTimeout(r.rot); r.rot = setTimeout(() => { if (mr.state === 'recording' && !r.final) mr.stop(); }, 18 * 60 * 1000);
  }
  function recStop() {
    const r = S.rec; if (!r || r.stage !== 'rec') return;
    r.final = true; r.stage = 'upload'; clearInterval(r.timer); clearTimeout(r.rot); draw();
    if (r.mr && r.mr.state === 'recording') r.mr.stop();
  }
  async function recFinish() {
    const r = S.rec; r.stream.getTracks().forEach((t) => t.stop());
    try {
      if (!r.paths.length) throw new Error('Geen audio opgenomen.');
      const id = uid('bj'); S.jobId = id;
      await sbInsert('bila_jobs', [{ id, person_id: r.pid, status: 'processing', progress: 0, audio_paths: r.paths }]);
      const tok = await getAuthToken();
      fetch('/.netlify/functions/noor-bila', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify({ job: id, person: (S.people.find((x) => x.id === r.pid) || {}).name || '' }) }).catch(() => {});
      r.stage = 'work'; r.progress = 0; draw(); poll(id);
    } catch (e) { S.err = 'Opname verwerken lukte niet: ' + e.message + ' (de audio blijft bewaard tot het opnieuw lukt)'; S.rec = null; draw(); }
  }
  async function poll(id) {
    try {
      const j = (await sbSelect('bila_jobs', 'id=eq.' + id + '&select=status,progress,result,error'))[0];
      if (!j) { S.rec = null; draw(); return; }
      if (j.status === 'ready') { S.draft = j.result; S.rec = null; S.jobId = id; draw(); return; }
      if (j.status === 'error') { S.err = 'Noor kon de opname niet verwerken: ' + (j.error || 'onbekende fout'); S.rec = null; draw(); return; }
      if (S.rec) { S.rec.progress = j.progress || 0; const bar = view.querySelector('.nd-bar i'); if (bar) bar.style.width = S.rec.progress + '%'; }
    } catch (e) { /* volgende ronde opnieuw */ }
    setTimeout(() => poll(id), 4000);
  }
  async function dropJob() { if (S.jobId) { try { await sbDelete('bila_jobs', 'id=eq.' + S.jobId); } catch (e) {} S.jobId = null; } }
  async function resumeJob() {
    try {
      const js = await sbSelect('bila_jobs', 'select=id,person_id,status,progress,result&order=created_at.desc&limit=1'); const j = js[0]; if (!j || S.rec) return;
      S.sel = j.person_id; S.jobId = j.id;
      if (j.status === 'ready') { S.draft = j.result; draw(); }
      else if (j.status === 'processing') { S.rec = { pid: j.person_id, stage: 'work', progress: j.progress || 0 }; draw(); poll(j.id); }
    } catch (e) { /* tabel nog niet aanwezig of leeg */ }
  }
  async function process() {
    S.text = $('tmText').value; S.err = '';
    if (S.text.trim().length < 20) { S.err = 'Plak eerst wat meer tekst.'; return draw(); }
    S.busy = 'Noor leest mee\u2026'; draw();
    try {
      const tok = await getAuthToken();
      const r = await fetch('/.netlify/functions/noor-inbox', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify({ mode: 'bila', person: person().name, text: S.text }) });
      const j = await r.json(); if (!r.ok || j.error) throw new Error(j.error || 'Fout ' + r.status);
      S.draft = j;
    } catch (e) { S.err = 'Dat lukte niet: ' + e.message; }
    S.busy = ''; draw();
  }
  async function save() {
    if (!requireOwner()) return; const p = person(), d = S.draft, id = uid('bila');
    try {
      await sbInsert('bilas', [{ id, person_id: p.id, bila_date: new Date().toISOString().slice(0, 10), summary: d.summary, decisions: d.decisions, notes: d.notes, proposals: p.is_manager ? d.proposals : [] }]);
      const rows = []; const add = (arr, who) => (arr || []).forEach((t) => rows.push({ id: uid('tt'), person_id: p.id, text: t, for_whom: who, bila_id: id }));
      if (!p.is_manager) add(d.tasks_her, 'her'); add(d.tasks_me, 'me'); add(d.next_bila, 'next_bila');
      if (rows.length) await sbInsert('team_tasks', rows);
      S.draft = null; S.text = ''; S.bilaSel = id; await dropJob(); await load();
    } catch (e) { S.err = 'Opslaan lukte niet: ' + e.message; draw(); }
  }
  view.addEventListener('change', async (e) => {
    if (e.target.id !== 'tmCapEdit') return; if (!requireOwner()) return; const p = person(); const v = parseFloat(e.target.value); if (!p || !(v >= 0)) return;
    try { await sbUpdate('team_members', 'id=eq.' + p.id, { capacity: v }); p.capacity = v; draw(); } catch (er) { alert('Opslaan lukte niet'); }
  });
  view.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
    if (a === 'sel') { if (S.rec) { alert('Er loopt een opname. Rond die eerst af.'); return; } S.sel = b.dataset.id; S.bilaSel = null; S.draft = null; S.err = ''; draw(); }
    else if (a === 'open') { S.bilaSel = b.dataset.id; draw(); }
    else if (a === 'okrnext') { if (!requireOwner()) return; const row = { id: uid('tt'), person_id: S.sel, text: 'OKR: ' + b.dataset.t, for_whom: 'next_bila' }; try { await sbInsert('team_tasks', [row]); S.tasks.push(row); draw(); } catch (er) { alert('Toevoegen lukte niet'); } }
    else if (a === 'hdel') { if (!requireOwner()) return; try { await sbDelete('format_assignments', 'id=eq.' + b.dataset.id); S.hours = S.hours.filter((h) => h.id !== b.dataset.id); draw(); } catch (er) { alert('Verwijderen lukte niet'); } }
    else if (a === 'hadd') { if (!requireOwner()) return; const label = $('hLabel').value.trim(), hrs = parseFloat($('hHours').value); if (!label || !(hrs >= 0)) return; const row = { id: uid('fa'), person_id: S.sel, label, hours: hrs }; try { await sbInsert('format_assignments', [row]); S.hours.push(row); draw(); } catch (er) { alert('Toevoegen lukte niet'); } }
    else if (a === 'proj') { if (typeof openProject === 'function') { window.__noor.hideAll(); openProject(b.dataset.id); } }
    else if (a === 'tmform') { S.form = !S.form; draw(); }
    else if (a === 'tmarchtog') { S.showArch = !S.showArch; draw(); }
    else if (a === 'tmsave') { if (!requireOwner()) return; const name = $('tmName').value.trim(); if (!name) return; const loc = $('tmLoc').value; const row = { id: uid('tm'), name, role: $('tmRole').value.trim() || null, is_manager: false, order_num: S.people.concat(S.arch).reduce((m, x) => Math.max(m, x.order_num || 0), 0) + 1, capacity: parseFloat($('tmCap').value) || 36, location: loc }; try { await sbInsert('team_members', [row]); S.form = false; S.sel = row.id; await load(); } catch (er) { alert('Toevoegen lukte niet: ' + er.message); } }
    else if (a === 'tmarch') { if (!requireOwner()) return; const p = person(); if (!p || !confirm(p.name + ' archiveren? De bila\u2019s en taken blijven bewaard en je kunt haar later terugzetten.')) return; try { await sbUpdate('team_members', 'id=eq.' + p.id, { active_to: new Date().toISOString().slice(0, 10) }); S.sel = null; await load(); } catch (er) { alert('Archiveren lukte niet'); } }
    else if (a === 'tmrestore') { if (!requireOwner()) return; try { await sbUpdate('team_members', 'id=eq.' + b.dataset.id, { active_to: null }); await load(); } catch (er) { alert('Terugzetten lukte niet'); } }
    else if (a === 'tmdel') { if (!requireOwner()) return; const x = S.arch.find((q) => q.id === b.dataset.id); if (!x || !confirm(x.name + ' definitief verwijderen? Alle bila\u2019s, taken en uren van deze persoon verdwijnen ook. Dit kan niet ongedaan worden gemaakt.')) return; try { await sbDelete('format_assignments', 'person_id=eq.' + x.id); await sbUpdate('projects', 'assignee=eq.' + x.id, { assignee: null }).catch(() => {}); await sbDelete('team_members', 'id=eq.' + x.id); await load(); } catch (er) { alert('Verwijderen lukte niet: ' + er.message); } }
    else if (a === 'proc') process();
    else if (a === 'drop') { S.draft = null; dropJob(); draw(); }
    else if (a === 'recstart') recStart();
    else if (a === 'recstop') recStop();
    else if (a === 'save') save();
    else if (a === 'done') { if (!requireOwner()) return; const t = S.tasks.find((x) => x.id === b.dataset.id); t.done_at = new Date().toISOString(); draw(); try { await sbUpdate('team_tasks', 'id=eq.' + t.id, { done_at: t.done_at }); } catch (er) { t.done_at = null; draw(); } }
    else if (a === 'add') { if (!requireOwner()) return; const inp = view.querySelector('[data-new="' + b.dataset.k + '"]'); const text = inp.value.trim(); if (!text) return; const row = { id: uid('tt'), person_id: S.sel, text, for_whom: b.dataset.k }; try { await sbInsert('team_tasks', [row]); S.tasks.push(row); draw(); } catch (er) { alert('Toevoegen lukte niet'); } }
    else if (a === 'fwd') { if (!requireOwner()) return; const bl = S.bilas.find((x) => x.id === b.dataset.b); const pr = bl.proposals[+b.dataset.i]; const row = { id: uid('tt'), person_id: b.dataset.p, text: pr.text, for_whom: 'her', bila_id: bl.id }; try { await sbInsert('team_tasks', [row]); S.tasks.push(row); b.textContent = 'Doorgezet'; b.disabled = true; } catch (er) { alert('Doorzetten lukte niet'); } }
  });
})();
