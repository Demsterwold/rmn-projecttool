/* Noor: projectpagina krijgt updates (mail en meeting) op de tijdlijn en een lijst "Laatste updates". */
(function () {
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const css = document.createElement('style');
  css.textContent = `.nu-mk{position:absolute;top:50%;transform:translate(-50%,-50%)}
  .nu-dot{width:9px;height:9px;border-radius:50%;background:#9aa7d1;border:1.5px solid rgba(255,255,255,.35)}
  .nu-dia{width:8px;height:8px;background:#c9a24b;opacity:.9;transform:translate(-50%,-50%) rotate(45deg)}
  .nu-card{margin:14px 0}.nu-card h3{margin:0 0 8px;font-size:15px}
  .nu-item{padding:8px 0;border-top:1px solid var(--border)}.nu-item b{font-size:14px}.nu-meta{font-size:12px;color:var(--text-dim)}
  .nu-leg{display:flex;gap:14px;font-size:12px;color:var(--text-dim);margin-top:6px}.nu-leg i{display:inline-block;margin-right:5px;vertical-align:middle}
  .nu-more{background:none;border:0;color:var(--accent);font-weight:600;cursor:pointer;padding:6px 0;min-height:36px}`;
  document.head.appendChild(css);

  let items = []; let curId = null; let showAll = false;
  async function loadItems(pid) {
    curId = pid; items = [];
    try {
      const [u, m] = await Promise.all([
        sbSelect('project_updates', 'project_id=eq.' + pid + '&select=id,kind,update_date,title,summary,decisions,actions,update_line&order=update_date.desc').catch(() => []),
        sbSelect('meeting_notes', 'project_id=eq.' + pid + '&select=id,title,created_at,summary&order=created_at.desc').catch(() => [])
      ]);
      items = u.map((x) => ({ d: new Date(x.update_date), kind: x.kind === 'meeting' ? 'm' : 'a', t: x.update_line || x.title, s: x.summary, dec: x.decisions || [] }))
        .concat(m.map((x) => ({ d: new Date(x.created_at), kind: 'm', t: x.title || 'Meeting', s: x.summary || '', dec: [] })));
      items.sort((a, b) => b.d - a.d);
    } catch (e) { items = []; }
  }
  function markerRow(containerId) {
    const c = document.getElementById(containerId); if (!c || !items.length || typeof tlState === 'undefined' || !tlState[containerId]) return;
    const body = c.querySelector('.tl-body'); if (!body || body.querySelector('.nu-row')) return;
    const st = tlState[containerId]; const range = computeRange(st.zoom, st.anchor);
    const mk = items.filter((i) => i.d >= range.start && i.d <= range.end).map((i) => '<div class="nu-mk ' + (i.kind === 'm' ? 'nu-dot' : 'nu-dia') + '" style="left:' + pct(i.d, range) + '%" title="' + esc((i.kind === 'm' ? 'Meeting' : 'Mail') + ' ' + i.d.toLocaleDateString('nl-NL') + ': ' + i.t) + '"></div>').join('');
    body.insertAdjacentHTML('beforeend', '<div class="tl-row nu-row"><div class="tl-row-label"><div class="tl-proj-name">Updates</div></div><div class="tl-row-track" style="position:relative">' + mk + '</div></div>');
  }
  const rt = window.renderTimeline;
  if (typeof rt === 'function') window.renderTimeline = function (id) { const r = rt.apply(this, arguments); if (id === 'detailTimeline') markerRow(id); return r; };

  function card() {
    const host = document.getElementById('detailTimeline'); if (!host) return;
    let el = document.getElementById('nuCard');
    if (!el) { el = document.createElement('div'); el.id = 'nuCard'; el.className = 'nu-card nd-card'; host.parentNode.insertBefore(el, host.nextSibling); }
    const list = showAll ? items : items.slice(0, 4);
    const fmt = (d) => d.getDate() + ' ' + ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'][d.getMonth()];
    el.innerHTML = '<h3>Laatste updates</h3>' + (list.length ? list.map((i) => '<div class="nu-item"><span class="nu-meta">' + fmt(i.d) + ' \u00b7 ' + (i.kind === 'm' ? 'Meeting' : 'Mail') + '</span><div><b>' + esc(i.t) + '</b></div>' + (i.s ? '<div class="nu-meta" style="margin-top:2px">' + esc(i.s.length > 160 && !showAll ? i.s.slice(0, 160) + '\u2026' : i.s) + '</div>' : '') + '</div>').join('') : '<div class="nu-meta">Nog geen updates. Plak een mail via + Inbox of neem een meeting op.</div>') +
      (items.length > 4 ? '<button class="nu-more" id="nuMore">' + (showAll ? 'Minder tonen' : 'Hele tijdlijn tonen (' + items.length + ')') + '</button>' : '') +
      '<div class="nu-leg"><span><i class="nu-dot" style="display:inline-block"></i>Meeting</span><span><i class="nu-dia" style="display:inline-block;transform:rotate(45deg)"></i>Mail</span></div>';
    const b = document.getElementById('nuMore'); if (b) b.onclick = () => { showAll = !showAll; card(); };
  }
  // team-cache voor labels en de toewijzing
  let TEAM = [];
  const loadTeam = () => (typeof sbSelect === 'function' ? sbSelect('team_members', 'select=id,name,is_manager,active_to&order=order_num.asc') : Promise.resolve([])).then((r) => { const td = new Date().toISOString().slice(0, 10); TEAM = r.filter((x) => !x.is_manager && !(x.active_to && x.active_to <= td)); }).catch(() => {});
  let teamP = loadTeam(); const ensureTeam = () => { if (!TEAM.length) teamP = loadTeam(); return teamP; };
  window.__noorAssigneeName = (v) => v === 'me' ? 'Ik' : ((TEAM.find((x) => x.id === v) || {}).name || '');
  const lh = window.loadHome; if (typeof lh === 'function') window.loadHome = async function () { await ensureTeam(); return lh.apply(this, arguments); };
  async function assignCard(id) {
    await ensureTeam(); if (!TEAM.length) return;
    const host = document.getElementById('detailTimeline'); if (!host) return;
    let cur = ''; try { const r = await sbSelect('projects', 'id=eq.' + id + '&select=assignee'); cur = (r[0] && r[0].assignee) || ''; } catch (e) { return; }
    let el = document.getElementById('nuAssign');
    if (!el) { el = document.createElement('div'); el.id = 'nuAssign'; el.className = 'nd-card'; el.style.margin = '12px 0'; host.parentNode.insertBefore(el, host); }
    el.innerHTML = '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><b style="font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--text-dim)">Toegewezen aan</b><select id="nuAsSel"><option value="">Niemand</option><option value="me"' + (cur === 'me' ? ' selected' : '') + '>Ik</option>' + TEAM.map((x) => '<option value="' + x.id + '"' + (cur === x.id ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('') + '</select></div>';
    $s('nuAsSel').onchange = async (e) => { if (typeof requireOwner === 'function' && !requireOwner()) { e.target.value = cur; return; } try { await sbUpdate('projects', 'id=eq.' + id, { assignee: e.target.value || null }); cur = e.target.value; } catch (er) { alert('Opslaan lukte niet'); e.target.value = cur; } };
  }
  const $s = (i) => document.getElementById(i);
  const op = window.openProject;
  if (typeof op === 'function') window.openProject = async function (id) {
    const r = await op.apply(this, arguments);
    try { showAll = false; await loadItems(id); card(); markerRow('detailTimeline'); } catch (e) {}
    try { await assignCard(id); } catch (e) {}
    return r;
  };
})();
