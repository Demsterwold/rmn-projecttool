/* Noor: OKR-pagina met upload van de Excel (elke 2 weken). Alleen de samengevatte cijfers worden bewaard, niet het bestand. */
(function () {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const nl = new Intl.NumberFormat('nl-NL');
  const MONTHS = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
  const nav = document.querySelector('.top-nav');
  const btn = document.createElement('button'); btn.className = 'top-nav-btn'; btn.id = 'navOkr'; btn.textContent = 'OKR'; nav.appendChild(btn);
  const view = document.createElement('div'); view.id = 'okrView'; view.className = 'hidden'; $('homeView').parentNode.insertBefore(view, $('homeView'));
  const X = { id: 'okr', show() { view.classList.remove('hidden'); btn.classList.add('active'); load(); }, hide() { view.classList.add('hidden'); btn.classList.remove('active'); } };
  window.__noor.register(X); btn.addEventListener('click', () => window.__noor.open(X));
  if (new URLSearchParams(location.search).get('view') === 'okr') setTimeout(() => window.__noor.open(X, true), 0);

  const num = (v) => (typeof v === 'number' ? v : (v == null || v === '' ? null : (Number(String(v).replace(/[^\d.,-]/g, '').replace(/\./g, '').replace(',', '.')) || null)));
  function loadLib() {
    if (window.XLSX) return Promise.resolve();
    return new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js'; s.onload = res; s.onerror = () => rej(new Error('Kon de Excel-lezer niet laden')); document.head.appendChild(s); });
  }
  function rowsOf(wb, re) { const n = wb.SheetNames.find((x) => re.test(x)); return n ? XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, defval: null }) : []; }
  function parse(wb) {
    const r1 = wb.Sheets[wb.SheetNames[0]] ? XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: null }) : [];
    const objective = String((r1[0] || [])[0] || '').replace(/^Objective:\s*/i, '').trim();
    const krs = [];
    r1.slice(0, 12).forEach((r) => { const m = /^KR\s*(\d)/i.exec(String(r[0] || '')); if (m && r[2] != null && !krs.find((k) => k.n === m[1])) krs.push({ n: m[1], label: String(r[0]).trim(), q4: r[1], goal: r[2] }); });
    const hi = r1.findIndex((r) => String(r[0] || '').trim().toLowerCase() === 'key result');
    if (hi >= 0) r1.slice(hi + 1, hi + 5).forEach((r) => { const m = /^KR\s*(\d)/i.exec(String(r[0] || '')); const k = m && krs.find((x) => x.n === m[1]); if (k) { k.stand = r[2]; k.health = r[7]; k.note = r[3]; } });
    // podcast
    const pr = rowsOf(wb, /^Podcastbereik 2026/i); const podcast = [];
    const hr = pr.findIndex((r) => String(r[0] || '').trim() === 'Merk');
    if (hr >= 0) {
      const cols = []; (pr[hr] || []).forEach((c, i) => { const mi = MONTHS.indexOf(String(c || '').toLowerCase().replace('*', '')); if (mi >= 0) cols.push([mi, i]); });
      for (let i = hr + 2; i < pr.length; i++) { const r = pr[i]; const name = String(r[1] || '').trim(); if (!name) { if (/totaal/i.test(String(r[0] || ''))) break; continue; } const m = Array(12).fill(null).map(() => ({ a: null, b: null })); cols.forEach(([mi, c]) => { m[mi] = { a: num(r[c]), b: num(r[c + 1]) }; }); podcast.push({ brand: r[0], name, m }); }
    }
    // video
    const vr = rowsOf(wb, /^Videobereik 2026/i); const video = [];
    const vh = vr.findIndex((r) => String(r[2] || '').trim() === 'Januari');
    if (vh >= 0) { let brand = ''; for (let i = vh + 1; i < vr.length; i++) { const r = vr[i]; if (r[0]) brand = String(r[0]).trim(); const pf = String(r[1] || '').trim(); if (/^totaal/i.test(brand)) break; if (pf !== 'Blue Billywig' && pf !== 'YouTube') continue; let b = video.find((x) => x.brand === brand); if (!b) { b = { brand, bbw: Array(12).fill(null), yt: Array(12).fill(null) }; video.push(b); } for (let m = 0; m < 12; m++) (pf === 'YouTube' ? b.yt : b.bbw)[m] = num(r[2 + m]); } }
    // uren per format
    const fr = rowsOf(wb, /^AV formats/i); const formats = []; let br = '';
    fr.slice(1).forEach((r) => { if (r[0] && !/totaal|evergreen\s*$/i.test(String(r[0]))) br = String(r[0]).trim(); if (r[2] && r[5] != null && typeof r[5] === 'number') formats.push({ brand: br, type: r[1], format: String(r[2]).trim(), hours: r[3], perWeek: r[4], total: r[5] }); });
    // actielijst: per rij wat, KR, wie, status, actiepunt
    const items = []; const wi = r1.findIndex((r) => String(r[0] || '').trim() === 'Wat'); let sect = '';
    if (wi >= 0) r1.slice(wi + 1).forEach((r) => { const a = String(r[0] || '').trim(); if (!a) return; if (!r[1] && !r[2] && !r[3] && !r[10] && !r[8] && a.length < 30) { sect = a; return; } items.push({ sect, wat: a, kr: r[1] || null, wie: r[2] || null, status: r[3] || null, toelichting: r[8] || null, actie: r[10] || null, wie2: r[11] || null }); });
    return { objective, krs, podcast, video, formats, items };
  }
  const tot = (a, from, to) => a.slice(from, to).reduce((s, v) => s + (v || 0), 0);
  function compute(S) {
    const pm = Array(12).fill(0), vm = Array(12).fill(0);
    S.podcast.forEach((p) => p.m.forEach((x, i) => { pm[i] += (x.a || 0) + (x.b || 0); }));
    S.video.forEach((v) => v.bbw.forEach((x, i) => { vm[i] += (x || 0) + (v.yt[i] || 0); }));
    const last = (arr) => { let i = 11; while (i >= 0 && !arr[i]) i--; return i; };
    return { pm, vm, pl: last(pm), vl: last(vm) };
  }
  // Live cijfers uit Noor (weekcijfers per titel). Maand van een ISO-week = maand van de donderdag.
  function weekMonth(y, w) { const j4 = new Date(Date.UTC(y, 0, 4)); const dow = j4.getUTCDay() || 7; const th = new Date(j4.getTime() + ((w - 1) * 7 - (dow - 1) + 3) * 86400000); return th.getUTCMonth(); }
  async function liveStats(yr) {
    yr = yr || 2026; let rows = []; try { rows = await sbSelect('show_stats', 'select=week_number,downloads,youtube_views,bb_views&year=eq.' + yr + '&limit=5000'); } catch (e) { return null; }
    const dl = Array(12).fill(0), yt = Array(12).fill(0), bb = Array(12).fill(0); let lastWeek = 0;
    rows.forEach((r) => { const m = weekMonth(yr, r.week_number); dl[m] += r.downloads || 0; yt[m] += r.youtube_views || 0; bb[m] += r.bb_views || 0; if ((r.downloads || r.youtube_views || r.bb_views) && r.week_number > lastWeek) lastWeek = r.week_number; });
    return { dl, yt, bb, lastWeek };
  }
  // Videocijfers per titel per maand (YouTube-kanaaltotaal + Blue Billywig), tabel video_stats
  async function videoStats(yr) {
    let rows = []; try { rows = await sbSelect('video_stats', 'select=brand,month,yt_views,bbw_views&year=eq.' + yr + '&limit=3000'); } catch (e) { return null; }
    if (!rows.length) return null;
    const by = {}, yt = Array(12).fill(0), bb = Array(12).fill(0);
    rows.forEach((r) => { const b = by[r.brand] || (by[r.brand] = { yt: Array(12).fill(null), bbw: Array(12).fill(null) }); b.yt[r.month - 1] = r.yt_views; b.bbw[r.month - 1] = r.bbw_views; yt[r.month - 1] += r.yt_views || 0; bb[r.month - 1] += r.bbw_views || 0; });
    return { by, yt, bb };
  }
  window.__noorVideoStats = videoStats;
  function standen(S, L, V) {
    const c = compute(S);
    // KR3: podcastbereik = downloads + YouTube over heel 2026, uit de weekcijfers in Noor (Excel alleen als Noor niets heeft)
    let kr3 = tot(c.pm, 0, 12), n3 = 'Uit de Excel (Noor heeft nog geen weekcijfers)';
    if (L && L.lastWeek) { kr3 = tot(L.dl, 0, 12) + tot(L.yt, 0, 12) + tot(L.bb, 0, 12); n3 = 'Downloads plus YouTube plus Blue Billywig, week 1 t/m ' + L.lastWeek + ' uit Noor (zelfde cijfers als onder Cijfers)'; }
    // KR2: videobereik Q4. Excel bevat ook video buiten de podcasts, Noor alleen de titels die daar staan. Dus: Excel-maanden blijven staan, maanden daarna vult Noor aan.
    let kr2 = tot(c.vm, 9, 12), n2 = 'Okt t/m ' + MONTHS[Math.max(c.vl, 9)] + ' uit de Excel (alle video)';
    if (V) {
      kr2 = tot(V.yt, 9, 12) + tot(V.bb, 9, 12);
      n2 = 'Okt t/m dec: YouTube-kanaaltotaal plus Blue Billywig per titel' + (V.bb[11] ? '' : ' (Blue Billywig van december volgt nog, dus een ondergrens)');
    } else if (L) { let extra = 0, first = Math.max(c.vl + 1, 9); for (let m = first; m < 12; m++) extra += (L.yt[m] || 0) + (L.bb[m] || 0); if (extra > 0) { kr2 += extra; n2 += ' plus ' + MONTHS[first] + ' uit Noor-weekcijfers (alleen titels in Noor, dus een ondergrens)'; } }
    return { kr2, n2, kr3, n3, c };
  }
  function summarize(S, L, V) {
    const st = standen(S, L, V);
    const rows = S.krs.map((k) => { let stand = null, note = ''; const doel = num(k.q4);
      if (k.n === '2') { stand = st.kr2; note = st.n2; } else if (k.n === '3') { stand = st.kr3; note = st.n3; } else stand = num(k.stand);
      return { label: k.label, stand, note, doel: typeof k.q4 === 'number' ? k.q4 : k.q4, pct: stand != null && doel ? Math.round(stand / doel * 100) : null }; });
    return { rows, when: new Date(S.uploaded_at).toLocaleDateString('nl-NL') };
  }
  window.__noorOkrSummary = async function () { const r = await sbSelect('okr_snapshots', 'select=*&order=uploaded_at.desc&limit=1'); return r[0] ? summarize(r[0], await liveStats(2026), await videoStats(2026)) : null; };
  async function load() {
    view.innerHTML = '<div class="state-msg">Laden\u2026</div>';
    try {
      const rows = await sbSelect('okr_snapshots', 'select=*&order=uploaded_at.desc&limit=1');
      let notes = []; try { notes = await sbSelect('okr_notes', 'select=*&order=created_at.desc&limit=8'); } catch (e) {}
      try { const td = new Date().toISOString().slice(0, 10); A.people = [{ id: 'me', name: 'Ik', capacity: 36 }].concat((await sbSelect('team_members', 'select=id,name,is_manager,capacity,active_to&order=order_num.asc')).filter((p) => !p.is_manager && !(p.active_to && p.active_to <= td))); A.list = await sbSelect('format_assignments', 'select=*&order=created_at.asc'); } catch (e) { A.people = []; A.list = []; }
      A.live = await liveStats(2026); A.vid = await videoStats(2026); A.live27 = await liveStats(2027); A.vid27 = await videoStats(2027);
      draw(rows[0] || null, notes);
    } catch (e) { view.innerHTML = '<div class="state-msg">Kon OKR niet laden (' + esc(e.message) + ').</div>'; }
  }
  const A = { people: [], list: [], add: null, live: null, vid: null, live27: null, vid27: null, year: 2026 };
  const fkey = (f) => (f.brand || '') + '|' + f.format;
  function fmtRow(f) {
    const k = fkey(f), mine = A.list.filter((x) => x.format_key === k); const nm = (id) => (A.people.find((p) => p.id === id) || {}).name || '?';
    const chips = mine.map((x) => '<span class="nd-pill" style="margin-right:4px">' + esc(nm(x.person_id)) + ' ' + Number(x.hours) + ' u <a href="#" data-fx="del" data-id="' + x.id + '" style="color:inherit;text-decoration:none">\u00d7</a></span>').join('');
    const form = A.add === k ? '<div style="display:flex;gap:6px;flex-wrap:wrap;margin:4px 0"><select id="faP">' + A.people.map((p) => '<option value="' + p.id + '">' + esc(p.name) + '</option>').join('') + '</select><input id="faH" type="number" step="0.5" min="0" value="' + f.total + '" style="width:80px"><button data-fx="save" data-k="' + esc(k) + '" data-l="' + esc(f.format) + '">Opslaan</button><button class="ghost" data-fx="cancel">Annuleren</button></div>' : '';
    return '<div class="nd-row" style="flex-wrap:wrap"><div class="nd-t"><b>' + esc(f.format) + '</b><div class="nd-s">' + esc(f.brand) + ' \u00b7 ' + esc(f.type) + '</div>' + chips + (A.add === k ? '' : '<button class="nd-link" data-fx="add" data-k="' + esc(k) + '">+ persoon</button>') + form + '</div><span class="nd-pill">' + f.total + ' u</span></div>';
  }
  function perPerson() {
    if (!A.list.length) return '';
    const m = {}; A.list.forEach((x) => { m[x.person_id] = (m[x.person_id] || 0) + Number(x.hours || 0); });
    return '<div style="margin:8px 0 12px">' + A.people.filter((p) => m[p.id] != null).map((p) => { const cap = Number(p.capacity) || 36, tt = Math.round(m[p.id] * 10) / 10, pc = Math.round(tt / cap * 100), over = tt > cap; return '<div style="margin:6px 0"><div class="nd-s" style="display:flex;justify-content:space-between"><span>' + esc(p.name) + '</span><span>' + tt + ' van ' + cap + ' u \u00b7 ' + pc + '%' + (over ? ' (te veel)' : '') + '</span></div><div style="height:6px;border-radius:99px;background:var(--panel-hover)"><div style="height:6px;border-radius:99px;background:' + (over ? 'var(--orange)' : 'var(--accent)') + ';width:' + Math.min(100, pc) + '%"></div></div></div>'; }).join('') + '</div>';
  }
  function yearTabs() { return '<div class="type-toggle cmp-mode-toggle" style="margin:0 0 12px;display:inline-flex">' + [2026, 2027].map((y) => '<button type="button" class="' + (A.year === y ? 'active' : '') + '" data-yr="' + y + '">' + y + '</button>').join('') + '</div>'; }
  function draw27(head) {
    const L = A.live27, V = A.vid27; const vt = V ? tot(V.yt, 0, 12) + tot(V.bb, 0, 12) : 0, pt = L ? tot(L.dl, 0, 12) + tot(L.yt, 0, 12) + tot(L.bb, 0, 12) : 0;
    const mrows = (a, b) => MONTHS.map((m, i) => ((a && a[i]) || (b && b[i])) ? '<div class="nd-row"><div class="nd-t">' + m + '</div><span class="nd-pill">' + nl.format((a && a[i] || 0) + (b && b[i] || 0)) + '</span></div>' : '').join('');
    const podM = L ? L.dl.map((v, i) => v + L.yt[i] + L.bb[i]) : null;
    let h = '<div class="okr-goal"><div class="okr-lbl">Doel 2027</div><div class="okr-obj">Nog te bepalen. De cijfers uit de wekelijkse meting komen hier alvast in.</div></div><div class="okr-lbl okr-sec">Kernresultaten</div><div class="okr-krs">';
    h += '<section class="nd-card okr-kr"><div class="okr-kn">Video</div><div class="okr-kt">Totaal videobereik (YouTube-kanaaltotaal plus Blue Billywig)</div><div class="okr-big">' + (vt ? nl.format(vt) : 'Nog geen cijfers') + '</div><div class="okr-meta"><span>Doel</span><span>nog te bepalen</span></div>' + (V ? '<div class="okr-note">Per maand, alle titels bij elkaar</div>' + mrows(V.yt, V.bb) : '') + '</section>';
    h += '<section class="nd-card okr-kr"><div class="okr-kn">Podcast</div><div class="okr-kt">Podcastbereik (downloads plus YouTube plus Blue Billywig)</div><div class="okr-big">' + (pt ? nl.format(pt) : 'Nog geen cijfers') + '</div><div class="okr-meta"><span>Doel</span><span>nog te bepalen</span></div>' + (L && L.lastWeek ? '<div class="okr-note">Week 1 t/m ' + L.lastWeek + ' uit Noor</div>' + mrows(podM, null) : '') + '</section></div>';
    view.innerHTML = head + h;
    bindTabs(); $('okrUp').onclick = () => $('okrFile').click(); $('okrFile').onchange = (e) => upload(e.target.files[0]);
  }
  function bindTabs() { view.querySelectorAll('[data-yr]').forEach((b) => { b.onclick = () => { A.year = Number(b.dataset.yr); load(); }; }); }
  function draw(S, notes) {
    const when0 = S ? new Date(S.uploaded_at).toLocaleDateString('nl-NL') : '';
    let h = '<div class="okr-head"><div><h2>OKR</h2>' + (S ? '<div class="nd-s">Bijgewerkt op ' + when0 + ' \u00b7 ' + esc(S.filename || '') + '</div>' : '') + '</div><div><input type="file" id="okrFile" accept=".xlsx,.xls" class="hidden"><button class="primary" id="okrUp">Nieuwe OKR-Excel uploaden</button></div></div>' + yearTabs();
    if (A.year === 2027) { draw27(h); return; }
    if (!S) h += '<div class="nd-card"><p>Nog geen OKR-bestand. Upload de Excel van deze periode. Noor bewaart alleen de cijfers, niet het bestand zelf.</p></div>';
    else {
      const c = compute(S); const SD = standen(S, A.live, A.vid);
      h += '<div class="okr-goal"><div class="okr-lbl">Doel</div><div class="okr-obj">' + esc(S.objective) + '</div></div><div class="okr-lbl okr-sec">Kernresultaten</div><div class="okr-krs">';
      S.krs.forEach((k) => {
        let stand = null, doel = num(k.q4), note = '';
        if (k.n === '2') { stand = SD.kr2; note = SD.n2; }
        else if (k.n === '3') { stand = SD.kr3; note = SD.n3; }
        else { stand = num(k.stand); note = stand == null ? 'Stand is niet ingevuld in de Excel' : ''; }
        const p = stand != null && doel ? Math.round(stand / doel * 100) : null;
        const lab = String(k.label || ''), ci = lab.indexOf(':');
        const kn = ci > 0 && ci < 8 ? lab.slice(0, ci) : 'KR' + (k.n || ''), kt = ci > 0 && ci < 8 ? lab.slice(ci + 1).trim() : lab;
        h += '<section class="nd-card okr-kr"><div class="okr-kn">' + esc(kn) + '</div><div class="okr-kt">' + esc(kt) + '</div><div class="okr-big">' + (stand != null ? nl.format(stand) : 'Leeg') + '</div>' +
          (p != null ? '<div class="okr-track"><i style="width:' + Math.min(100, p) + '%"></i></div><div class="okr-meta"><span>' + p + '% van het Q4-doel</span><span>Q4-doel ' + esc(typeof k.q4 === 'number' ? nl.format(k.q4) : k.q4) + '</span></div>' : '<div class="okr-meta"><span>Q4-doel ' + esc(typeof k.q4 === 'number' ? nl.format(k.q4) : k.q4) + '</span></div>') +
          (k.goal != null ? '<div class="okr-meta"><span>Einddoel</span><span>' + esc(typeof k.goal === 'number' ? nl.format(k.goal) : k.goal) + '</span></div>' : '') +
          (note ? '<div class="okr-note">' + esc(note) + '</div>' : '') + '</section>';
      });
      h += '</div><div class="okr-stack">';
      if (S.formats && S.formats.length) { const wk = S.formats.reduce((s, f) => s + (f.total || 0), 0); h += '<div class="nd-card"><h3>Productietijd per week per format</h3><div class="nd-s">Totaal ongeveer ' + (Math.round(wk * 10) / 10) + ' uur per week</div>' + perPerson() + S.formats.map(fmtRow).join('') + '</div>'; }
      h += '<div class="nd-card"><h3>Controle door Noor</h3><ul style="margin:0;padding-left:18px;font-size:14px"><li>KR2 en KR3 reken ik uit de tabbladen met bereik. Controleer of dat de bedoeling is: KR3 is hier een cumulatief doel over Q4, KR2 het bereik in Q4.</li><li>Sinds september telt YouTube vanaf 0 seconden, daarvoor vanaf 30 seconden. Vergelijk maanden voor en na september daarom voorzichtig.</li><li>Waarden zijn gelezen uit de Excel. Ontbreekt er iets, dan staat het hier leeg en vul ik het niet aan.</li></ul></div>';
    }
    if (notes && notes.length) h += (S ? '' : '<div class="okr-stack">') + '<div class="nd-card"><h3>Notities uit de Inbox</h3>' + notes.map((n) => '<div class="nd-row"><div class="nd-t"><b>' + esc(n.title) + '</b><div class="nd-s">' + esc(n.summary) + '</div></div><span class="nd-pill">' + esc(n.kr || 'OKR') + '</span></div>').join('') + '</div>' + (S ? '' : '</div>');
    if (S) h += '</div>';
    view.innerHTML = h;
    view.onclick = async (e) => { const b = e.target.closest('[data-fx]'); if (!b) return; e.preventDefault(); const a = b.dataset.fx;
      if (a === 'add') { A.add = b.dataset.k; draw(S, notes); }
      else if (a === 'cancel') { A.add = null; draw(S, notes); }
      else if (a === 'save') { if (typeof requireOwner === 'function' && !requireOwner()) return; const row = { id: uid('fa'), person_id: $('faP').value, label: b.dataset.l, hours: parseFloat($('faH').value) || 0, format_key: b.dataset.k }; try { await sbInsert('format_assignments', [row]); A.list.push(row); A.add = null; draw(S, notes); } catch (er) { alert('Opslaan lukte niet'); } }
      else if (a === 'del') { if (typeof requireOwner === 'function' && !requireOwner()) return; try { await sbDelete('format_assignments', 'id=eq.' + b.dataset.id); A.list = A.list.filter((x) => x.id !== b.dataset.id); draw(S, notes); } catch (er) { alert('Verwijderen lukte niet'); } } };
    bindTabs(); $('okrUp').onclick = () => $('okrFile').click();
    $('okrFile').onchange = (e) => upload(e.target.files[0]);
  }
  async function upload(file) {
    if (!file) return;
    if (typeof requireOwner === 'function' && !requireOwner()) return;
    view.insertAdjacentHTML('afterbegin', '<div class="state-msg" id="okrBusy">Excel lezen\u2026</div>');
    try {
      await loadLib();
      const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' });
      const S = parse(wb);
      if (!S.krs.length && !S.podcast.length && !S.video.length) throw new Error('Ik herken de indeling van deze Excel niet');
      await sbInsert('okr_snapshots', [{ id: uid('okr'), filename: file.name, objective: S.objective, krs: S.krs, podcast: S.podcast, video: S.video, formats: S.formats, items: S.items }]);
      window.__noorVideoCache = null;
      load();
    } catch (e) { const b = $('okrBusy'); if (b) b.textContent = 'Dat lukte niet: ' + e.message; }
  }
})();
