/* Noor: REC-knop in de kop op elke pagina, "+ Nieuw project" alleen onder Projecten, nieuwe ondertitel. */
(function () {
  const $ = (id) => document.getElementById(id);
  const h1 = $('homeLink'); if (h1) h1.innerHTML = '<svg class="nz-hlogo" viewBox="0 0 512 512" aria-hidden="true"><circle cx="256" cy="256" r="170" fill="none" stroke="currentColor" stroke-opacity=".4" stroke-width="6"/><circle cx="374.4" cy="134.0" r="22" fill="#F97316"/><path fill="currentColor" d="M296.365 348.88 218.33499999999998 258.7V348.88H163.52499999999998V163.11999999999998H215.635L293.66499999999996 254.64999999999998V163.11999999999998H348.475V348.88Z"/></svg>Noor <span>Video & Audio dashboard voor Creative Studio</span>';
  window.goHome = function () { if (window.showDashboard) window.showDashboard(); };
  // Terug vanuit een project of show brengt je naar het dashboard (de startpagina), niet naar Projecten
  window.closeProject = function (fromHistory) { if (window.showDashboard) window.showDashboard(!!fromHistory); };
  // + Nieuw project verhuist naar de Projecten-pagina
  const np = $('newProjectBtn'), home = $('homeView');
  if (np && home) {
    const bar = document.createElement('div'); bar.style.cssText = 'display:flex;justify-content:flex-end;margin:0 0 12px';
    bar.appendChild(np); home.insertBefore(bar, home.firstChild);
  }
  // REC overal
  const actions = document.querySelector('.header-actions');
  const css = document.createElement('style');
  css.textContent = '#noorRec{display:flex;align-items:center;gap:8px}#noorRec .rec-btn{width:auto;height:36px;border-radius:999px;padding:0 14px;gap:8px}#noorRec .rec-btn-label{font-size:12px}#noorRec .rec-timer-label{font-family:var(--mono);font-size:13px}#noorRecPick{position:fixed;inset:0;background:rgba(5,8,20,.72);display:flex;align-items:center;justify-content:center;z-index:1100;padding:12px}#noorRecPick.hidden{display:none}#noorRecPick .ni-box{max-width:420px}';
  document.head.appendChild(css);
  const wrap = document.createElement('div'); wrap.id = 'noorRec';
  wrap.innerHTML = '<div class="rec-btn-wrap"><span class="rec-timer-label hidden" id="noorRecBtn_timer">00:00</span><button class="rec-btn" id="noorRecBtn" title="Opname starten"><span class="rec-btn-label">REC</span><div class="rec-waveform hidden" id="noorRecBtn_wave"><span></span><span></span><span></span><span></span></div></button></div>';
  actions.insertBefore(wrap, actions.firstChild);
  const pick = document.createElement('div'); pick.id = 'noorRecPick'; pick.className = 'hidden'; pick.innerHTML = '<div class="ni-box"></div>'; document.body.appendChild(pick);
  const btn = $('noorRecBtn');
  const close = () => pick.classList.add('hidden');
  pick.addEventListener('click', (e) => { if (e.target === pick) close(); });
  function go(target) {
    delete btn.dataset.projectId; delete btn.dataset.showId;
    if (target.show) btn.dataset.showId = target.show; else btn.dataset.projectId = target.project;
    close(); handleRecClick('noorRecBtn');
  }
  btn.addEventListener('click', async () => {
    if (btn.classList.contains('recording')) return handleRecClick('noorRecBtn');
    if (typeof requireOwner === 'function' && !requireOwner()) return;
    const q = new URLSearchParams(location.search);
    if (q.get('project') && !q.get('share')) return go({ project: q.get('project') });
    if (q.get('show') && !q.get('showsshare')) return go({ show: q.get('show') });
    const box = pick.firstChild; box.innerHTML = '<h3>Bij welk project hoort deze opname?</h3><div class="ni-sub">De opname wordt onder dat project bewaard. Daarna verwerkt Noor hem tot samenvatting, besluiten en actiepunten.</div><div class="state-msg">Laden\u2026</div>';
    pick.classList.remove('hidden');
    try {
      const ps = await sbSelect('projects', 'select=id,name&order=name.asc');
      box.innerHTML = '<h3>Bij welk project hoort deze opname?</h3><div class="ni-sub">De opname wordt onder dat project bewaard. Daarna verwerkt Noor hem tot samenvatting, besluiten en actiepunten.</div><div class="ni-row"><select id="nrSel" style="flex:1"><option value="">Kies een project\u2026</option>' + ps.map((p) => '<option value="' + p.id + '">' + String(p.name).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])) + '</option>').join('') + '</select></div><div class="ni-row"><button class="primary" id="nrGo" disabled>Start opname</button><button class="ghost" id="nrX">Annuleren</button></div>';
      $('nrSel').onchange = (e) => { $('nrGo').disabled = !e.target.value; };
      $('nrGo').onclick = () => go({ project: $('nrSel').value });
      $('nrX').onclick = close;
    } catch (e) { box.innerHTML = '<div class="state-msg">Kon projecten niet laden.</div>'; }
  });
})();
