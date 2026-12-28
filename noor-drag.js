/* Noor: vensters verschuiven op OKR, Team en Projecten. Pak het bolletje rechtsboven in een venster en sleep. De volgorde wordt onthouden. */
(function () {
  const PFX = 'noor_order_';
  const css = document.createElement('style');
  css.textContent = '.nz-h{position:absolute;top:8px;right:8px;width:32px;height:32px;border:0;border-radius:8px;background:var(--panel-hover);color:var(--text-dim);cursor:grab;touch-action:none;font-size:15px;line-height:1;padding:0;opacity:.6;display:flex;align-items:center;justify-content:center;z-index:5;min-height:0!important}.nz-h:hover{opacity:1;color:var(--accent)}.nz-on{z-index:50;box-shadow:0 18px 40px var(--overlay)!important;cursor:grabbing;will-change:transform}.nz-grab{cursor:grab}body.nz-dragging,body.nz-dragging *{user-select:none!important;cursor:grabbing!important}' +
    '#teamView{display:flex;flex-wrap:wrap;gap:16px;align-items:flex-start}#teamView .nd-grid{display:contents}#teamView .nd-card{margin:0!important}' +
    '#homeCalWrap,#miscTasksWrap,#homeListWrap{position:relative}@media(max-width:700px){#teamView .nd-card,#okrView .nd-card{flex:1 1 100%!important}}';
  document.head.appendChild(css);
  const keyOf = (el) => { if (el.id) return el.id; const h = el.querySelector('h3'); return h ? h.textContent.replace(/\s*\(.*/, '').replace(/\d.*$/, '').trim() : ''; };
  const CFG = [
    { view: 'teamView', items: (v) => [...v.querySelectorAll('.nd-card')], full: true },
    { view: 'okrView', items: (v) => [...v.querySelectorAll('.okr-stack > .nd-card')], full: false },
    { view: 'homeView', items: (v) => [...v.querySelectorAll('.home-main > div')].filter((d) => d.id !== 'homeCalWrap' && !d.querySelector('#homeCal')), full: false }
  ];
  function load(c) { try { return JSON.parse(localStorage.getItem(PFX + c.view)) || []; } catch (e) { return []; } }
  function apply(c, v) {
    const items = c.items(v);
    if (c.full) [...v.children].forEach((ch) => { if (!ch.classList.contains('nd-card') && !ch.classList.contains('nd-grid') && !ch.style.flex) ch.style.flex = '1 1 100%'; });
    items.forEach((it) => {
      if (c.full && !it.style.flex) it.style.flex = '1 1 100%';
      if (getComputedStyle(it).position === 'static') it.style.position = 'relative';
      const gr = it.querySelector(':scope > h3, :scope > .nd-s:first-child'); if (gr && !gr.dataset.nzg) { gr.dataset.nzg = '1'; gr.classList.add('nz-grab'); gr.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' || e.button) return; start(e, c, v, it); }); }
      if (!it.querySelector(':scope > .nz-h')) { const b = document.createElement('button'); b.className = 'nz-h'; b.type = 'button'; b.title = 'Verschuiven'; b.setAttribute('aria-label', 'Venster verschuiven'); b.textContent = '\u2807'; b.addEventListener('pointerdown', (e) => { e.preventDefault(); start(e, c, v, it); }); it.appendChild(b); }
    });
    const saved = load(c); if (!saved.length || items.length < 2) return;
    const idx = (it) => { const i = saved.indexOf(keyOf(it)); return i < 0 ? 1e6 : i; };
    const sorted = items.map((it, n) => [it, n]).sort((a, b) => (idx(a[0]) - idx(b[0])) || (a[1] - b[1])).map((x) => x[0]);
    if (sorted.every((it, i) => it === items[i])) return;
    const ph = items.map((it) => { const m = document.createComment(''); it.parentNode.insertBefore(m, it); return m; });
    sorted.forEach((it, i) => ph[i].parentNode.insertBefore(it, ph[i]));
    ph.forEach((m) => m.remove());
  }
  function start(e, c, v, el) {
    if (e.button) return;
    const h = e.currentTarget, sx = e.clientX, sy = e.clientY; let on = false, gx = 0, gy = 0, lx = sx, ly = sy, raf2 = 0;
    const prev = (ev) => ev.preventDefault();
    const place = () => {
      raf2 = 0; el.style.transform = 'none';
      const r = el.getBoundingClientRect();
      el.style.transform = 'translate(' + (lx - gx - r.left) + 'px,' + (ly - gy - r.top) + 'px) scale(1.015)';
    };
    const begin = () => {
      on = true; obs.disconnect();
      const r = el.getBoundingClientRect(); gx = sx - r.left; gy = sy - r.top;
      el.classList.add('nz-on'); document.body.classList.add('nz-dragging');
      try { h.setPointerCapture(e.pointerId); } catch (x) {}
      document.addEventListener('selectstart', prev);
    };
    const flip = (fn) => {
      const items = c.items(v).filter((it) => it !== el), before = new Map(items.map((it) => [it, it.getBoundingClientRect()]));
      fn();
      items.forEach((it) => { const a = before.get(it), n = it.getBoundingClientRect(), dx = a.left - n.left, dy = a.top - n.top; if (!dx && !dy) return; it.style.transition = 'none'; it.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; requestAnimationFrame(() => { it.style.transition = 'transform .18s ease'; it.style.transform = ''; setTimeout(() => { it.style.transition = ''; }, 220); }); });
    };
    const move = (ev) => {
      if (!on) { if (Math.abs(ev.clientX - sx) + Math.abs(ev.clientY - sy) < 5) return; begin(); }
      lx = ev.clientX; ly = ev.clientY;
      if (ly < 70) window.scrollBy(0, -16); else if (ly > innerHeight - 70) window.scrollBy(0, 16);
      el.style.pointerEvents = 'none';
      const under = document.elementFromPoint(lx, ly); el.style.pointerEvents = '';
      const t = under && c.items(v).find((it) => it !== el && it.contains(under));
      if (t) {
        const r = t.getBoundingClientRect();
        const sameRow = Math.abs(t.offsetTop - el.offsetTop) < Math.min(t.offsetHeight, el.offsetHeight) / 2 + 20;
        const before = sameRow ? lx < r.left + r.width / 2 : ly < r.top + r.height / 2;
        const want = before ? t : t.nextSibling;
        if (want !== el && el.nextSibling !== want) flip(() => t.parentNode.insertBefore(el, want));
      }
      if (!raf2) raf2 = requestAnimationFrame(place);
    };
    const up = () => {
      document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up); document.removeEventListener('selectstart', prev);
      if (!on) return;
      el.style.transition = 'transform .16s ease'; el.style.transform = '';
      setTimeout(() => { el.style.transition = ''; el.classList.remove('nz-on'); document.body.classList.remove('nz-dragging'); }, 180);
      try { localStorage.setItem(PFX + c.view, JSON.stringify(c.items(v).map(keyOf))); } catch (x) {}
      watch();
    };
    document.addEventListener('pointermove', move); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
  }
  let raf = 0;
  const obs = new MutationObserver(() => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; obs.disconnect(); try { CFG.forEach((c) => { const v = document.getElementById(c.view); if (v && !v.classList.contains('hidden')) apply(c, v); }); } finally { watch(); } }); });
  function watch() { CFG.forEach((c) => { const v = document.getElementById(c.view); if (v) obs.observe(v, { childList: true, subtree: true }); }); }
  watch();
  window.__noorDragApply = () => CFG.forEach((c) => { const v = document.getElementById(c.view); if (v) apply(c, v); });
})();
