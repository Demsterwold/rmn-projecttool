/* Noor: Cijfers met tabs Podcasts en Video. Podcasts = downloads + YouTube, Video = Blue Billywig. Per titel aan/uit blijft werken. */
(function () {
  const KEY = '__noorKind';
  const kind = () => window[KEY] || 'pod';
  const MONTHS = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
  const monthly = () => kind() === 'vid' && cmpYear() === 2026;
  window.__noorLabel = function (w) { return monthly() ? MONTHS[w - 1] : 'wk ' + w; };
  let VIDEO = null, loading = false;
  async function ensureVideo() {
    if (VIDEO || loading || typeof sbSelect !== 'function') return; loading = true;
    try {
      const V = typeof window.__noorVideoStats === 'function' ? await window.__noorVideoStats(2026) : null;
      if (V) VIDEO = Object.keys(V.by).map((k) => ({ brand: k, bbw: V.by[k].bbw, yt: V.by[k].yt }));
      else { const r = await sbSelect('okr_snapshots', 'select=video&order=uploaded_at.desc&limit=1'); VIDEO = (r[0] && r[0].video) || []; }
    } catch (e) { VIDEO = []; }
    loading = false; try { window.refreshComparisonChart(); } catch (e) {}
  }
  const isVid = (s) => s.audio_type === 'video';
  function view() {
    const k = kind();
    if (k === 'vid' && monthly()) {
      // Video 2026: maandcijfers uit het OKR-document
      if (!VIDEO) return { shows: [], stats: [] };
      const shows = [], stats = [];
      VIDEO.forEach((b) => {
        let any = false; const rows = [];
        b.bbw.forEach((v, i) => { const t = (v || 0) + (b.yt[i] || 0); if (v != null || b.yt[i] != null) { rows.push({ show_id: b.brand, week_number: i + 1, downloads: 0, youtube_views: 0, bb_views: t }); if (t > 0) any = true; } });
        if (any) { shows.push({ id: b.brand, name: b.brand }); stats.push.apply(stats, rows); }
      });
      return { shows, stats };
    }
    const shows = window.__comparisonShows || [], stats = window.__comparisonStats || [];
    const has = (id, f) => stats.some((s) => s.show_id === id && (s[f] || 0) > 0);
    const keep = shows.filter((s) => isVid(s) === (k === 'vid') && (k === 'vid' ? (has(s.id, 'youtube_views') || has(s.id, 'bb_views')) : (has(s.id, 'downloads') || has(s.id, 'youtube_views'))));
    const ids = new Set(keep.map((s) => s.id));
    const st = stats.filter((s) => ids.has(s.show_id)).map((s) => k === 'vid' ? Object.assign({}, s, { downloads: 0 }) : Object.assign({}, s, { bb_views: 0 }));
    return { shows: keep, stats: st };
  }
  // Tegels: bij Podcasts de podcasttegels, bij Video de videotegels
  function applyTiles() {
    const shows = window.__comparisonShows || [], vid = kind() === 'vid'; let shown = 0;
    shows.forEach((s) => { const el = document.getElementById('logo_' + s.id); const tile = el && el.closest('.live-show-tile'); if (!tile) return; const ok = isVid(s) === vid; tile.style.display = ok ? '' : 'none'; if (ok) shown++; });
    const grid = document.querySelector('.live-shows-grid');
    if (grid) { let h = document.getElementById('noorTileHint'); if (!shown) { if (!h) { h = document.createElement('div'); h.id = 'noorTileHint'; h.className = 'state-msg'; grid.appendChild(h); } h.textContent = vid ? 'Nog geen videoformats. Voeg er hieronder een toe.' : 'Nog geen podcasts.'; } else if (h) h.remove(); }
    const inp = document.getElementById('newShowName'); if (inp) inp.placeholder = vid ? '+ videoformat toevoegen' : '+ podcast toevoegen';
    const h3 = document.querySelector('#liveShowsView .cmp-head h3'); if (h3) h3.textContent = (vid ? 'Vergelijk videoformats (' : 'Vergelijk lopende podcasts (') + cmpYear() + ')';
  }
  // Videotegels per titel: totaal 2026 met verdeling YouTube en Blue Billywig, klik voor de maanden
  const fmt = new Intl.NumberFormat('nl-NL'), FULL = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
  const openTile = {};
  const escH = (x) => String(x == null ? '' : x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function vidTiles() {
    let box = document.getElementById('noorVidTiles'); const grid = document.querySelector('.live-shows-grid');
    const on = kind() === 'vid' && monthly() && VIDEO && VIDEO.length;
    if (!on) { if (box) box.remove(); return; }
    if (!box) { box = document.createElement('div'); box.id = 'noorVidTiles'; if (grid && grid.parentNode) grid.parentNode.insertBefore(box, grid); else return; }
    const sum = (a) => (a || []).reduce((t, v) => t + (v || 0), 0);
    const tiles = VIDEO.map((b) => ({ b, yt: sum(b.yt), bbw: sum(b.bbw) })).filter((t) => t.yt + t.bbw > 0).sort((x, y) => (y.yt + y.bbw) - (x.yt + x.bbw));
    box.innerHTML = '<div class="nd-s" style="margin:12px 0 6px">Video per titel, 2026. YouTube is het totaal van het kanaal (podcasts inbegrepen), Blue Billywig komt uit de OKR-Excel. Blue Billywig van december volgt.</div><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:10px">' + tiles.map((t) => {
      const tot = t.yt + t.bbw, py = Math.round(t.yt / tot * 100), open = openTile[t.b.brand];
      const months = open ? '<div style="margin-top:8px;font-size:12px">' + FULL.map((m, i) => { const y = t.b.yt[i], w = t.b.bbw[i]; return (y == null && w == null) ? '' : '<div style="display:flex;justify-content:space-between;gap:8px"><span>' + m + '</span><span>' + fmt.format(y || 0) + ' YT \u00b7 ' + (w == null ? '\u2013' : fmt.format(w)) + ' BBW</span></div>'; }).join('') + '</div>' : '';
      return '<div class="nd-card" data-vt="' + escH(t.b.brand) + '" style="cursor:pointer"><b>' + escH(t.b.brand) + '</b><div class="okr-big" style="font-size:22px">' + fmt.format(tot) + '</div><div style="height:6px;border-radius:99px;background:var(--orange,#F97316);overflow:hidden;margin:6px 0"><div style="height:6px;width:' + py + '%;background:var(--accent,#888)"></div></div><div class="nd-s" style="display:flex;justify-content:space-between"><span>YouTube ' + fmt.format(t.yt) + ' (' + py + '%)</span><span>BBW ' + fmt.format(t.bbw) + '</span></div>' + months + '</div>';
    }).join('') + '</div>';
    box.onclick = (e) => { const c = e.target.closest('[data-vt]'); if (!c) return; const k = c.dataset.vt; openTile[k] = !openTile[k]; vidTiles(); };
  }
  function withView(fn) {
    const o = { s: window.__comparisonShows, t: window.__comparisonStats }; const v = view();
    window.__comparisonShows = v.shows; window.__comparisonStats = v.stats;
    try { return fn(); } finally { window.__comparisonShows = o.s; window.__comparisonStats = o.t; }
  }
  function patch() {
    if (typeof compareControlsHtml !== 'function' || window.__noorCijfersPatched) return; window.__noorCijfersPatched = true;
    const c0 = compareControlsHtml, r0 = refreshComparisonChart;
    window.compareControlsHtml = function () {
      const tabs = '<div class="type-toggle cmp-mode-toggle" style="margin-bottom:10px"><button type="button" class="' + (kind() === 'pod' ? 'active' : '') + '" onclick="__noorSetKind(\'pod\')">Podcasts</button><button type="button" class="' + (kind() === 'vid' ? 'active' : '') + '" onclick="__noorSetKind(\'vid\')">Video</button></div>';
      const cur = Math.max(2026, new Date().getFullYear()); const ys = []; for (let y = 2025; y <= cur; y++) ys.push(y);
      const yr = '<div class="type-toggle cmp-mode-toggle" style="margin:0 0 10px 8px;display:inline-flex">' + ys.map((y) => '<button type="button" class="' + (cmpYear() === y ? 'active' : '') + '" onclick="__noorSetYear(' + y + ')">' + y + '</button>').join('') + '</div>';
      if (monthly()) cmpState().mode = 'year';
      let inner = withView(c0); if (monthly()) inner = inner.replace(/<div class="cmp-top-row">[\s\S]*?<\/div>\s*<\/div>/, '');
      return '<div style="display:flex;flex-wrap:wrap;align-items:flex-start">' + tabs.replace('margin-bottom:10px', 'margin-bottom:10px;display:inline-flex') + yr + '</div>' + inner;
    };
    window.refreshComparisonChart = function () { if (kind() === 'vid') ensureVideo(); withView(r0); applyTiles(); vidTiles(); const w = document.getElementById('comparisonChartWrap'); if (w && kind() === 'vid' && !monthly() && w.querySelector('.state-msg')) w.querySelector('.state-msg').textContent = 'Nog geen weekcijfers voor video in dit jaar. Voeg hieronder een videoformat toe en vul de weekcijfers in.'; };
    window.__noorSetYear = function (y) { window.__noorYear = y; const st = cmpState(); st.monthKey = null; st.hidden = []; loadLiveShows(); };
    window.__noorSetKind = function (k) { window[KEY] = k; window.refreshComparisonChart(); };

    window.addLiveShow = async function () {
      if (!requireOwner()) return; const input = document.getElementById('newShowName'); const name = input.value.trim(); if (!name) return;
      const showId = uid('show'); const f = document.getElementById('newShowLogoFile'); let logoUrl = null;
      if (f && f.files && f.files[0]) { try { logoUrl = await uploadShowLogo(showId, f.files[0]); } catch (err) { alert('Logo uploaden mislukt, het wordt zonder eigen logo aangemaakt: ' + err.message); } }
      await sbInsert('live_shows', [{ id: showId, name, logo_url: logoUrl, audio_type: kind() === 'vid' ? 'video' : 'audio' }]);
      loadLiveShows();
    };
    window.deleteLiveShow = async function (id) {
      if (!requireOwner()) return; const s = (window.__comparisonShows || []).find((x) => x.id === id);
      if (!confirm('"' + (s ? s.name : 'Deze titel') + '" en alle bijbehorende weekcijfers verwijderen? Dit kan niet ongedaan worden gemaakt.')) return;
      await sbDelete('live_shows', 'id=eq.' + id); loadLiveShows();
    };
    const l0 = window.loadLiveShows;
    if (typeof l0 === 'function') window.loadLiveShows = async function () { const r = await l0.apply(this, arguments); try { window.refreshComparisonChart(); } catch (e) {} return r; };
  }
  patch();
})();
