/* Noor fase 21: zoeken in alles wat Noor bewaart (samenvattingen, besluiten, actiepunten, notities, taken). De mailtekst zelf wordt niet bewaard en dus niet doorzocht. */
(function () {
  const $ = (id) => document.getElementById(id);
  const header = document.querySelector('header'); if (!header || typeof sbSelect !== 'function') return;
  const wrap = document.createElement('div'); wrap.className = 'nz-search';
  wrap.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input id="nzSearch" type="search" autocomplete="off" placeholder="Zoek in projecten, mails, notities en taken  ( / )" aria-label="Zoeken"><div class="nz-res" id="nzRes"></div>';
  const acts = header.querySelector('.header-actions'); header.insertBefore(wrap, acts);
  const inp = $('nzSearch'), res = $('nzRes');
  const SKIP = /(^id$|_id$|path|status|color|order|created|updated|kind$|type$|audio|transcript|prio|category|subtasks|frequency|start_date|is_|active)/i;
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const flat = (v) => v == null ? '' : Array.isArray(v) ? v.map(flat).join(' \u00b7 ') : typeof v === 'object' ? Object.entries(v).map(([k, x]) => SKIP.test(k) ? '' : flat(x)).join(' ') : String(v);
  const text = (r) => Object.entries(r).map(([k, v]) => SKIP.test(k) ? '' : flat(v)).filter(Boolean).join(' \u00b7 ');
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let DB = null, at = 0, busy = null;
  async function get(t, q) { try { return await sbSelect(t, q); } catch (e) { return []; } }
  async function load() {
    if (DB && Date.now() - at < 60000) return DB;
    if (busy) return busy;
    busy = (async () => {
      const [pr, up, mn, st, bi, ok, td] = await Promise.all([
        get('projects', 'select=id,name'), get('project_updates', 'select=*&order=created_at.desc&limit=1000'), get('meeting_notes', 'select=*&order=created_at.desc&limit=1000'),
        get('project_steps', 'select=id,project_id,step_name,due_date,status&limit=3000'), get('bilas', 'select=*&order=bila_date.desc&limit=500'),
        get('okr_notes', 'select=*&order=created_at.desc&limit=300'), get('personal_todos', 'select=*&limit=500')]);
      const P = {}; pr.forEach((p) => { P[p.id] = p.name; });
      const items = [];
      pr.forEach((p) => items.push({ kind: 'Project', title: p.name, proj: p.id, pname: '', body: '', date: '' }));
      up.forEach((r) => items.push({ kind: r.kind === 'mail' ? 'Mail' : 'Update', title: r.title || r.update_line || 'Update', proj: r.project_id, pname: P[r.project_id] || '', body: text(r), date: r.created_at }));
      mn.forEach((r) => items.push({ kind: 'Meeting', title: r.title || 'Meeting', proj: r.project_id, pname: P[r.project_id] || '', body: text(r), date: r.created_at }));
      st.forEach((r) => items.push({ kind: 'Taak' + (r.status === 'done' ? ' (klaar)' : ''), title: r.step_name || '', proj: r.project_id, pname: P[r.project_id] || '', body: '', date: r.due_date || '' }));
      if (typeof isOwner === 'undefined' || isOwner) {
        bi.forEach((r) => items.push({ kind: 'Bila', title: 'Bila ' + (r.bila_date || ''), go: 'navTeam', pname: '', body: text(r), date: r.bila_date }));
        td.forEach((r) => items.push({ kind: 'To-do', title: r.text || '', go: 'navDash', pname: '', body: flat(r.subtasks), date: '' }));
      }
      ok.forEach((r) => items.push({ kind: 'OKR', title: r.title || 'OKR-notitie', go: 'navOkr', pname: r.kr || '', body: text(r), date: r.created_at }));
      items.forEach((i) => { i.t = norm(i.title); i.b = norm(i.title + ' ' + i.pname + ' ' + i.body); });
      DB = items; at = Date.now(); busy = null; return DB;
    })();
    return busy;
  }
  function snippet(it, words) {
    let src = it.body || it.title; if (it.body && it.body.indexOf(it.title) === 0) src = it.body.slice(it.title.length).replace(/^[\s\u00b7]+/, '') || it.body; const n = norm(src); let p = -1;
    for (const w of words) { p = n.indexOf(w); if (p >= 0) break; }
    if (p < 0) return esc(src.slice(0, 120));
    const a = Math.max(0, p - 40), s = src.slice(a, a + 150);
    return (a > 0 ? '\u2026' : '') + hl(s, words) + '\u2026';
  }
  function hl(s, words) {
    const n = norm(s); const m = new Array(s.length).fill(false);
    words.forEach((w) => { let i = n.indexOf(w); while (i >= 0) { for (let k = i; k < i + w.length; k++) m[k] = true; i = n.indexOf(w, i + w.length); } });
    let o = '', on = false; for (let i = 0; i < s.length; i++) { if (m[i] !== on) { o += on ? '</mark>' : '<mark>'; on = m[i]; } o += esc(s[i]); } return o + (on ? '</mark>' : '');
  }
  let list = [];
  async function run() {
    const words = norm(inp.value).split(/\s+/).filter((w) => w.length > 1);
    if (!words.length) { res.classList.remove('on'); return; }
    res.innerHTML = '<div class="nz-empty">Zoeken\u2026</div>'; res.classList.add('on');
    const db = await load();
    if (norm(inp.value).split(/\s+/).filter((w) => w.length > 1).join(' ') !== words.join(' ')) return;
    list = db.filter((i) => words.every((w) => i.b.indexOf(w) >= 0)).map((i) => ({ i, s: words.reduce((a, w) => a + (i.t.indexOf(w) >= 0 ? 2 : 0), 0) })).sort((a, b) => b.s - a.s || String(b.i.date).localeCompare(String(a.i.date))).slice(0, 30).map((x) => x.i);
    res.innerHTML = list.length ? list.map((i, n) => '<button class="nz-hit" data-n="' + n + '"><span class="nz-k">' + esc(i.kind) + '</span><span class="nz-m"><b>' + hl(i.title, words) + '</b><i>' + snippet(i, words) + '</i><em>' + esc([i.pname, i.date ? new Date(i.date).toLocaleDateString('nl-NL') : ''].filter(Boolean).join(' \u00b7 ')) + '</em></span></button>').join('') : '<div class="nz-empty">Niets gevonden. Let op: de mailtekst zelf bewaart Noor niet, alleen samenvatting, besluiten en actiepunten.</div>';
  }
  let tm = 0; inp.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(run, 160); });
  inp.addEventListener('focus', () => { load(); if (inp.value) run(); });
  res.addEventListener('click', (e) => {
    const b = e.target.closest('.nz-hit'); if (!b) return; const i = list[+b.dataset.n]; if (!i) return;
    res.classList.remove('on'); wrap.classList.remove('open');
    if (i.proj && typeof openProject === 'function') openProject(i.proj); else if (i.go && $(i.go)) $(i.go).click();
  });
  document.addEventListener('click', (e) => { if (!wrap.contains(e.target) && !(e.target.closest && e.target.closest('.nz-sbtn'))) res.classList.remove('on'); });
  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName) && !(document.activeElement || {}).isContentEditable) { e.preventDefault(); wrap.classList.add('open'); inp.focus(); }
    else if (e.key === 'Escape' && document.activeElement === inp) { inp.blur(); res.classList.remove('on'); wrap.classList.remove('open'); }
  });
  if (acts) { const sb = document.createElement('button'); sb.className = 'ghost nz-sbtn'; sb.setAttribute('aria-label', 'Zoeken'); sb.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>'; sb.addEventListener('click', (e) => { e.stopPropagation(); wrap.classList.toggle('open'); if (wrap.classList.contains('open')) inp.focus(); }); acts.insertBefore(sb, acts.firstChild); }
  // datum van vandaag naast de zoekbalk
  const dEl = document.createElement('div'); dEl.className = 'nz-date'; header.insertBefore(dEl, acts);
  const DAG = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'], MND = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
  function weekNr(d) { const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const n = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - n); return Math.ceil(((t - Date.UTC(t.getUTCFullYear(), 0, 1)) / 86400000 + 1) / 7); }
  function tick() { const d = new Date(); dEl.innerHTML = '<b>' + DAG[d.getDay()] + ' ' + d.getDate() + ' ' + MND[d.getMonth()] + '</b><span>week ' + weekNr(d) + '</span>'; }
  tick(); setInterval(tick, 60000); document.addEventListener('visibilitychange', tick);
  // kalender met weeknummers onder de datum
  dEl.setAttribute('role', 'button'); dEl.tabIndex = 0; dEl.title = 'Kalender met weeknummers';
  const pop = document.createElement('div'); pop.className = 'nz-cal'; header.appendChild(pop);
  const MAAND = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
  let vy = 0, vm = 0;
  function drawCal() {
    const now = new Date(), first = new Date(vy, vm, 1), lead = (first.getDay() + 6) % 7, days = new Date(vy, vm + 1, 0).getDate();
    let h = '<div class="nz-ch"><button data-d="-1" aria-label="Vorige maand">\u2039</button><b>' + MAAND[vm] + ' ' + vy + '</b><button data-d="1" aria-label="Volgende maand">\u203a</button></div><table><thead><tr><th>wk</th><th>ma</th><th>di</th><th>wo</th><th>do</th><th>vr</th><th>za</th><th>zo</th></tr></thead><tbody>';
    for (let c = 0; c < lead + days; c += 7) {
      const mon = new Date(vy, vm, 1 - lead + c); h += '<tr><td class="wk">' + weekNr(new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 3)) + '</td>';
      for (let i = 0; i < 7; i++) { const n = c + i - lead + 1; if (n < 1 || n > days) h += '<td></td>'; else { const t = n === now.getDate() && vm === now.getMonth() && vy === now.getFullYear(); h += '<td class="' + (t ? 'tod' : '') + '">' + n + '</td>'; } }
      h += '</tr>';
    }
    pop.innerHTML = h + '</tbody></table><button class="nz-today" data-d="0">Vandaag</button>';
  }
  function openCal() { const n = new Date(); vy = n.getFullYear(); vm = n.getMonth(); drawCal(); pop.classList.add('on'); }
  dEl.addEventListener('click', (e) => { e.stopPropagation(); pop.classList.contains('on') ? pop.classList.remove('on') : openCal(); });
  dEl.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); dEl.click(); } });
  pop.addEventListener('click', (e) => { e.stopPropagation(); const b = e.target.closest('button[data-d]'); if (!b) return; const d = +b.dataset.d; if (d === 0) { const n = new Date(); vy = n.getFullYear(); vm = n.getMonth(); } else { vm += d; if (vm < 0) { vm = 11; vy--; } if (vm > 11) { vm = 0; vy++; } } drawCal(); });
  document.addEventListener('click', () => pop.classList.remove('on'));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') pop.classList.remove('on'); });
})();
