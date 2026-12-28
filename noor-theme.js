/* Noor fase 16: kleursets en licht/donker. Staat in de kop van de pagina zodat er geen flits is. */
(function () {
  var Z = {
    light: { bg: '#FAFAFA', sf: '#FFFFFF', bd: '#E4E4E7', tx: '#18181B', mu: '#71717A', hv: '#EDEDF0', red: '#C73A36', rfg: '#B91C1C', rsf: '#FEF2F2', org: '#C77708', ofg: '#B45309', osf: '#FFFBEB', grn: '#2E9E4F', gfg: '#047857', gsf: '#ECFDF5', ov: 'rgba(24,24,27,.45)' },
    dark: { bg: '#09090B', sf: '#141416', bd: '#27272A', tx: '#FAFAFA', mu: '#A1A1AA', hv: '#222226', red: '#E5534B', rfg: '#FCA5A5', rsf: 'rgba(239,68,68,.14)', org: '#E0A63A', ofg: '#FCD34D', osf: 'rgba(245,158,11,.14)', grn: '#4CAF7D', gfg: '#6EE7B7', gsf: 'rgba(16,185,129,.14)', ov: 'rgba(0,0,0,.62)' }
  };
  var A = {
    blauw: { n: 'Blauw', l: { a: '#2563EB', ah: '#1D4ED8', at: '#FFFFFF', as: '#EFF6FF', am: '#BFDBFE', ax: '#1D4ED8' }, d: { a: '#3B82F6', ah: '#60A5FA', at: '#0C1220', as: 'rgba(59,130,246,.14)', am: 'rgba(59,130,246,.4)', ax: '#60A5FA' }, sw: ['#2563EB'] },
    groen: { n: 'Groen', l: { a: '#047857', ah: '#065F46', at: '#FFFFFF', as: '#ECFDF5', am: '#A7F3D0', ax: '#047857' }, d: { a: '#10B981', ah: '#34D399', at: '#04130D', as: 'rgba(16,185,129,.14)', am: 'rgba(16,185,129,.4)', ax: '#34D399' }, sw: ['#047857'] },
    oranje: { n: 'Oranje', l: { a: '#C2410C', ah: '#9A3412', at: '#FFFFFF', as: '#FFF7ED', am: '#FED7AA', ax: '#C2410C' }, d: { a: '#F97316', ah: '#FB923C', at: '#180B03', as: 'rgba(249,115,22,.14)', am: 'rgba(249,115,22,.4)', ax: '#FB923C' }, sw: ['#C2410C'] },
    inkt: { n: 'Inkt', l: { a: '#18181B', ah: '#3F3F46', at: '#FFFFFF', as: '#F4F4F5', am: '#D4D4D8', ax: '#18181B' }, d: { a: '#FAFAFA', ah: '#E4E4E7', at: '#18181B', as: 'rgba(250,250,250,.10)', am: 'rgba(250,250,250,.3)', ax: '#FAFAFA' }, sw: ['#18181B', '#FAFAFA'] },
    neon: { n: 'Neon', sw: ['#FF206E', '#FBFF12'],
      l: { bg: '#F6F7F0', sf: '#FFFFFF', bd: '#DFE2D5', tx: '#0C0F0A', mu: '#5E6556', hv: '#E6E9DC', a: '#E0155F', ah: '#BE104F', at: '#FFFFFF', as: '#FFE9F1', am: '#FFB3CE', ax: '#C2104F', hl: '#E0155F', hlt: '#FFFFFF' },
      d: { bg: '#0C0F0A', sf: '#141810', bd: '#272D22', tx: '#F5F7F0', mu: '#9BA394', hv: '#1F251A', a: '#FF206E', ah: '#FF4D8D', at: '#0C0F0A', as: 'rgba(255,32,110,.14)', am: 'rgba(255,32,110,.45)', ax: '#FF5C93', hl: '#FBFF12', hlt: '#0C0F0A' } },
    linnen: { n: 'Linnen', sw: ['#1C1C1C', '#DADDD8'],
      l: { bg: '#ECEBE4', sf: '#F7F6F1', bd: '#DADDD8', tx: '#1C1C1C', mu: '#5F625C', hv: '#DCDDD5', a: '#1C1C1C', ah: '#3A3A3A', at: '#ECEBE4', as: '#DADDD8', am: '#C3C7C0', ax: '#1C1C1C', hl: '#1C1C1C', hlt: '#ECEBE4' },
      d: { bg: '#141414', sf: '#1C1C1C', bd: '#2E2F2D', tx: '#ECEBE4', mu: '#9C9F98', hv: '#2A2B29', a: '#ECEBE4', ah: '#DADDD8', at: '#1C1C1C', as: 'rgba(236,235,228,.10)', am: 'rgba(236,235,228,.3)', ax: '#ECEBE4', hl: '#DADDD8', hlt: '#1C1C1C' } },
    blush: { n: 'Blush', sw: ['#344966', '#E6AACE'],
      l: { bg: '#F8F4F7', sf: '#FFFFFF', bd: '#E6DCE3', tx: '#0D1821', mu: '#5E6B7A', hv: '#EADFE7', a: '#344966', ah: '#263650', at: '#FFFFFF', as: '#F8E7F1', am: '#E6AACE', ax: '#344966', hl: '#344966', hlt: '#FFFFFF' },
      d: { bg: '#0D1821', sf: '#14212E', bd: '#243447', tx: '#F3EEF2', mu: '#98A6B5', hv: '#1D2E40', a: '#E6AACE', ah: '#EFC2DD', at: '#0D1821', as: 'rgba(230,170,206,.14)', am: 'rgba(230,170,206,.4)', ax: '#E6AACE', hl: '#E6AACE', hlt: '#0D1821' } }
  };
  var KEY = 'noor_theme_v2';
  var st = { theme: 'dark', set: 'linnen' };
  try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && A[s.set] && Z[s.theme]) st = s; } catch (e) {}
  function apply() {
    var dk = st.theme === 'dark', T = Z[st.theme], P = A[st.set][dk ? 'd' : 'l'];
    var V = {};
    Object.keys(T).forEach(function (k) { V[k] = T[k]; });
    Object.keys(P).forEach(function (k) { V[k] = P[k]; });
    if (!V.hl) { V.hl = V.a; V.hlt = V.at; }
    var m = { bg: 'bg', sf: 'panel', hv: 'panel-hover', bd: 'border', tx: 'text', mu: 'text-dim', a: 'accent', ah: 'accent-hover', at: 'accent-text', as: 'accent-soft', am: 'accent-mid', ax: 'accent-ink', hl: 'hl', hlt: 'hl-text', red: 'red', rfg: 'red-fg', rsf: 'red-soft', org: 'orange', ofg: 'orange-fg', osf: 'orange-soft', grn: 'green', gfg: 'green-fg', gsf: 'green-soft', ov: 'overlay' };
    var r = document.documentElement;
    Object.keys(m).forEach(function (k) { r.style.setProperty('--' + m[k], V[k]); });
    r.style.setProperty('--text-faint', 'color-mix(in srgb, ' + V.mu + ' 72%, ' + V.bg + ')');
    r.setAttribute('data-theme', st.theme); r.setAttribute('data-set', st.set);
    r.style.colorScheme = st.theme;
    var mt = document.querySelector('meta[name=theme-color]'); if (!mt) { mt = document.createElement('meta'); mt.name = 'theme-color'; document.head.appendChild(mt); } mt.content = V.bg;
  }
  window.noorTheme = {
    sets: A, state: function () { return { theme: st.theme, set: st.set }; },
    set: function (o) { if (o.theme && Z[o.theme]) st.theme = o.theme; if (o.set && A[o.set]) st.set = o.set; try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} apply(); document.dispatchEvent(new CustomEvent('noor-theme', { detail: st })); }
  };
  apply();
})();
