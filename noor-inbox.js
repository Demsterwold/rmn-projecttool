/* Noor fase 2: Inbox als pop-up op elke pagina. Alleen mailtekst die Dorus zelf plakt. */
(function () {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const actions = document.querySelector('.header-actions');
  const btn = document.createElement('button'); btn.className = 'primary'; btn.id = 'noorInboxBtn'; btn.textContent = '+ Inbox';
  actions.insertBefore(btn, actions.firstChild);
  const css = document.createElement('style');
  css.textContent = `#noorInbox{position:fixed;inset:0;background:rgba(5,8,20,.72);display:flex;align-items:flex-start;justify-content:center;padding:6vh 12px;z-index:1000;overflow:auto}
  #noorInbox.hidden{display:none}
  .ni-box{background:var(--panel);border:1px solid var(--border);border-radius:16px;max-width:640px;width:100%;padding:20px;box-sizing:border-box}
  .ni-box h3{margin:0 0 4px;font-size:17px}.ni-box textarea{width:100%;min-height:180px;box-sizing:border-box;background:var(--bg);color:var(--text);border:1px solid var(--border);border-radius:10px;padding:12px;font:inherit;font-size:14px;resize:vertical}
  .ni-row{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px;align-items:center}.ni-sub{font-size:12.5px;color:var(--text-dim)}
  .ni-sec{margin-top:12px}.ni-sec b{display:block;font-size:12px;text-transform:uppercase;letter-spacing:.04em;color:var(--text-dim);margin-bottom:4px}
  .ni-sec li{margin:2px 0;font-size:14px}.ni-ask{margin-top:12px;padding:12px;border-radius:12px;background:rgba(34,211,197,.10)}
  .ni-box select{background:var(--bg);color:var(--text);border:1px solid var(--border);border-radius:8px;padding:8px;min-height:40px;font:inherit}`;
  document.head.appendChild(css);
  const modal = document.createElement('div'); modal.id = 'noorInbox'; modal.className = 'hidden'; modal.innerHTML = '<div class="ni-box" role="dialog" aria-label="Inbox"></div>';
  document.body.appendChild(modal);
  const box = modal.firstChild;
  let R = null, projects = [], pid = null, newName = null, dest = 'project', bilaP = null, krSel = null, extraBila = false, extraOkr = false, people = [];

  const close = () => modal.classList.add('hidden');
  modal.addEventListener('click', (e) => { if (e.target === modal) close(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  btn.addEventListener('click', () => { R = null; pid = null; newName = null; dest = 'project'; viewInput(''); modal.classList.remove('hidden'); });

  function viewInput(text, err) {
    box.innerHTML = '<h3>Inbox</h3><div class="ni-sub">Plak hier alleen de tekst van een mail of notitie. Noor bewaart de ruwe tekst niet, alleen samenvatting, besluiten en actiepunten.</div>' +
      '<textarea id="niText" placeholder="Plak de mailtekst hier\u2026" style="margin-top:10px">' + esc(text) + '</textarea>' + (err ? '<div style="color:var(--red-fg);margin-top:8px;font-size:13px">' + esc(err) + '</div>' : '') +
      '<div class="ni-row"><button class="primary" id="niGo">Verwerk door Noor</button><button class="ghost" id="niX">Annuleren</button></div>';
    $('niX').onclick = close; $('niGo').onclick = run;
  }
  async function run() {
    const text = $('niText').value; if (text.trim().length < 20) { viewInput(text, 'Plak eerst een tekst.'); return; }
    box.innerHTML = '<h3>Inbox</h3><div class="state-msg">Noor leest\u2026</div>';
    try {
      projects = await sbSelect('projects', 'select=id,name,type&order=name.asc'); try { people = (await sbSelect('team_members', 'select=id,name,is_manager,active_to&order=order_num.asc')).filter((x) => !(x.active_to && x.active_to <= new Date().toISOString().slice(0, 10))); } catch (e) { people = []; }
      const tok = await getAuthToken();
      const res = await fetch('/.netlify/functions/noor-inbox', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify({ text, projects: projects.map((p) => ({ id: p.id, name: p.name })) }) });
      const d = await res.json(); if (!res.ok) throw new Error(d.error || 'Mislukt');
      R = d; dest = d.destination === 'bila' && people.length ? 'bila' : d.destination === 'okr' ? 'okr' : 'project'; bilaP = (people.find((p) => p.name === (d.bila_person || d.also_bila)) || {}).id || null; krSel = d.okr_kr || d.also_okr || null; extraBila = !!d.also_bila && dest !== 'bila'; extraOkr = !!d.also_okr && dest !== 'okr'; pid = (d.project_id && d.project_confidence === 'hoog' && projects.some((p) => p.id === d.project_id)) ? d.project_id : null; newName = null;
      viewResult();
    } catch (e) { viewInput(text, 'Dat lukte niet: ' + e.message); }
  }
  const li = (a) => a.length ? '<ul style="margin:0;padding-left:18px">' + a.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '<div class="ni-sub">Geen</div>';
  function viewResult(msg) {
    const acts = (R.actions || []).map((a) => (a.who && a.who !== 'onbekend' ? a.who + ': ' : '') + a.text + (a.deadline ? ' (voor ' + a.deadline + ')' : ''));
    const pname = pid ? (projects.find((p) => p.id === pid) || {}).name : null;
    const destSel = '<div class="ni-ask" style="background:rgba(34,211,197,.10)"><b>Waar hoort dit volgens Noor?</b><div class="ni-row"><select id="niDest"><option value="project"' + (dest === 'project' ? ' selected' : '') + '>Project (lopend of nieuw)</option><option value="bila"' + (dest === 'bila' ? ' selected' : '') + '>Bila</option><option value="okr"' + (dest === 'okr' ? ' selected' : '') + '>OKR</option></select>' +
      ((dest === 'bila' || extraBila) ? '<select id="niBilaP"><option value="">Met wie?</option>' + people.map((p) => '<option value="' + p.id + '"' + (p.id === bilaP ? ' selected' : '') + '>' + esc(p.name) + '</option>').join('') + '</select>' : '') +
      (dest === 'okr' ? '<select id="niKr"><option value="">Welke KR?</option>' + ['KR1', 'KR2', 'KR3'].map((k) => '<option' + (k === krSel ? ' selected' : '') + '>' + k + '</option>').join('') + '</select>' : '') + '</div>' +
      (dest !== 'bila' && people.length ? '<label class="ni-sub" style="display:block;margin-top:6px"><input type="checkbox" id="niXb"' + (extraBila ? ' checked' : '') + '> Ook meenemen in een bila' + (R.also_bila ? ' met ' + esc(R.also_bila) : '') + '</label>' : '') +
      (dest !== 'okr' ? '<label class="ni-sub" style="display:block"><input type="checkbox" id="niXo"' + (extraOkr ? ' checked' : '') + '> Ook als OKR-notitie</label>' : '') + '</div>';
    let ask = '';
    if (dest !== 'project') ask = '';
    else if (!pid && !newName) {
      const cand = (R.candidates || []).map((id) => projects.find((p) => p.id === id)).filter(Boolean);
      ask = '<div class="ni-ask"><b>Is dit een nieuw project of hoort het bij een bestaand project?</b><div class="ni-row">' +
        '<button class="primary" id="niNew">Ja, nieuw project aanmaken</button>' +
        '<select id="niSel"><option value="">Hoort bij bestaand project\u2026</option>' + cand.concat(projects.filter((p) => cand.indexOf(p) < 0)).map((p) => '<option value="' + p.id + '">' + esc(p.name) + '</option>').join('') + '</select></div></div>';
    } else if (newName) {
      ask = '<div class="ni-ask"><b>Nieuw project</b><div class="ni-row"><input id="niName" value="' + esc(newName) + '" style="flex:1;min-width:200px;background:var(--bg);color:var(--text);border:1px solid var(--border);border-radius:8px;padding:8px"><button class="ghost" id="niBack">Toch niet nieuw</button></div><div class="ni-sub" style="margin-top:6px">Er wordt pas een pagina aangemaakt als je op Opslaan klikt.</div></div>';
    } else ask = '<div class="ni-sec"><b>Project</b>' + esc(pname) + ' <button class="nd-link" id="niChg">wijzigen</button></div>';
    const ok = dest === 'bila' ? !!bilaP : dest === 'okr' ? true : (pid || newName);
    box.innerHTML = '<h3>' + esc(R.title) + '</h3>' + (msg ? '<div style="color:var(--green-fg);margin:6px 0">' + esc(msg) + '</div>' : '') +
      '<div class="ni-sec"><b>Samenvatting</b>' + esc(R.summary) + '</div><div class="ni-sec"><b>Besluiten</b>' + li(R.decisions || []) + '</div><div class="ni-sec"><b>Actiepunten</b>' + li(acts) + '</div>' + destSel +
      ((R.reminders || []).length ? '<div class="ni-sec"><b>Herinneringen voor jou</b>' + li(R.reminders) + '</div>' : '') + ask +
      '<div class="ni-row"><button class="primary" id="niSave"' + (ok ? '' : ' disabled') + '>Opslaan</button><button class="ghost" id="niBk">Terug naar tekst</button><button class="ghost" id="niX">Verwerp</button></div>';
    $('niX').onclick = close; $('niBk').onclick = () => viewInput('');
    $('niDest').onchange = (e) => { dest = e.target.value; viewResult(); };
    if ($('niBilaP')) $('niBilaP').onchange = (e) => { bilaP = e.target.value || null; viewResult(); };
    if ($('niKr')) $('niKr').onchange = (e) => { krSel = e.target.value || null; };
    if ($('niXb')) $('niXb').onchange = (e) => { extraBila = e.target.checked; viewResult(); };
    if ($('niXo')) $('niXo').onchange = (e) => { extraOkr = e.target.checked; };
    if ($('niNew')) $('niNew').onclick = () => { newName = R.new_project_name || R.title; viewResult(); };
    if ($('niSel')) $('niSel').onchange = (e) => { if (e.target.value) { pid = e.target.value; viewResult(); } };
    if ($('niBack')) $('niBack').onclick = () => { newName = null; viewResult(); };
    if ($('niChg')) $('niChg').onclick = () => { pid = null; viewResult(); };
    if ($('niName')) $('niName').oninput = (e) => { newName = e.target.value; };
    $('niSave').onclick = save;
  }
  async function save() {
    if (typeof requireOwner === 'function' && !requireOwner()) return;
    const b = $('niSave'); b.disabled = true; b.textContent = 'Opslaan\u2026';
    try {
      const today = new Date().toISOString().slice(0, 10);
      const toBila = async (personId) => {
        const bid = uid('bila');
        await sbInsert('bilas', [{ id: bid, person_id: personId, bila_date: today, summary: R.summary, decisions: R.decisions || [], notes: [], proposals: [] }]);
        const rows = (R.actions || []).map((a) => ({ id: uid('tt'), person_id: personId, text: a.text, for_whom: (a.who === 'Dorus' || !a.who || a.who === 'onbekend') ? 'me' : 'her', bila_id: bid, due_date: a.deadline && /^\d{4}-\d{2}-\d{2}$/.test(a.deadline) ? a.deadline : null }));
        if (rows.length) await sbInsert('team_tasks', rows);
      };
      const toOkr = () => sbInsert('okr_notes', [{ id: uid('okrn'), kr: krSel, title: R.title, summary: R.summary, decisions: R.decisions || [] }]);
      const xb = $('niXb') && $('niXb').checked, xo = $('niXo') && $('niXo').checked;
      if (dest === 'bila' || dest === 'okr') {
        if (dest === 'bila') await toBila(bilaP); else await toOkr();
        if (dest === 'bila' && xo) await toOkr(); if (dest === 'okr' && xb && bilaP) await toBila(bilaP);
        for (const rm of (R.reminders || [])) await sbInsert('personal_todos', [{ id: uid('pt'), text: rm, category: 'overig', order_num: Date.now() % 1000000, subtasks: [] }]);
        R = null; viewInput(''); box.insertAdjacentHTML('afterbegin', '<div style="color:var(--green-fg);margin-bottom:8px">Opgeslagen. Plak gerust de volgende.</div>');
        return;
      }
      if (xo) await toOkr(); if (xb && bilaP) await toBila(bilaP);
      let projectId = pid, ptype = (projects.find((p) => p.id === pid) || {}).type;
      if (!projectId && newName && newName.trim()) {
        projectId = uid('proj'); ptype = 'overig';
        await sbInsert('projects', [{ id: projectId, name: newName.trim(), status: 'in_productie', type: 'overig', frequency: '', color: '#7f8fd9', start_date: new Date().toISOString() }]);
      }
      await sbInsert('project_updates', [{ id: uid('upd'), project_id: projectId, kind: 'mail', title: R.title, summary: R.summary, decisions: R.decisions || [], actions: R.actions || [], update_line: R.update_line || R.title }]);
      const track = ptype === 'overig' ? 'taken' : 'algemeen';
      let order = 0; try { const r = await sbSelect('project_steps', 'project_id=eq.' + projectId + '&track=eq.' + track + '&select=order_num&order=order_num.desc&limit=1'); order = r.length ? r[0].order_num : 0; } catch (e) {}
      for (const a of (R.actions || [])) {
        order++;
        await sbInsert('project_steps', [{ id: projectId + '_' + track + '_' + order + '_' + Math.floor(Math.random() * 1000), project_id: projectId, track, order_num: order, step_name: (a.who && a.who !== 'onbekend' ? a.who + ': ' : '') + a.text, status: 'pending', subtasks: [], due_date: a.deadline && /^\d{4}-\d{2}-\d{2}$/.test(a.deadline) ? new Date(a.deadline).toISOString() : null, from_meeting: true }]);
      }
      for (const rm of (R.reminders || [])) await sbInsert('personal_todos', [{ id: uid('pt'), text: rm, category: 'overig', order_num: Date.now() % 1000000, subtasks: [] }]);
      R = null; viewInput('');
      box.insertAdjacentHTML('afterbegin', '<div style="color:var(--green-fg);margin-bottom:8px">Opgeslagen. Plak gerust de volgende.</div>');
      if (!$('dashView').classList.contains('hidden') && window.showDashboard) window.showDashboard(true);
    } catch (e) {
      const m = String(e.message || e); alert(/project_updates|relation/i.test(m) ? 'Eenmalig nodig in Supabase: voer noor-fase-2.sql uit.' : 'Opslaan lukte niet: ' + m); b.disabled = false; b.textContent = 'Opslaan';
    }
  }
})();
