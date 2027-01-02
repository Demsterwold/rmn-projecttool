/* Noor: Cijfers met tabs Podcasts en Video. Podcasts = downloads + YouTube, Video = Blue Billywig. Per titel aan/uit blijft werken. */
(function () {
  // Vangnet: een oude, gecachete index.html laadt noor-tegels.js niet. Dan laden we het hier alsnog.
  if (!window.NoorTegels && !window.__noorTegelsLoading) {
    window.__noorTegelsLoading = true;
    const sc = document.createElement('script'); sc.src = 'noor-tegels.js?v=47';
    sc.onload = () => { try { window.refreshComparisonChart && window.refreshComparisonChart(); } catch (e) {} };
    document.head.appendChild(sc);
  }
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
  // Overzichtstegels: bij Video per titel (YouTube en Blue Billywig), bij Podcasts per podcast met logo. Klik opent de projectpagina.
  const fmt = new Intl.NumberFormat('nl-NL');
  const escH = (x) => String(x == null ? '' : x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const sum = (a) => (a || []).reduce((t, v) => t + (v || 0), 0);
  function manageGrid() {
    const grid = document.querySelector('.live-shows-grid'); if (!grid || (grid.parentNode && grid.parentNode.id === 'noorManage')) return;
    const d = document.createElement('details'); d.id = 'noorManage'; d.style.margin = '14px 0';
    d.innerHTML = '<summary style="cursor:pointer;color:var(--text-dim);font-size:13px;padding:6px 0">Titels beheren (logo wijzigen, verwijderen)</summary>';
    grid.parentNode.insertBefore(d, grid); d.appendChild(grid);
  }
  function tiles() {
    let box = document.getElementById('noorVidTiles'); const grid = document.querySelector('.live-shows-grid'); const NT = window.NoorTegels;
    const vid = kind() === 'vid';
    const on = NT && grid && (vid ? (monthly() && VIDEO && VIDEO.length) : true);
    if (!on) { if (box) box.remove(); return; }
    manageGrid();
    const wrap = document.getElementById('noorManage');
    if (!box) { box = document.createElement('div'); box.id = 'noorVidTiles'; wrap.parentNode.insertBefore(box, wrap); }
    const shows = window.__comparisonShows || []; let items;
    if (vid) {
      items = VIDEO.map((b) => {
        const yt = sum(b.yt), bbw = sum(b.bbw), sh = shows.find((s) => isVid(s) && s.video_brand === b.brand);
        return { name: b.brand, brand: b.brand, showLogo: true, logo: sh && sh.logo_url, total: yt + bbw, parts: [{ c: 'yt', label: 'YouTube', v: yt }, { c: 'bb', label: 'BBW', v: bbw }], pct: true, open: sh ? 'show:' + sh.id : '' };
      }).filter((t) => t.total > 0);
    } else {
      const st = window.__comparisonStats || [];
      items = shows.filter((s) => !isVid(s)).map((s) => {
        const r = st.filter((x) => x.show_id === s.id), dl = sum(r.map((x) => x.downloads)), yt = sum(r.map((x) => x.youtube_views)), bb = sum(r.map((x) => x.bb_views));
        return { name: s.name, logo: s.logo_url, showLogo: true, hideZero: true, total: dl, parts: [{ c: 'dl', label: 'Audio', v: dl }, { c: 'yt', label: 'YouTube', v: yt }, { c: 'bb', label: 'BBW', v: bb }], open: 'show:' + s.id };
      }).filter((t) => t.parts.some((p) => p.v > 0));
    }
    items.sort((x, y) => y.total - x.total);
    const note = vid ? 'Video per titel, 2026. YouTube is het totaal van het kanaal (podcasts inbegrepen), Blue Billywig komt uit de OKR-Excel. Klik op een titel voor de maanden per platform en de formats erbinnen.'
      : 'Podcasts, ' + cmpYear() + '. Downloads uit Springcast of Omny, YouTube en Blue Billywig apart. Klik op een podcast voor de weken en maanden per platform.';
    box.innerHTML = '<div class="nd-s" style="margin:12px 0 4px">' + note + '</div>' + NT.legend(vid ? ['yt', 'bb'] : ['dl', 'yt', 'bb']) + '<div class="nt-grid">' + items.map((t) => NT.card(t)).join('') + '</div>';
    NT.fillArt(box);
    box.onclick = (e) => { const c = e.target.closest('[data-go]'); if (!c || !c.dataset.go) return; if (c.dataset.go.indexOf('show:') === 0) openShow(c.dataset.go.slice(5)); };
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
    window.refreshComparisonChart = function () { if (kind() === 'vid') ensureVideo(); withView(r0); applyTiles(); tiles(); const w = document.getElementById('comparisonChartWrap'); if (w && kind() === 'vid' && !monthly() && w.querySelector('.state-msg')) w.querySelector('.state-msg').textContent = 'Nog geen weekcijfers voor video in dit jaar. Voeg hieronder een videoformat toe en vul de weekcijfers in.'; };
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
