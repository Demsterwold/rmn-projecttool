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
    try { const r = await sbSelect('okr_snapshots', 'select=video&order=uploaded_at.desc&limit=1'); VIDEO = (r[0] && r[0].video) || []; } catch (e) { VIDEO = []; }
    loading = false; try { window.refreshComparisonChart(); } catch (e) {}
  }
  function view() {
    const k = kind();
    if (k === 'vid') {
      // Video: alleen de video-formats uit het OKR-document (2026 per maand). Podcasts horen hier niet.
      if (!monthly() || !VIDEO) return { shows: [], stats: [] };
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
    const keep = shows.filter((s) => has(s.id, 'downloads') || has(s.id, 'youtube_views'));
    const ids = new Set(keep.map((s) => s.id));
    const st = stats.filter((s) => ids.has(s.show_id)).map((s) => Object.assign({}, s, { bb_views: 0 }));
    return { shows: keep, stats: st };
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
    window.refreshComparisonChart = function () { if (kind() === 'vid') ensureVideo(); withView(r0); const w = document.getElementById('comparisonChartWrap'); if (w && kind() === 'vid' && !monthly() && w.querySelector('.state-msg')) w.querySelector('.state-msg').textContent = 'Video wordt vanaf 2027 per week gevolgd. Nog geen weekcijfers.'; };
    window.__noorSetYear = function (y) { window.__noorYear = y; const st = cmpState(); st.monthKey = null; st.hidden = []; loadLiveShows(); };
    window.__noorSetKind = function (k) { window[KEY] = k; window.refreshComparisonChart(); };
    const l0 = window.loadLiveShows;
    if (typeof l0 === 'function') window.loadLiveShows = async function () { const r = await l0.apply(this, arguments); try { window.refreshComparisonChart(); } catch (e) {} return r; };
  }
  patch();
})();
