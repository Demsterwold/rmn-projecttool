/* Noor: Cijfers met tabs Podcasts en Video. Podcasts = downloads + YouTube, Video = Blue Billywig. Per titel aan/uit blijft werken. */
(function () {
  const KEY = '__noorKind';
  const kind = () => window[KEY] || 'pod';
  function view() {
    const k = kind(); const shows = window.__comparisonShows || [], stats = window.__comparisonStats || [];
    const has = (id, f) => stats.some((s) => s.show_id === id && (s[f] || 0) > 0);
    const keep = shows.filter((s) => (k === 'pod' ? (has(s.id, 'downloads') || has(s.id, 'youtube_views')) : has(s.id, 'bb_views')));
    const ids = new Set(keep.map((s) => s.id));
    const st = stats.filter((s) => ids.has(s.show_id)).map((s) => (k === 'pod' ? Object.assign({}, s, { bb_views: 0 }) : Object.assign({}, s, { downloads: 0, youtube_views: 0 })));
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
      return '<div style="display:flex;flex-wrap:wrap;align-items:flex-start">' + tabs.replace('margin-bottom:10px', 'margin-bottom:10px;display:inline-flex') + yr + '</div>' + withView(c0);
    };
    window.refreshComparisonChart = function () { withView(r0); };
    window.__noorSetYear = function (y) { window.__noorYear = y; const st = cmpState(); st.monthKey = null; st.hidden = []; loadLiveShows(); };
    window.__noorSetKind = function (k) { window[KEY] = k; window.refreshComparisonChart(); };
    const l0 = window.loadLiveShows;
    if (typeof l0 === 'function') window.loadLiveShows = async function () { const r = await l0.apply(this, arguments); try { window.refreshComparisonChart(); } catch (e) {} return r; };
  }
  patch();
})();
