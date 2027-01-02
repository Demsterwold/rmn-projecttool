/* Noor fase 16: zijbalk met groepen en iconen, kleurkiezer, paginatitel, vaste titelkleuren in licht en donker. */
(function () {
  const $ = (id) => document.getElementById(id);
  const nav = document.querySelector('.top-nav'); if (!nav) return;
  const T = window.noorTheme; if (!T) return;
  const IC = {
    navDash: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',
    navHome: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/>',
    navLiveShows: '<path d="M5 20V11M12 20V4M19 20v-6"/>',
    navTeam: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M16 5.5a3 3 0 0 1 0 5.8M18 14.5c2 .8 3 2.7 3 5.5"/>',
    navOkr: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".8"/>',
    nzInbox: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>'
  };
  const SHORT = { navTeam: 'Team', navLiveShows: 'Cijfers' };
  const svg = (id) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + IC[id] + '</svg>';
  function dress(btn, id) {
    if (!btn || btn.dataset.nz) return;
    btn.dataset.nz = '1';
    const label = btn.textContent.trim();
    btn.innerHTML = svg(id) + '<span class="nz-l" data-s="' + (SHORT[id] || label) + '">' + label + '</span>';
  }

  // Inbox-item in de zijbalk opent dezelfde pop-up als de knop "+ Inbox"
  const inbox = document.createElement('button'); inbox.className = 'top-nav-btn'; inbox.id = 'nzInbox'; inbox.textContent = 'Inbox';
  inbox.addEventListener('click', () => { const b = $('noorInboxBtn'); if (b) b.click(); });

  // Opbouw zijbalk
  const brand = document.createElement('div'); brand.className = 'nz-brand';
  brand.innerHTML = '<svg class="nz-av nz-logo" viewBox="0 0 512 512" aria-hidden="true"><circle cx="256" cy="256" r="170" fill="none" stroke="currentColor" stroke-opacity=".4" stroke-width="6"/><circle cx="374.4" cy="134.0" r="22" fill="#F97316"/><path fill="currentColor" d="M296.365 348.88 218.33499999999998 258.7V348.88H163.52499999999998V163.11999999999998H215.635L293.66499999999996 254.64999999999998V163.11999999999998H348.475V348.88Z"/></svg><div><b>Dorus</b><span>Video & Audio, RMN</span></div>';
  const grp = (t) => { const d = document.createElement('div'); d.className = 'nz-group'; d.textContent = t; return d; };
  const order = [brand, grp('Werk'), $('navDash'), $('navHome'), $('navLiveShows'), grp('Mensen en doelen'), $('navTeam'), $('navOkr'), grp('Binnenkomend'), inbox];
  order.forEach((el) => { if (el) nav.appendChild(el); });
  ['navDash', 'navHome', 'navLiveShows', 'navTeam', 'navOkr'].forEach((id) => dress($(id), id));
  dress(inbox, 'nzInbox');
  const sn = $('navShownotes'); if (sn) nav.appendChild(sn);
  const grow = document.createElement('div'); grow.className = 'nz-grow'; nav.appendChild(grow);

  // Weergave: licht/donker en kleurenset
  const view = document.createElement('div'); view.className = 'nz-view'; view.id = 'nzView';
  const names = Object.keys(T.sets);
  const swBg = (k) => { const s = T.sets[k].sw; return s.length > 1 ? 'linear-gradient(135deg,' + s[0] + ' 50%,' + s[1] + ' 50%)' : s[0]; };
  view.innerHTML = '<button class="nz-toggle" id="nzToggle" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/></svg><span class="nz-l">Weergave</span><span class="nz-name"></span></button><div class="nz-panel"><div class="nz-seg"><button data-th="light">Licht</button><button data-th="dark">Donker</button></div>' +
    '<div class="nz-sw">' + names.map((k) => '<button data-set="' + k + '" title="' + T.sets[k].n + '" aria-label="' + T.sets[k].n + '" style="background:' + swBg(k) + '"></button>').join('') + '</div></div>';
  nav.appendChild(view);
  function paintView() {
    const s = T.state();
    view.querySelectorAll('[data-th]').forEach((b) => b.classList.toggle('on', b.dataset.th === s.theme));
    view.querySelectorAll('[data-set]').forEach((b) => b.classList.toggle('on', b.dataset.set === s.set));
    view.querySelector('.nz-name').textContent = T.sets[s.set].n;
  }
  view.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'nzToggle') { const o = view.classList.toggle('open'); b.setAttribute('aria-expanded', o); return; }
    if (b.dataset.th) T.set({ theme: b.dataset.th }); else if (b.dataset.set) T.set({ set: b.dataset.set });
  });
  document.addEventListener('noor-theme', () => {
    paintView();
    const a = nav.querySelector('.top-nav-btn.active'); if (a && a.id !== 'nzInbox') a.click(); // tekent grafieken opnieuw in de nieuwe kleuren
  });
  paintView();

  // Op de telefoon opent een knop in de kop het paneel Weergave
  const actions = document.querySelector('.header-actions');
  if (actions) {
    const vb = document.createElement('button'); vb.className = 'ghost nz-viewbtn'; vb.setAttribute('aria-label', 'Weergave'); vb.title = 'Weergave';
    vb.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 3v18" /><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/></svg>';
    vb.addEventListener('click', (e) => { e.stopPropagation(); view.classList.toggle('open'); });
    actions.insertBefore(vb, actions.firstChild);
    document.addEventListener('click', (e) => { if (view.classList.contains('open') && !view.contains(e.target)) view.classList.remove('open'); });
  }

  // Paginatitel in de kop volgt het actieve menu-item
  const h1 = $('homeLink');
  function title() {
    if (!h1) return;
    const a = nav.querySelector('.top-nav-btn.active .nz-l');
    h1.textContent = a ? a.textContent : 'Noor';
  }
  new MutationObserver(title).observe(nav, { subtree: true, attributes: true, attributeFilter: ['class'] });
  title();
  const tag = document.querySelector('.build-tag'); if (tag) tag.textContent = 'Noor fase 16';

  // Vaste kleur per titel. In licht gebruiken we een donkerdere variant van dezelfde tint zodat lijnen leesbaar blijven.
  const TW = { '#4c9aff': '#1E6FE0', '#8b7cf6': '#6D5CE0', '#e879b9': '#C73E91', '#f5a524': '#B7740A', '#f08a4b': '#D2631A', '#d6c9a8': '#8A7A4B', '#22d3c5': '#0E9488', '#7bd88f': '#2E9E4F', '#ef6f6c': '#D13F3C', '#6dd3f0': '#1590B5', '#2aa198': '#1B7F78', '#c8b6ff': '#7E67D6' };
  const orig = window.noorColor;
  if (typeof orig === 'function') {
    window.noorColor = function (n) {
      const c = orig(n);
      if (document.documentElement.getAttribute('data-theme') !== 'light') return c;
      if (TW[c]) return TW[c];
      const m = /^hsl\((\d+),\s*(\d+)%,\s*(\d+)%\)$/.exec(c);
      return m ? 'hsl(' + m[1] + ',' + m[2] + '%,42%)' : c;
    };
  }
})();

// Vangnet: elke dunne balk met een oude vaste kleur in de opmaak (turquoise of blauw) neemt automatisch de kleur van de gekozen set over.
(function () {
  const OLD = /#22d3c5|#4c9aff|#2aa198/i;
  let t = null;
  function fix() {
    t = null;
    document.querySelectorAll('[style*="background"]').forEach((el) => {
      const s = el.getAttribute('style') || '';
      if (!OLD.test(s) || el.offsetHeight === 0 || el.offsetHeight > 12) return;
      el.style.background = 'var(--accent)';
    });
  }
  new MutationObserver(() => { if (!t) t = setTimeout(fix, 60); }).observe(document.body, { childList: true, subtree: true });
  fix();
})();
