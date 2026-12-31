/* Noor fase 1: dashboard als startpagina. Alleen toevoegingen; bestaande pagina's blijven werken. */
(function () {
  const $ = (id) => document.getElementById(id);
  const MON = ['jan','feb','mrt','apr','mei','jun','jul','aug','sep','okt','nov','dec'];
  const PAL = ['#22d3c5', '#8b7cf6', '#f5a524', '#4c9aff', '#ef6f6c', '#7bd88f', '#e879b9', '#d6c9a8', '#2aa198', '#f08a4b'];
  const st = { year: Math.max(2026, new Date().getFullYear()), kind: 'aud', mode: 'year', mi: new Date().getMonth(), hid: {}, undo: null, more: { a: false, r: false }, doneOpen: { a: false, r: false } };
  let DATA = null;
  const ORDER_KEY = 'noor_dash_order';
  const WIDS = ['att', 'rem', 'okr', 'chart'];
  const order = () => { try { const o = JSON.parse(localStorage.getItem(ORDER_KEY)); if (o && o.length === WIDS.length) return o; } catch (e) {} return WIDS.slice(); };

  // --- opzet: titel, navigatie, container ---
  document.title = 'Noor';
  const h1 = $('homeLink'); if (h1) h1.innerHTML = 'Noor <span>RMN video en audio</span>';
  const nav = document.querySelector('.top-nav');
  const sn = $('navShownotes'); if (sn) sn.style.display = 'none';
  const dashBtn = document.createElement('button'); dashBtn.className = 'top-nav-btn'; dashBtn.id = 'navDash'; dashBtn.textContent = 'Dashboard';
  nav.insertBefore(dashBtn, nav.firstChild);
  const live = $('navLiveShows'); if (live) live.textContent = 'Cijfers';
  const view = document.createElement('div'); view.id = 'dashView'; view.className = 'hidden';
  const todoHost = document.createElement('div'); todoHost.id = 'miscTasksWrap'; todoHost.style.marginTop = '16px';
  $('homeView').parentNode.insertBefore(view, $('homeView'));
  const css = document.createElement('style');
  css.textContent = `
  .nd-grid{display:flex;flex-wrap:wrap;gap:16px;align-items:flex-start}
  .nd-card{background:var(--panel);border:1px solid var(--border);border-radius:14px;padding:16px 18px;min-width:0;box-sizing:border-box}
  .nd-card h3{margin:0 0 10px;font-size:15px}
  .nd-row{display:flex;align-items:center;gap:6px;border-top:1px solid var(--border);padding:2px 0}
  .nd-chk{flex:none;min-width:44px;min-height:44px;background:none;border:0;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0}
  .nd-chk span{display:block;width:22px;height:22px;border-radius:50%;border:2px solid var(--text-dim);box-sizing:border-box}
  .nd-chk:hover span{border-color:var(--green)}
  .nd-t{flex:1 1 140px;min-width:0;padding:6px 0;overflow-wrap:anywhere}
  .nd-t b{font-size:14px;font-weight:600}
  .nd-s{font-size:12.5px;color:var(--text-dim)}
  .nd-pill{flex:none;font-size:12px;font-weight:600;padding:3px 10px;border-radius:999px;background:var(--panel-hover);color:var(--text)}
  .nd-pill.late{background:rgba(217,83,79,.2);color:#f1a5a2}
  .nd-link{background:none;border:0;color:var(--accent);font-size:13px;font-weight:600;cursor:pointer;padding:6px 0;min-height:36px}
  .nd-undo{display:flex;justify-content:space-between;align-items:center;padding:8px 12px;margin-bottom:8px;border-radius:10px;background:rgba(34,211,197,.14);font-size:13px}
  .nd-done{text-decoration:line-through;color:var(--text-dim)}
  .nd-seg{display:inline-flex;gap:4px;margin-right:8px}
  .nd-seg button{padding:6px 12px;border-radius:8px;border:1px solid var(--border);background:transparent;color:var(--text-dim);font-size:13px;font-weight:600;cursor:pointer;min-height:36px}
  .nd-seg button.on{background:var(--accent);border-color:var(--accent);color:#03201d}
  .nd-leg{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0}
  .nd-leg button{padding:2px 10px;border-radius:999px;border:1px solid var(--border);background:transparent;color:var(--text);font-size:11.5px;cursor:pointer;min-height:28px}
  .nd-leg button.off{opacity:.45}
  .nd-leg i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:5px}
  .nd-ctl{display:flex;gap:4px;margin-bottom:8px}
  .nd-ctl button{min-height:32px;min-width:36px;border:1px solid var(--border);background:transparent;color:var(--text-dim);border-radius:8px;cursor:pointer}
  @media(max-width:700px){.nd-card{flex:1 1 100% !important}}`;
  document.head.appendChild(css);

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const nl = new Intl.NumberFormat('nl-NL');

  // --- weergave wisselen ---
  const OTHERS = ['homeView', 'liveShowsView', 'shownotesView', 'detailView', 'showDetailView'];
  const NZ = window.__noor = { extras: [], register(x) { this.extras.push(x); }, hideAll() { this.extras.forEach((x) => x.hide()); },
    open(x, fromHistory, url) { OTHERS.forEach((i) => $(i) && $(i).classList.add('hidden')); ['navHome', 'navLiveShows', 'navDash'].forEach((i) => $(i) && $(i).classList.remove('active')); view.classList.add('hidden'); this.hideAll(); x.show(); if (!fromHistory) history.pushState({ view: x.id }, '', window.location.pathname + '?view=' + x.id); } };
  function hideDash() { view.classList.add('hidden'); dashBtn.classList.remove('active'); NZ.hideAll(); }
  window.showDashboard = function (fromHistory) {
    NZ.hideAll();
    OTHERS.forEach((i) => $(i) && $(i).classList.add('hidden'));
    ['navHome', 'navLiveShows'].forEach((i) => $(i) && $(i).classList.remove('active'));
    view.classList.remove('hidden'); dashBtn.classList.add('active');
    if (!fromHistory) history.pushState({ view: 'dash' }, '', window.location.pathname + '?view=dash');
    load();
  };
  ['showHomeFromNav', 'showLiveShowsView', 'showShownotesView', 'openProject', 'openShow', 'closeProject'].forEach((n) => {
    const f = window[n]; if (typeof f !== 'function') return;
    window[n] = function () { hideDash(); return f.apply(this, arguments); };
  });
  dashBtn.addEventListener('click', () => window.showDashboard());
  if (h1) h1.addEventListener('click', () => window.showDashboard());
  window.addEventListener('popstate', (e) => { if (e.state && e.state.view === 'dash') window.showDashboard(true); else if (e.state) { const x = NZ.extras.find((y) => y.id === e.state.view); if (x) NZ.open(x, true); } });

  // --- data ---
  async function load() {
    view.innerHTML = '<div class="state-msg">Laden\u2026</div>';
    try {
      const [projects, steps, todos, shows, stats] = await Promise.all([
        sbSelect('projects', 'select=id,name'),
        sbSelect('project_steps', 'status=neq.done&select=id,project_id,track,step_name,due_date&order=due_date.asc.nullslast'),
        sbSelect('personal_todos', 'select=*&order=order_num.asc'),
        sbSelect('live_shows', 'select=id,name,audio_type&order=name.asc'),
        sbSelect('show_stats', 'year=eq.' + st.year + '&select=show_id,week_number,downloads,youtube_views,bb_views&order=week_number.asc').catch(() => [])
      ]);
      let okr = null; try { okr = window.__noorOkrSummary ? await window.__noorOkrSummary() : null; } catch (e) {}
      let video = []; try { const vs = await sbSelect('okr_snapshots', 'select=video&order=uploaded_at.desc&limit=1'); video = ((vs[0] && vs[0].video) || []).map((b) => ({ n: b.brand, m: b.bbw.map((v, i) => (v == null && b.yt[i] == null) ? null : (v || 0) + (b.yt[i] || 0)) })); } catch (e) {}
      DATA = { video, okr, pn: Object.fromEntries(projects.map((p) => [p.id, p.name])), steps, todos, shows, stats, doneSteps: [] };
      draw();
      if (typeof loadPersonalTodos === 'function') loadPersonalTodos();
    } catch (e) { view.innerHTML = '<div class="state-msg">Kon het dashboard niet laden (' + esc(e.message) + ').<br><button class="small" onclick="showDashboard()">Opnieuw proberen</button></div>'; }
  }

  // --- lijsten ---
  const today0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  function attItems() {
    const lim = new Date(today0().getTime() + 7 * 86400000);
    const a = DATA.steps.filter((s) => s.due_date && new Date(s.due_date) <= lim && DATA.doneSteps.indexOf(s.id) < 0).map((s) => {
      const d = new Date(s.due_date); const late = d < today0();
      return { id: s.id, k: 'a', d, t: s.step_name, s: DATA.pn[s.project_id] || '', pill: late ? 'te laat' : d.getDate() + ' ' + MON[d.getMonth()], late };
    });
    const now = new Date();
    const b = DATA.todos.filter((t) => t.due_date && !t.done_at && new Date(t.due_date + 'T00:00:00') <= lim && !(t.snooze_until && new Date(t.snooze_until) > now)).map((t) => {
      const d = new Date(t.due_date + 'T00:00:00'); const late = d < today0();
      return { id: t.id, k: 't', d, t: t.text, s: 'Eigen to-do', pill: late ? 'te laat' : d.getDate() + ' ' + MON[d.getMonth()], late };
    });
    return a.concat(b).sort((x, y) => x.d - y.d);
  }
  function remItems(done) {
    const now = new Date();
    return DATA.todos.filter((t) => {
      const isDone = !!t.done_at; if (done) return isDone;
      if (isDone) return false;
      if (t.due_date && new Date(t.due_date + 'T00:00:00') <= new Date(today0().getTime() + 7 * 86400000) && !(t.snooze_until && new Date(t.snooze_until) > now)) return false;
      return !(t.snooze_until && new Date(t.snooze_until) > now);
    }).map((t) => ({ id: t.id, t: t.text, s: '' }));
  }
  function rowHtml(kind, it) {
    const later = kind === 'r' ? '<button class="nd-link" data-act="later" data-id="' + it.id + '">Morgen weer</button>' : '<span class="nd-pill' + (it.late ? ' late' : '') + '">' + esc(it.pill) + '</span>';
    return '<div class="nd-row"><button class="nd-chk" aria-label="Afvinken" data-act="done" data-k="' + (it.k || kind) + '" data-id="' + it.id + '"><span></span></button><div class="nd-t"><b>' + esc(it.t) + '</b>' + (it.s ? '<div class="nd-s">' + esc(it.s) + '</div>' : '') + '</div>' + later + '</div>';
  }
  function listHtml(kind) {
    const open = kind === 'a' ? attItems() : remItems(false);
    const done = kind === 'r' ? remItems(true) : [];
    let h = '';
    if (st.undo && st.undo.k === kind) h += '<div class="nd-undo"><span>Afgevinkt</span><button class="nd-link" data-act="undo">Ongedaan maken</button></div>';
    h += open.slice(0, 4).map((i) => rowHtml(kind, i)).join('');
    if (!open.length) h += '<p class="nd-s" style="margin:8px 0">' + (kind === 'a' ? 'Niets dat aandacht nodig heeft.' : 'Geen herinneringen meer voor nu.') + '</p>';
    if (open.length > 4) {
      h += '<button class="nd-link" data-act="more" data-k="' + kind + '">' + (st.more[kind] ? 'Minder tonen' : 'Meer tonen (' + (open.length - 4) + ')') + '</button>';
      if (st.more[kind]) h += open.slice(4).map((i) => rowHtml(kind, i)).join('');
    }
    if (done.length) {
      h += '<div><button class="nd-link" data-act="doneTog" data-k="r">' + (st.doneOpen.r ? 'Verberg gedaan' : 'Gedaan (' + done.length + ')') + '</button></div>';
      if (st.doneOpen.r) h += done.map((d) => '<div class="nd-row"><div class="nd-t nd-done">' + esc(d.t) + '</div><button class="nd-link" data-act="back" data-id="' + d.id + '">Terugzetten</button></div>').join('');
    }
    return h;
  }

  // --- grafiek ---
  function weekMonth(w) { const d = new Date(st.year, 0, 4 + (w - 1) * 7); return d.getMonth(); }
  const monthly = () => st.kind === 'vid' && st.year === 2026;
  const colorOf = (n) => (window.noorColor ? window.noorColor(n) : PAL[0]);
  function chartData() {
    let shows;
    const isVid = (s) => s.audio_type === 'video';
    if (st.kind === 'vid' && monthly()) {
      shows = (DATA.video || []).map((b) => { const w = {}; b.m.forEach((v, i) => { if (v != null) w[i + 1] = v; }); return { id: b.n, n: b.n, w }; });
    } else {
      const vid = st.kind === 'vid';
      const val = (r) => vid ? (Number(r.youtube_views) || 0) + (Number(r.bb_views) || 0) : (Number(r.downloads) || 0) + (Number(r.youtube_views) || 0);
      const by = {};
      DATA.stats.forEach((r) => { (by[r.show_id] = by[r.show_id] || {})[r.week_number] = val(r); });
      shows = DATA.shows.filter((s) => isVid(s) === vid).map((s) => ({ id: s.id, n: s.name, w: by[s.id] || {} }));
    }
    shows = shows.filter((s) => Object.values(s.w).some((v) => v > 0));
    shows.sort((a, b) => sum(b) - sum(a)); shows.forEach((s) => { s.c = colorOf(s.n); });
    return shows;
  }
  const sum = (s) => Object.values(s.w).reduce((a, b) => a + b, 0);
  const lab = (w) => monthly() ? MON[w - 1] : 'wk ' + w;
  function chartHtml() {
    const shows = chartData(); const key = st.kind + (monthly() ? 'm' : '');
    const top = '<div style="display:flex;flex-wrap:wrap;gap:6px 0">' + '<span class="nd-seg">' + [2025, 2026, 2027].filter((y) => y <= Math.max(2026, new Date().getFullYear())).map((y) => '<button class="' + (st.year === y ? 'on' : '') + '" data-act="year" data-v="' + y + '">' + y + '</button>').join('') + '</span>' + '<span class="nd-seg"><button class="' + (st.kind === 'aud' ? 'on' : '') + '" data-act="kind" data-v="aud">Audio</button><button class="' + (st.kind === 'vid' ? 'on' : '') + '" data-act="kind" data-v="vid">Video</button></span>';
    if (!shows.length) return top + '</div><p class="nd-s">' + (st.kind === 'vid' ? (st.year === 2026 ? 'Nog geen videocijfers: upload de OKR-Excel onder OKR.' : 'Nog geen weekcijfers voor video in dit jaar. Voeg onder Cijfers, tab Video, een videoformat toe en vul de weekcijfers in.') : 'Nog geen weekcijfers in deze categorie.') + '</p>';
    if (!st.hid[key]) st.hid[key] = shows.slice(5).filter((s) => !/schaatsen|liefde/i.test(s.n)).map((s) => s.n);
    const weeks = []; if (monthly()) { for (let m = 1; m <= 12; m++) weeks.push(m); } else { for (let w = 1; w <= 53; w++) { if (st.mode === 'year' || weekMonth(w) === st.mi) weeks.push(w); } }
    const vis = shows.filter((s) => st.hid[key].indexOf(s.n) < 0);
    let max = 1; vis.forEach((s) => weeks.forEach((w) => { if ((s.w[w] || 0) > max) max = s.w[w]; }));
    const W = 900, H = 260, L = 46, B = 24, T = 10, R = 10; const x = (i) => L + (weeks.length > 1 ? i * (W - L - R) / (weeks.length - 1) : 0); const y = (v) => T + (H - T - B) * (1 - v / max);
    window.__dashGeom = { weeks, vis, x, y, W, lab };
    let svg = '<svg id="dashSvg" viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;height:auto" role="img" aria-label="Views per ' + (monthly() ? 'maand' : 'week') + '">';
    for (let g = 0; g <= 4; g++) { const v = max * g / 4; svg += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="var(--border)"/><text x="' + (L - 6) + '" y="' + (y(v) + 4) + '" text-anchor="end" font-size="11" fill="var(--text-dim)">' + (v >= 1000 ? Math.round(v / 1000) + 'k' : Math.round(v)) + '</text>'; }
    weeks.forEach((w, i) => { if (weeks.length <= 12 || i % 4 === 0) svg += '<text x="' + x(i) + '" y="' + (H - 6) + '" text-anchor="middle" font-size="11" fill="var(--text-dim)">' + lab(w) + '</text>'; });
    vis.forEach((s) => { const pts = weeks.filter((w) => s.w[w] != null).map((w) => [x(weeks.indexOf(w)), y(s.w[w])]); if (pts.length > 1) svg += '<path d="' + smoothPath(pts, 0.3) + '" fill="none" stroke="' + s.c + '" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>'; else if (pts.length) svg += '<circle cx="' + pts[0][0] + '" cy="' + pts[0][1] + '" r="3" fill="' + s.c + '"/>'; });
    svg += '<line id="dashX" y1="' + T + '" y2="' + (H - B) + '" stroke="var(--text-dim)" stroke-dasharray="3 3" opacity=".5" style="display:none"/><g id="dashDots"></g></svg><div id="dashTip" class="chart-tooltip hidden"></div>';
    const leg = shows.map((s) => '<button class="' + (st.hid[key].indexOf(s.n) < 0 ? '' : 'off') + '" data-act="leg" data-n="' + esc(s.n) + '"><i style="background:' + s.c + '"></i>' + esc(s.n) + '</button>').join('');
    const tot = vis.reduce((a, s) => a + weeks.reduce((b, w) => b + (s.w[w] || 0), 0), 0);
    const pager = !monthly() && st.mode === 'mon' ? '<span class="nd-seg"><button data-act="mprev">\u2190</button><button class="on" style="pointer-events:none">' + MON[st.mi] + '</button><button data-act="mnext">\u2192</button></span>' : '';
    const modeSeg = monthly() ? '' : '<span class="nd-seg"><button class="' + (st.mode === 'year' ? 'on' : '') + '" data-act="mode" data-v="year">Jaar</button><button class="' + (st.mode === 'mon' ? 'on' : '') + '" data-act="mode" data-v="mon">Maand</button></span>';
    return top + modeSeg + pager + '</div><div style="position:relative">' + svg + '</div><div class="nd-leg">' + leg + '</div><div class="nd-s">' + (st.kind === 'aud' ? 'Audio: downloads plus YouTube' : (monthly() ? 'Video 2026: maandcijfers uit het OKR-document (Blue Billywig plus YouTube)' : 'Video: Blue Billywig plus YouTube per week')) + ' \u00b7 geselecteerde titels samen ' + nl.format(tot) + ' in deze periode</div>';
  }
  function chartHover(e) {
    const g = window.__dashGeom, svg = document.getElementById('dashSvg'); if (!g || !svg) return;
    const r = svg.getBoundingClientRect(), px = (e.clientX - r.left) * (g.W / r.width);
    let bi = 0, bd = 1e9; g.weeks.forEach((w, i) => { const d = Math.abs(g.x(i) - px); if (d < bd) { bd = d; bi = i; } });
    const w = g.weeks[bi], cx = g.x(bi), line = document.getElementById('dashX'); line.setAttribute('x1', cx); line.setAttribute('x2', cx); line.style.display = '';
    const rows = g.vis.filter((s) => s.w[w] != null).sort((a, b) => b.w[w] - a.w[w]);
    document.getElementById('dashDots').innerHTML = rows.map((s) => '<circle cx="' + cx + '" cy="' + g.y(s.w[w]) + '" r="4" fill="' + s.c + '" stroke="var(--panel)" stroke-width="2"/>').join('');
    const tip = document.getElementById('dashTip'); tip.classList.remove('hidden');
    tip.innerHTML = '<div class="tt-week">' + g.lab(w) + '</div>' + rows.map((s) => '<div class="tt-src"><span><i class="src-dot" style="background:' + s.c + '"></i>' + esc(s.n) + '</span><b class="tt-num">' + nl.format(s.w[w]) + '</b></div>').join('');
    const pxr = (cx / g.W) * r.width, tw = tip.offsetWidth || 240; tip.style.left = (pxr + 14 + tw > r.width ? Math.max(0, pxr - 14 - tw) : pxr + 14) + 'px'; tip.style.top = '4px';
  }
  function chartLeave() { const l = document.getElementById('dashX'); if (l) l.style.display = 'none'; const d = document.getElementById('dashDots'); if (d) d.innerHTML = ''; const t = document.getElementById('dashTip'); if (t) t.classList.add('hidden'); }
  view.addEventListener('mousemove', (e) => { if (e.target.closest && e.target.closest('#dashSvg')) chartHover(e); });
  view.addEventListener('mouseleave', chartLeave, true);

  const TITLES = { okr: 'OKR-stand', att: 'Eerst kijken: aandacht nodig', rem: 'Herinneringen voor jou', chart: 'Views per week' };
  const FLEX = { okr: '1 1 300px', att: '1 1 480px', rem: '1 1 300px', chart: '1 1 100%' };
  function okrHtml() {
    const o = DATA.okr; if (!o) return '<p class="nd-s">Nog geen OKR-bestand. <button class="nd-link" data-act="goOkr">Upload de Excel</button></p>';
    return o.rows.map((r) => '<div style="margin:0 0 12px"><div class="nd-s">' + esc(r.label) + '</div><div style="display:flex;justify-content:space-between;align-items:baseline"><b style="font-size:20px">' + (r.stand != null ? nl.format(r.stand) : 'Leeg') + '</b><span class="nd-s">doel ' + esc(typeof r.doel === 'number' ? nl.format(r.doel) : r.doel) + (r.pct != null ? ' \u00b7 ' + r.pct + '%' : '') + '</span></div>' + (r.note ? '<div class="nd-s" style="font-size:11px;opacity:.7;margin-top:2px">' + esc(r.note) + '</div>' : '') + (r.pct != null ? '<div style="height:6px;border-radius:99px;background:var(--panel-hover);margin-top:4px"><div style="height:6px;border-radius:99px;background:var(--accent);width:' + Math.min(100, r.pct) + '%"></div></div>' : '') + '</div>').join('') + '<div class="nd-s">Bijgewerkt ' + esc(o.when) + ' \u00b7 <button class="nd-link" data-act="goOkr">naar OKR</button></div>';
  }
  function body(id) { return id === 'okr' ? okrHtml() : id === 'att' ? listHtml('a') : id === 'rem' ? listHtml('r') : chartHtml(); }
  function draw() {
    const o = order();
    view.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px"><h2 class="nd-h2" style="margin:0;font-size:20px">Dashboard</h2><button class="nd-link" data-act="edit">' + (st.edit ? 'Klaar met aanpassen' : 'Indeling aanpassen') + '</button></div><div class="nd-grid">' +
      o.map((id, i) => '<section class="nd-card" style="flex:' + FLEX[id] + ';order:' + i + '"><h3>' + TITLES[id] + '</h3>' + (st.edit ? '<div class="nd-ctl"><button data-act="mv" data-id="' + id + '" data-d="-1">\u2190</button><button data-act="mv" data-id="' + id + '" data-d="1">\u2192</button></div>' : '') + body(id) + '</section>').join('') + '</div>';
    view.appendChild(todoHost);
    if (!todoHost.firstChild && typeof loadPersonalTodos === 'function') loadPersonalTodos();
  }

  // --- acties ---
  const SQL_HINT = 'Eenmalig nodig in Supabase: voer noor-fase-1.sql uit (kolommen done_at en snooze_until).';
  async function act(el) {
    const a = el.dataset.act, id = el.dataset.id, k = el.dataset.k;
    try {
      if (a === 'done' && k === 'a') {
        if (typeof requireOwner === 'function' && !requireOwner()) return;
        await sbUpdate('project_steps', 'id=eq.' + id, { status: 'done', completed_date: new Date().toISOString(), reminder_pending: false });
        DATA.doneSteps.push(id); st.undo = { k: 'a', id };
      } else if (a === 'done' && (k === 'r' || k === 't')) {
        await sbUpdate('personal_todos', 'id=eq.' + id, { done_at: new Date().toISOString() });
        DATA.todos.find((t) => t.id === id).done_at = new Date().toISOString(); st.undo = { k: k === 't' ? 'a' : 'r', id, todo: k === 't' };
      } else if (a === 'later') {
        const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(7, 0, 0, 0);
        await sbUpdate('personal_todos', 'id=eq.' + id, { snooze_until: d.toISOString() });
        DATA.todos.find((t) => t.id === id).snooze_until = d.toISOString(); st.undo = { k: 'r', id, later: true };
      } else if (a === 'undo' && st.undo) {
        const u = st.undo;
        if (u.k === 'a' && !u.todo) { await sbUpdate('project_steps', 'id=eq.' + u.id, { status: 'pending', completed_date: null }); DATA.doneSteps = DATA.doneSteps.filter((x) => x !== u.id); }
        else { const patch = u.later ? { snooze_until: null } : { done_at: null }; await sbUpdate('personal_todos', 'id=eq.' + u.id, patch); const t = DATA.todos.find((x) => x.id === u.id); Object.assign(t, patch); }
        st.undo = null;
      } else if (a === 'back') { await sbUpdate('personal_todos', 'id=eq.' + id, { done_at: null }); DATA.todos.find((t) => t.id === id).done_at = null; }
      else if (a === 'more') st.more[k] = !st.more[k];
      else if (a === 'doneTog') st.doneOpen.r = !st.doneOpen.r;
      else if (a === 'kind') st.kind = el.dataset.v;
      else if (a === 'year') { st.year = Number(el.dataset.v); st.hid = {}; load(); return; }
      else if (a === 'mode') st.mode = el.dataset.v;
      else if (a === 'mprev') st.mi = Math.max(0, st.mi - 1);
      else if (a === 'mnext') st.mi = Math.min(11, st.mi + 1);
      else if (a === 'leg') { const h = st.hid[st.kind]; const n = el.dataset.n; const i = h.indexOf(n); if (i < 0) h.push(n); else h.splice(i, 1); }
      else if (a === 'goOkr') { const b = document.getElementById('navOkr'); if (b) b.click(); return; }
      else if (a === 'edit') st.edit = !st.edit;
      else if (a === 'mv') { const o = order(); const i = o.indexOf(id), j = i + Number(el.dataset.d); if (j >= 0 && j < o.length) { const t = o[i]; o[i] = o[j]; o[j] = t; localStorage.setItem(ORDER_KEY, JSON.stringify(o)); } }
      draw();
    } catch (e) {
      const m = String(e.message || e); alert(/done_at|snooze_until|column/i.test(m) ? SQL_HINT : 'Dat lukte niet: ' + m);
    }
  }
  view.addEventListener('click', (e) => { const el = e.target.closest('[data-act]'); if (el) act(el); });

  // startpagina: dashboard als er geen specifieke route is
  window.__noorStart = function () { history.replaceState({ view: 'dash' }, '', window.location.pathname + '?view=dash'); window.showDashboard(true); };
})();
