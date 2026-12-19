/* Noor: vensters verschuiven op OKR, Team en Projecten. Pak het bolletje rechtsboven in een venster en sleep. De volgorde wordt onthouden. */
(function () {
  const PFX = 'noor_order_';
  const css = document.createElement('style');
  css.textContent = '.nz-h{position:absolute;top:8px;right:8px;width:28px;height:28px;border:0;border-radius:8px;background:rgba(255,255,255,.07);color:var(--text-dim);cursor:grab;touch-action:none;font-size:15px;line-height:1;padding:0;opacity:.6;display:flex;align-items:center;justify-content:center;z-index:5;min-height:0!important}.nz-h:hover{opacity:1;color:var(--accent)}.nz-on{opacity:.55;outline:2px dashed var(--accent);outline-offset:2px}' +
    '#teamView,#okrView{display:flex;flex-wrap:wrap;gap:16px;align-items:flex-start}#teamView .nd-grid,#okrView .nd-grid{display:contents}#teamView .nd-card,#okrView .nd-card{margin:0!important}' +
    '#homeCalWrap,#miscTasksWrap,#homeListWrap{position:relative}@media(max-width:700px){#teamView .nd-card,#okrView .nd-card{flex:1 1 100%!important}}';
  document.head.appendChild(css);
  const keyOf = (el) => { if (el.id) return el.id; const h = el.querySelector('h3'); return h ? h.textContent.replace(/\s*\(.*/, '').replace(/\d.*$/, '').trim() : ''; };
  const CFG = [
    { view: 'teamView', items: (v) => [...v.querySelectorAll('.nd-card')], full: true },
    { view: 'okrView', items: (v) => [...v.querySelectorAll('.nd-card')], full: true },
    { view: 'homeView', items: (v) => [...v.querySelectorAll('.home-main > div')].filter((d) => d.id !== 'homeCalWrap' && !d.querySelector('#homeCal')), full: false }
  ];
  function load(c) { try { return JSON.parse(localStorage.getItem(PFX + c.view)) || []; } catch (e) { return []; } }
  function apply(c, v) {
    const items = c.items(v);
    if (c.full) [...v.children].forEach((ch) => { if (!ch.classList.contains('nd-card') && !ch.classList.contains('nd-grid') && !ch.style.flex) ch.style.flex = '1 1 100%'; });
    items.forEach((it) => {
      if (c.full && !it.style.flex) it.style.flex = '1 1 100%';
      if (getComputedStyle(it).position === 'static') it.style.position = 'relative';
      if (!it.querySelector(':scope > .nz-h')) { const b = document.createElement('button'); b.className = 'nz-h'; b.type = 'button'; b.title = 'Verschuiven'; b.setAttribute('aria-label', 'Venster verschuiven'); b.textContent = '\u2807'; b.addEventListener('pointerdown', (e) => start(e, c, v, it)); it.appendChild(b); }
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
    e.preventDefault(); const h = e.currentTarget; try { h.setPointerCapture(e.pointerId); } catch (x) {}
    el.classList.add('nz-on'); obs.disconnect();
    const move = (ev) => {
      if (ev.clientY < 70) window.scrollBy(0, -18); else if (ev.clientY > innerHeight - 70) window.scrollBy(0, 18);
      const under = document.elementFromPoint(ev.clientX, ev.clientY); if (!under) return;
      const t = c.items(v).find((it) => it !== el && it.contains(under)); if (!t) return;
      const r = t.getBoundingClientRect(), d = el.getBoundingClientRect();
      const sameRow = Math.abs(r.top - d.top) < Math.min(r.height, d.height) / 2 + 20;
      const before = sameRow ? ev.clientX < r.left + r.width / 2 : ev.clientY < r.top + r.height / 2;
      if (before) { if (t.previousSibling !== el) t.parentNode.insertBefore(el, t); } else if (t.nextSibling !== el) t.parentNode.insertBefore(el, t.nextSibling);
    };
    const up = () => {
      h.removeEventListener('pointermove', move); h.removeEventListener('pointerup', up); h.removeEventListener('pointercancel', up);
      el.classList.remove('nz-on');
      try { localStorage.setItem(PFX + c.view, JSON.stringify(c.items(v).map(keyOf))); } catch (x) {}
      watch();
    };
    h.addEventListener('pointermove', move); h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up);
  }
  let raf = 0;
  const obs = new MutationObserver(() => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; obs.disconnect(); try { CFG.forEach((c) => { const v = document.getElementById(c.view); if (v && !v.classList.contains('hidden')) apply(c, v); }); } finally { watch(); } }); });
  function watch() { CFG.forEach((c) => { const v = document.getElementById(c.view); if (v) obs.observe(v, { childList: true, subtree: true }); }); }
  watch();
  window.__noorDragApply = () => CFG.forEach((c) => { const v = document.getElementById(c.view); if (v) apply(c, v); });
})();
