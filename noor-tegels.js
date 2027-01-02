/* Noor: cijfertegels met maandspecificatie per platform.
   Deel 1 (core) werkt overal, ook op de aparte cijferpagina (cijfers.html). Deel 2 hangt alleen in de Noor-app zelf. */
(function () {
  const NT = window.NoorTegels = window.NoorTegels || {};
  const MON = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
  const FULL = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
  const nf = new Intl.NumberFormat('nl-NL');
  const n = (v) => nf.format(v || 0);
  const esc = (x) => String(x == null ? '' : x).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sum = (a) => (a || []).reduce((t, v) => t + (v || 0), 0);
  const has = (a) => (a || []).some((v) => v != null);
  NT.esc = esc; NT.n = n; NT.MON = MON; NT.FULL = FULL; NT.sum = sum;

  const css = document.createElement('style'); css.id = 'noorTegelsCss';
  css.textContent = `
  .nt-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:10px}
  .nt-card{background:var(--panel,#1c1f25);border:1px solid var(--border,#2b2f38);border-radius:12px;padding:16px 18px;cursor:pointer;transition:border-color .15s;color:var(--text,#e8e6e0);text-align:left;font:inherit}
  .nt-card:hover{border-color:var(--text-faint,#565b66)}
  .nt-card.on{border-color:var(--accent,#5b8def)}
  .nt-head{display:flex;align-items:center;gap:10px;min-height:28px}
  .nt-logo{width:40px;height:40px;border-radius:8px;object-fit:cover;background:var(--panel-hover,#22262e);flex:none;display:flex;align-items:center;justify-content:center;font-weight:700;color:var(--text-dim,#8b8f99);font-size:15px}
  .nt-logo.lg{width:56px;height:56px;border-radius:10px;font-size:20px}
  .nt-logo.nt-brand{background:none;border-radius:0}
  .nt-logo.nt-brand,.nt-logo.lg.nt-brand{width:auto;max-width:100%;justify-content:flex-start}
  /* logo-bestanden zijn 56px hoog met vaste letterhoogte en basislijn */
  .nt-brand img,.live-show-logo-lg.nt-brand img{height:56px;width:auto;max-width:none;object-fit:contain}
  .live-show-logo-lg.nt-brand{width:auto;display:flex;align-items:center;justify-content:center}
  .live-show-logo-lg.nt-brand{background:none;border-radius:0;overflow:visible}
  .nt-brand img.nt-v-licht,[data-theme]:not([data-theme="dark"]) .nt-brand img.nt-v-donker{display:none}
  [data-theme]:not([data-theme="dark"]) .nt-brand img.nt-v-licht{display:block}
  .nt-name{font-weight:600;font-size:14px;line-height:1.25}
  .nt-big{font-size:26px;font-weight:700;margin:8px 0 6px;letter-spacing:-.01em}
  .nt-bar{display:flex;height:6px;border-radius:99px;overflow:hidden;background:var(--border,#2b2f38)}
  .nt-bar i{display:block;height:6px}
  .nt-lab{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:12px;color:var(--text-dim,#8b8f99);margin-top:6px}
  .nt-dl{background:#f2f0ea}.nt-yt{background:#ef4444}.nt-bb{background:#3b82f6}
  .nt-legend{display:flex;flex-wrap:wrap;gap:14px;font-size:12px;color:var(--text-dim,#8b8f99);margin:6px 0 10px}.nt-legend span{display:inline-flex;align-items:center;gap:6px}.nt-legend i{width:10px;height:10px;border-radius:50%;display:inline-block}
  .nt-note{font-size:12px;color:var(--text-dim,#8b8f99);margin:8px 0}
  .nt-years{display:inline-flex;gap:0;border:1px solid var(--border,#2b2f38);border-radius:8px;overflow:hidden;margin:0 0 4px}
  .nt-years button{background:none;border:0;color:var(--text-dim,#8b8f99);padding:6px 14px;cursor:pointer;font:inherit;font-size:13px;min-height:34px}
  .nt-years button.active{background:var(--panel-hover,#22262e);color:var(--text,#e8e6e0);font-weight:600}
  .nt-tabs{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:12px 0}
  .nt-tab{padding:12px 14px}
  .nt-tab .nt-big{font-size:21px;margin:4px 0 2px}
  .nt-tab .t{font-size:12px;color:var(--text-dim,#8b8f99);display:flex;align-items:center;gap:6px}
  .nt-tab .t i{width:8px;height:8px;border-radius:50%;display:inline-block}
  .nt-tbl{margin-top:8px}
  .nt-row{display:grid;align-items:center;gap:10px;padding:7px 2px;border-top:1px solid var(--border,#2b2f38);font-size:13px}
  .nt-row.h{border-top:0;color:var(--text-dim,#8b8f99);font-size:11px;text-transform:uppercase;letter-spacing:.05em}
  .nt-row .num{text-align:right;font-variant-numeric:tabular-nums}
  .nt-row .num.act{font-weight:700;color:var(--text,#e8e6e0)}
  .nt-row .num.na{color:var(--text-faint,#565b66)}
  .nt-fmt{display:flex;gap:12px;align-items:center;padding:10px 0;border-top:1px solid var(--border,#2b2f38);cursor:pointer}
  .nt-fmt:hover .nt-name{color:var(--accent,#5b8def)}
  .nt-fmt .bd{flex:1;min-width:0}
  .nt-h3{font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--text-dim,#8b8f99);margin:22px 0 4px}
  .nt-link{background:none;border:0;color:var(--accent,#5b8def);cursor:pointer;font:inherit;padding:0;text-decoration:underline}
  `;
  if (!document.getElementById('noorTegelsCss')) document.head.appendChild(css);

  // ---------- rekenwerk ----------
  // ISO-week naar maand (de donderdag van de week bepaalt de maand)
  NT.weekMonth = function (year, week) {
    const j4 = new Date(Date.UTC(year, 0, 4)); const dow = (j4.getUTCDay() + 6) % 7;
    const thu = new Date(Date.UTC(year, 0, 4 - dow + (week - 1) * 7 + 3));
    return thu.getUTCFullYear() < year ? 0 : thu.getUTCFullYear() > year ? 11 : thu.getUTCMonth();
  };
  NT.monthsFromWeeks = function (rows, year) {
    const o = { dl: Array(12).fill(null), yt: Array(12).fill(null), bb: Array(12).fill(null) };
    (rows || []).filter((r) => r.year == null || r.year === year).forEach((r) => {
      const m = NT.weekMonth(year, r.week_number || 1);
      [['dl', 'downloads'], ['yt', 'youtube_views'], ['bb', 'bb_views']].forEach(([k, f]) => { if (r[f] != null) o[k][m] = (o[k][m] || 0) + Number(r[f]); });
    });
    return o;
  };
  NT.monthsFromVideo = function (rows, year) {
    const o = { yt: Array(12).fill(null), bb: Array(12).fill(null) };
    (rows || []).filter((r) => r.year === year).forEach((r) => { o.yt[r.month - 1] = r.yt_views == null ? null : Number(r.yt_views); o.bb[r.month - 1] = r.bbw_views == null ? null : Number(r.bbw_views); });
    return o;
  };
  NT.initials = (name) => String(name || '?').replace(/[^\p{L}\p{N} ]/gu, '').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';

  // Logo: eigen afbeelding, anders de podcast-artwork van iTunes (zoals in Noor), anders initialen
  const artCache = {};
  // Vaste titellogo's voor video: transparant, een lichte en een donkere versie
  const BRANDS = { 'Beleggers Belangen': 'beleggers', 'EW': 'ew', 'Fiets': 'fiets', 'Flow': 'flow', 'Formule 1': 'formule1', 'Happinez': 'happinez', 'Helden': 'helden', 'Landleven': 'landleven', 'Plus': 'plus', 'Psych': 'psychologie', 'Roots': 'roots', 'Truckstar': 'truckstar', 'YbH': 'yoga' };
  NT.brandImgs = function (brand) {
    const k = BRANDS[brand]; if (!k) return '';
    return ['donker', 'licht'].map((v) => '<img class="nt-v-' + v + '" src="icons/logos/' + k + '-' + v + '.png?v=4" alt="' + esc(brand) + '" title="' + esc(brand) + '">').join('');
  };
  // Staat het titellogo er, dan is de naam ernaast overbodig
  NT.hasBrand = (brand, url) => !url && !!BRANDS[brand];
  NT.logoHtml = function (name, url, big, brand) {
    const cls = 'nt-logo' + (big ? ' lg' : '');
    if (!url && brand && BRANDS[brand]) return '<div class="nt-logo lg nt-brand">' + NT.brandImgs(brand) + '</div>';
    return url ? '<img class="' + cls + '" src="' + esc(url) + '" alt="">' : '<div class="' + cls + '" data-art="' + esc(name) + '">' + esc(NT.initials(name)) + '</div>';
  };
  NT.fillArt = function (root) {
    (root || document).querySelectorAll('[data-art]').forEach((el) => {
      const name = el.getAttribute('data-art'); el.removeAttribute('data-art');
      const put = (u) => { if (u && el.isConnected) { el.innerHTML = '<img src="' + esc(u) + '" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:inherit">'; } };
      if (name in artCache) { artCache[name].then(put); return; }
      artCache[name] = fetch('https://itunes.apple.com/search?term=' + encodeURIComponent(name) + '&media=podcast&limit=1').then((r) => r.json()).then((d) => d.results && d.results[0] ? (d.results[0].artworkUrl100 || d.results[0].artworkUrl600) : null).catch(() => null);
      artCache[name].then(put);
    });
  };

  // Vaste kleur per platform, overal hetzelfde
  NT.legend = function (kinds) {
    const d = { dl: ['Audio (downloads)', 'dl'], yt: ['YouTube', 'yt'], bb: ['Blue Billywig', 'bb'] };
    return '<div class="nt-legend">' + (kinds || ['dl', 'yt', 'bb']).map((k) => '<span><i class="nt-' + d[k][1] + '"></i>' + d[k][0] + '</span>').join('') + '</div>';
  };

  // ---------- tegel (overzicht) ----------
  // o: {name, logo (url|null), showLogo, total, parts:[{c:'dl'|'yt'|'bb', label, v}], open}
  NT.card = function (o) {
    const tot = sum(o.parts.map((p) => p.v)) || 1;
    return '<div class="nt-card" data-go="' + esc(o.open) + '" data-name="' + esc(o.name.toLowerCase()) + '">' +
      '<div class="nt-head">' + (o.showLogo ? NT.logoHtml(o.name, o.logo, false, o.brand) : '') + (o.showLogo && NT.hasBrand(o.brand, o.logo) ? '' : '<div class="nt-name">' + esc(o.name) + '</div>') + '</div>' +
      '<div class="nt-big">' + n(o.total) + '</div>' +
      '<div class="nt-bar">' + o.parts.filter((p) => p.v > 0).map((p) => '<i class="nt-' + p.c + '" style="width:' + (p.v / tot * 100) + '%"></i>').join('') + '</div>' +
      '<div class="nt-lab">' + o.parts.filter((p) => !o.hideZero || p.v > 0).map((p) => '<span>' + esc(p.label) + ' ' + n(p.v) + (o.pct ? ' (' + Math.round(p.v / tot * 100) + '%)' : '') + '</span>').join('') + '</div></div>';
  };

  // ---------- lijngrafiek per maand (videotitels) ----------
  NT.monthLine = function (m) {
    const total = m.yt.map((v, i) => (v == null && m.bb[i] == null ? null : (v || 0) + (m.bb[i] || 0)));
    return NT.lineChart(MON, [['Totaal', total, 'var(--text,#e8e6e0)', 3], ['YouTube', m.yt, '#ef4444', 1.8], ['Blue Billywig', m.bb, '#3b82f6', 1.8]], 'Views per maand');
  };
  // Per week (podcasts): audio, YouTube, Blue Billywig en het totaal
  NT.weekData = function (rows, year) {
    const r = (rows || []).filter((x) => x.year === year).sort((a, b) => a.week_number - b.week_number);
    if (!r.length) return null;
    const last = r[r.length - 1].week_number, by = {}; r.forEach((x) => { by[x.week_number] = x; });
    const labels = [], dl = [], yt = [], bb = [], total = [];
    for (let w = 1; w <= last; w++) {
      const x = by[w] || {}, v = [x.downloads, x.youtube_views, x.bb_views].map((a) => (a == null ? null : Number(a)));
      labels.push('wk ' + w); dl.push(v[0]); yt.push(v[1]); bb.push(v[2]); total.push(v.every((a) => a == null) ? null : sum(v));
    }
    return { labels, dl, yt, bb, total };
  };
  NT.weekLine = function (rows, year) {
    const d = NT.weekData(rows, year); if (!d) return '';
    return NT.lineChart(d.labels, [['Totaal', d.total, 'var(--text,#e8e6e0)', 3], ['Audio', d.dl, '#a8a49a', 1.8], ['YouTube', d.yt, '#ef4444', 1.8], ['Blue Billywig', d.bb, '#3b82f6', 1.8]], 'Cijfers per week');
  };
  NT.weekTable = function (rows, year) {
    const d = NT.weekData(rows, year); if (!d) return '';
    const grid = 'grid-template-columns:minmax(60px,1fr) repeat(4,minmax(62px,auto))';
    const cell = (v) => '<span class="num' + (v == null ? ' na' : '') + '">' + (v == null ? '\u2013' : n(v)) + '</span>';
    const body = d.labels.map((l, i) => (d.total[i] == null ? '' : '<div class="nt-row" style="' + grid + '"><span>' + l + '</span>' + cell(d.dl[i]) + cell(d.yt[i]) + cell(d.bb[i]) + cell(d.total[i]) + '</div>')).reverse().join('');
    return '<div class="nt-h3">Weekcijfers ' + year + '</div><div class="nt-tbl"><div class="nt-row h" style="' + grid + '"><span></span><span class="num">Audio</span><span class="num">YouTube</span><span class="num">Billywig</span><span class="num">Totaal</span></div>' + body + '</div>';
  };
  NT.lineChart = function (labels, series, aria) {
    const total = series[0][1];
    const max = Math.max(0, ...total.map((v) => v || 0)); if (!max) return '';
    const p = Math.pow(10, Math.floor(Math.log10(max))); const top = [1, 2, 2.5, 5, 10].map((f) => f * p).find((v) => v >= max);
    const W = 800, H = 250, L = 52, R = 12, T = 12, B = 26;
    const len = labels.length, step = Math.ceil(len / 13), x = (i) => L + i * (W - L - R) / Math.max(1, len - 1), y = (v) => T + (H - T - B) * (1 - v / top);
    const short = (v) => v >= 1e6 ? (v / 1e6).toLocaleString('nl-NL') + ' mln' : v >= 1e3 ? (v / 1e3).toLocaleString('nl-NL') + 'K' : String(v);
    const txt = 'fill="var(--text-dim,#8b8f99)" font-size="11"';
    const grid = [0, .25, .5, .75, 1].map((f) => '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(top * f) + '" y2="' + y(top * f) + '" stroke="var(--border,#2b2f38)"/><text x="' + (L - 8) + '" y="' + (y(top * f) + 4) + '" text-anchor="end" ' + txt + '>' + short(top * f) + '</text>').join('');
    const axis = labels.map((mm, i) => (i % step ? '' : '<text x="' + x(i) + '" y="' + (H - 6) + '" text-anchor="middle" ' + txt + '>' + mm + '</text>')).join('');
    const lines = series.map(([label, vals, color, w]) => {
      let d = '', pen = false;
      vals.forEach((v, i) => { if (v == null) { pen = false; return; } d += (pen ? 'L' : 'M') + x(i) + ' ' + y(v); pen = true; });
      const dots = vals.map((v, i) => v == null ? '' : '<circle cx="' + x(i) + '" cy="' + y(v) + '" r="' + (len > 20 ? 2 : 3) + '" fill="' + color + '"><title>' + label + ' ' + labels[i] + ': ' + n(v) + '</title></circle>').join('');
      return '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="' + w + '" stroke-linejoin="round"/>' + dots;
    }).join('');
    const legend = '<div class="nt-legend">' + series.map(([label, , color]) => '<span><i style="background:' + color + '"></i>' + label + '</span>').join('') + '</div>';
    return '<div style="margin:10px 0 14px">' + legend + '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;height:auto;display:block" role="img" aria-label="' + aria + '">' + grid + axis + lines + '</svg></div>';
  };

  // ---------- detail: tegels als tabs + maandspecificatie ----------
  // cfg: {kind:'pod'|'vid', year, years:[..], getMonths(year)->{dl?,yt,bb}, extra(year)->html, onGo(value)}
  NT.mountDetail = function (el, cfg) {
    // zonder vast jaar: het laatste jaar waarin al cijfers staan
    const dataYear = () => { const ys = cfg.years.slice().reverse().filter((y) => { const m = cfg.getMonths(y); return Object.keys(m).some((k) => has(m[k])); }); return ys[0] || cfg.years[Math.min(1, cfg.years.length - 1)]; };
    const st = { year: cfg.year || dataYear(), active: cfg.kind === 'vid' ? 'all' : 'dl' };
    const defs = cfg.kind === 'vid'
      ? [['all', 'Totaal video', ''], ['yt', 'YouTube', 'yt'], ['bb', 'Blue Billywig', 'bb']]
      : [['dl', 'Audio (downloads)', 'dl'], ['yt', 'YouTube', 'yt'], ['bb', 'Blue Billywig', 'bb']];
    function render() {
      const m = cfg.getMonths(st.year); const vid = cfg.kind === 'vid';
      const val = (k, i) => k === 'all' ? (m.yt[i] == null && m.bb[i] == null ? null : (m.yt[i] || 0) + (m.bb[i] || 0)) : m[k][i];
      const tot = (k) => k === 'all' ? sum(m.yt) + sum(m.bb) : sum(m[k]);
      const any = (k) => k === 'all' ? has(m.yt) || has(m.bb) : has(m[k]);
      const grand = tot('all');
      const tabs = defs.map(([k, label, c]) => {
        const pct = vid && k !== 'all' && grand ? ' \u00b7 ' + Math.round(tot(k) / grand * 100) + '%' : '';
        return '<div class="nt-card nt-tab' + (st.active === k ? ' on' : '') + '" data-tab="' + k + '"><div class="t">' + (c ? '<i class="nt-' + c + '"></i>' : '') + esc(label) + pct + '</div><div class="nt-big">' + (any(k) ? n(tot(k)) : '\u2013') + '</div></div>';
      }).join('');
      const cols = vid ? [['yt', 'YouTube'], ['bb', 'Blue Billywig'], ['all', 'Totaal']] : [['dl', 'Audio'], ['yt', 'YouTube'], ['bb', 'Blue Billywig']];
      const grid = 'grid-template-columns:44px minmax(50px,1fr) repeat(' + cols.length + ',minmax(72px,auto))';
      const act = st.active; const mx = Math.max(1, ...MON.map((_, i) => val(act, i) || 0));
      const rows = MON.map((mm, i) => {
        const a = val(act, i); const w = a ? Math.max(1.5, a / mx * 100) : 0;
        let bar;
        if (act === 'all') bar = '<i class="nt-yt" style="width:' + ((m.yt[i] || 0) / mx * 100) + '%"></i><i class="nt-bb" style="width:' + ((m.bb[i] || 0) / mx * 100) + '%"></i>';
        else bar = '<i class="nt-' + act + '" style="width:' + w + '%"></i>';
        const empty = cols.every(([k]) => val(k, i) == null);
        return '<div class="nt-row" style="' + grid + '"><span>' + mm + '</span><div class="nt-bar" style="background:transparent">' + (empty ? '' : bar) + '</div>' +
          cols.map(([k]) => { const v = val(k, i); return '<span class="num' + (k === act ? ' act' : '') + (v == null ? ' na' : '') + '">' + (v == null ? '\u2013' : n(v)) + '</span>'; }).join('') + '</div>';
      }).join('');
      const head = '<div class="nt-row h" style="' + grid + '"><span></span><span></span>' + cols.map(([, l]) => '<span class="num">' + esc(l) + '</span>').join('') + '</div>';
      const foot = '<div class="nt-row" style="' + grid + ';font-weight:700"><span>Totaal</span><span></span>' + cols.map(([k]) => '<span class="num">' + (any(k) ? n(tot(k)) : '\u2013') + '</span>').join('') + '</div>';
      const yrs = cfg.years.length > 1 ? '<div class="nt-years">' + cfg.years.map((y) => '<button type="button" data-year="' + y + '" class="' + (y === st.year ? 'active' : '') + '">' + y + '</button>').join('') + '</div>' : '';
      const note = vid && st.year === 2026 && m.bb[11] == null ? '<div class="nt-note">Blue Billywig van december volgt nog, dit is dus een ondergrens.</div>' : '';
      el.innerHTML = yrs + (cfg.line ? (vid ? NT.monthLine(m) : NT.weekLine(cfg.rows, st.year)) : '') + '<div class="nt-tabs">' + tabs + '</div>' + note + '<div class="nt-tbl">' + head + rows + foot + '</div>' + (cfg.extra ? cfg.extra(st.year) : '');
      if (NT.fillArt) NT.fillArt(el);
    }
    el.onclick = (e) => {
      const y = e.target.closest('[data-year]'); if (y) { st.year = Number(y.dataset.year); render(); return; }
      const t = e.target.closest('[data-tab]'); if (t) { st.active = t.dataset.tab; render(); return; }
      const g = e.target.closest('[data-go]'); if (g && cfg.onGo) cfg.onGo(g.dataset.go);
    };
    render(); return { render, state: st };
  };

  // Formats binnen een videotitel, met hun aandeel in alle YouTube-views van de titel
  // items: [{id, name, logo, yt, bb}], ytTotal: YouTube-totaal van de titel in dat jaar
  NT.formatsHtml = function (items, ytTotal) {
    if (!items.length) return '';
    const rows = items.slice().sort((a, b) => (b.yt || 0) - (a.yt || 0)).map((f) => {
      const share = ytTotal > 0 && f.yt != null ? f.yt / ytTotal * 100 : null;
      const txt = f.yt == null && f.bb == null ? 'Nog geen video- of YouTube-cijfers voor dit jaar'
        : (f.yt != null ? 'YouTube ' + n(f.yt) + (share != null ? ' \u00b7 <b>' + (share < 1 && share > 0 ? '<1' : Math.round(share)) + '%</b> van alle YouTube-views van deze titel' : '') : '') + (f.bb != null ? (f.yt != null ? ' \u00b7 ' : '') + 'Blue Billywig ' + n(f.bb) : '');
      return '<div class="nt-fmt" data-go="show:' + esc(f.id) + '">' + NT.logoHtml(f.name, f.logo) + '<div class="bd"><div class="nt-name">' + esc(f.name) + '</div><div class="nt-lab" style="justify-content:flex-start;margin:3px 0 5px">' + txt + '</div>' +
        '<div class="nt-bar"><i class="nt-yt" style="width:' + Math.min(100, share || 0) + '%"></i></div></div></div>';
    }).join('');
    return '<div class="nt-h3">Formats binnen deze titel</div><div class="nt-note" style="margin-top:2px">Aandeel op basis van YouTube, want dat totaal is het hele kanaal. Het Blue Billywig-totaal van de titel komt uit een andere bron, daarom staan de Blue Billywig-cijfers van een format er los naast.</div>' + rows;
  };

  // ======================= Deel 2: alleen in de Noor-app =======================
  if (typeof window.openShow !== 'function' || typeof sbSelect !== 'function') return;
  const inApp = (id) => 'openShow(\'' + id + '\')';
  async function mountShow(showId) {
    const host = document.getElementById('showTabContent_stats_' + showId); if (!host || document.getElementById('noorTegels_' + showId)) return;
    const show = (await sbSelect('live_shows', 'id=eq.' + showId + '&select=*'))[0]; if (!show || document.getElementById('noorTegels_' + showId)) return;
    const brand = show.video_brand; const isVideoTitle = show.audio_type === 'video' && brand;
    const panel = document.createElement('div'); panel.id = 'noorTegels_' + showId; panel.style.cssText = 'margin:4px 0 18px';
    const head = '<div class="nt-head" style="margin:0 0 6px">' + NT.logoHtml(show.name, show.logo_url, true, isVideoTitle ? brand : null) + '<div>' + (isVideoTitle && NT.hasBrand(brand, show.logo_url) ? '' : '<div class="nt-name" style="font-size:16px">' + esc(show.name) + '</div>') + '<div class="nt-note" style="margin:2px 0 0">' + (isVideoTitle ? 'Alle video van deze titel. YouTube is het totaal van het kanaal, podcasts inbegrepen.' : 'Downloads uit Springcast of Omny, YouTube-views van de podcast en Blue Billywig apart.') + '</div></div></div>';
    const body = document.createElement('div'); panel.innerHTML = head; panel.appendChild(body);
    // Eerst de lijngrafiek, daarna de cijfertegels met maandbalkjes. Videotitels hebben geen lijngrafiek.
    const chart = isVideoTitle ? null : document.getElementById('showChartWrap_' + showId);
    if (chart) { chart.after(panel); panel.style.marginTop = '22px'; panel.firstChild.querySelectorAll('.nt-logo, .nt-name').forEach((x) => x.remove()); }
    else host.insertBefore(panel, host.firstChild);
    const go = (v) => { if (v.indexOf('show:') === 0) openShow(v.slice(5)); };
    if (isVideoTitle) {
      const tabBtn = document.getElementById('showTabBtn_stats_' + showId); if (tabBtn) tabBtn.textContent = 'Cijfers';
      Array.from(host.children).forEach((c) => { if (c !== panel) c.style.display = 'none'; });
      const enc = encodeURIComponent(brand);
      const [vrows, fmts] = await Promise.all([
        sbSelect('video_stats', 'brand=eq.' + enc + '&select=*').catch(() => []),
        sbSelect('live_shows', 'video_brand=eq.' + enc + '&audio_type=neq.video&select=id,name,logo_url')
      ]);
      const fst = fmts.length ? await sbSelect('show_stats', 'show_id=in.(' + fmts.map((f) => f.id).join(',') + ')&select=show_id,year,week_number,downloads,youtube_views,bb_views') : [];
      NT.mountDetail(body, {
        kind: 'vid', years: [2026, 2027], line: true,
        getMonths: (y) => NT.monthsFromVideo(vrows, y),
        extra: (y) => {
          const ytTotal = sum(NT.monthsFromVideo(vrows, y).yt);
          const items = fmts.map((f) => { const m = NT.monthsFromWeeks(fst.filter((r) => r.show_id === f.id), y); return { id: f.id, name: f.name, logo: f.logo_url, yt: has(m.yt) ? sum(m.yt) : null, bb: has(m.bb) ? sum(m.bb) : null }; });
          return NT.formatsHtml(items, ytTotal);
        },
        onGo: go
      });
    } else {
      const rows = window.__showStatsCache && window.__showStatsCache[showId] || await sbSelect('show_stats', 'show_id=eq.' + showId + '&select=*');
      NT.mountDetail(body, {
        kind: 'pod', years: [2025, 2026, 2027],
        getMonths: (y) => NT.monthsFromWeeks(rows, y),
        extra: () => '', onGo: go
      });
      if (brand) {
        const vt = (await sbSelect('live_shows', 'video_brand=eq.' + encodeURIComponent(brand) + '&audio_type=eq.video&select=id,name'))[0];
        if (vt) { const a = document.createElement('div'); a.className = 'nt-note'; a.innerHTML = 'Valt onder de titel <button type="button" class="nt-link" data-go="show:' + esc(vt.id) + '">' + esc(vt.name) + '</button>'; a.onclick = (e) => { const g = e.target.closest('[data-go]'); if (g) go(g.dataset.go); }; panel.insertBefore(a, body); }
      }
    }
    NT.fillArt(panel);
  }
  const o = window.openShow;
  window.openShow = async function () { const r = await o.apply(this, arguments); try { await mountShow(arguments[0]); } catch (e) { console.warn('noor-tegels', e); } return r; };
  // Directe link (?show=...): de app kan de pagina al openen voordat dit bestand geladen is
  const direct = new URLSearchParams(location.search).get('show');
  if (direct) {
    let tries = 0;
    const t = setInterval(() => {
      if (document.getElementById('showChartWrap_' + direct)) { clearInterval(t); mountShow(direct).catch((e) => console.warn('noor-tegels', e)); }
      else if (++tries > 40) clearInterval(t);
    }, 250);
  }
})();
