/* Generic list + add/edit dialog page, used by products, categories, suppliers and users. */
const ACTIVE_OPTS = [{ value: true, label: 'Active' }, { value: false, label: 'Inactive' }];
const statusChip = r => `<span class="chip ${r.active ? 'ok' : 'off'}">${r.active ? 'Active' : 'Inactive'}</span>`;

async function crudPage(cfg) {
  const admin = App.user.role === 'ADMIN', main = $('#main'), ep = cfg.endpoint;
  const Noun = cfg.noun[0].toUpperCase() + cfg.noun.slice(1), filters = cfg.filters || [], params = { q: '', active: 'true' };
  for (const f of filters) f.opts = typeof f.options === 'function' ? await f.options() : f.options;

  main.innerHTML = `<div class="toolbar"><input type="search" id="q" placeholder="${esc(cfg.search || 'Search')}" aria-label="Search">
    ${filters.map(f => `<select data-f="${f.name}" aria-label="${esc(f.label)}"><option value="">${esc(f.label)}</option>${f.opts.map(o => `<option value="${esc(o.value)}">${esc(o.label)}</option>`).join('')}</select>`).join('')}
    <select data-f="active" aria-label="Status"><option value="true">Active only</option><option value="false">Inactive only</option><option value="">All statuses</option></select>
    <span class="grow"></span>${cfg.canCreate ? `<button class="btn" id="add" type="button">Add ${cfg.noun}</button>` : ''}</div>
    <section class="panel"><div class="tbl-wrap" id="tbl"><p class="empty">Loading…</p></div></section>`;

  let rows = [], seq = 0;
  const actions = r => [cfg.canEdit && `<button class="btn ghost sm" data-act="edit" data-id="${r.id}" type="button">Edit</button>`,
    cfg.canDelete && r.active && `<button class="btn danger sm" data-act="del" data-id="${r.id}" type="button">${cfg.deleteLabel}</button>`].filter(Boolean).join(' ');
  const hasActs = cfg.canEdit || cfg.canDelete;

  function draw() {
    if (!rows.length) { $('#tbl').innerHTML = `<p class="empty">${esc(cfg.empty)}</p>`; return; }
    $('#tbl').innerHTML = `<table><thead><tr>${cfg.columns.map(c => `<th class="${c.num ? 'num' : ''}">${esc(c.label)}</th>`).join('')}${hasActs ? '<th><span class="sr" style="position:absolute;left:-9999px">Actions</span></th>' : ''}</tr></thead>
      <tbody>${rows.map(r => `<tr class="${r.active ? '' : 'off'}">${cfg.columns.map(c => `<td class="${c.num ? 'num' : ''}">${c.render(r)}</td>`).join('')}${hasActs ? `<td class="act">${actions(r)}</td>` : ''}</tr>`).join('')}</tbody></table>`;
  }
  async function load() {
    const my = ++seq;
    try { const r = await api.get(ep + '?' + new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '')));
      if (my === seq) { rows = r; draw(); } }
    catch (e) { $('#tbl').innerHTML = `<p class="empty">${esc(e.message)}</p>`; }
  }
  async function openForm(row) {
    const fields = cfg.fields.filter(f => (!f.admin || admin) && !(row && f.create) && !(!row && f.edit));
    for (const f of fields) f.opts = typeof f.options === 'function' ? await f.options() : f.options;
    const html = fields.map(f => {
      const val = row ? row[f.name] : f.default, nm = esc(f.name);
      const ctl = f.type === 'select'
        ? `<select name="${nm}">${f.nullable ? `<option value="">${esc(f.blank || 'None')}</option>` : ''}${f.opts.map(o => `<option value="${esc(o.value)}" ${String(o.value) === String(val ?? '') ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}</select>`
        : f.type === 'textarea' ? `<textarea name="${nm}" rows="3">${esc(val)}</textarea>`
        : `<input name="${nm}" type="${f.type || 'text'}" value="${esc(f.type === 'password' ? '' : val)}" ${f.min != null ? `min="${f.min}"` : ''} ${f.step ? `step="${f.step}"` : ''} ${f.type === 'password' ? 'autocomplete="new-password"' : ''}>`;
      return `<label class="f ${f.wide ? 'wide' : ''}"><span>${esc(f.label)}${f.hint ? ` <small>${esc(f.hint)}</small>` : ''}</span>${ctl}</label>`;
    }).join('');
    modal({ title: row ? `Edit ${cfg.noun}` : `Add ${cfg.noun}`, body: `<div class="fgrid">${html}</div>`, submit: row ? 'Save changes' : `Add ${cfg.noun}`,
      onSubmit: async form => {
        const data = {}, missing = {};
        for (const f of fields) {
          let v = form.elements[f.name].value;
          if (f.type === 'password' && row && v === '') continue;
          if ((f.required === true || (f.required === 'create' && !row)) && v.trim() === '') missing[f.name] = 'This field is required';
          if (f.as === 'bool') v = v === 'true'; else if (f.type === 'number') v = v === '' ? null : Number(v); else if (f.as === 'number') v = v === '' ? null : Number(v);
          data[f.name] = v;
        }
        if (Object.keys(missing).length) throw Object.assign(new Error('Fill in the highlighted fields.'), { fields: missing, status: 400 });
        if (row) await api.put(`${ep}/${row.id}`, data); else await api.post(ep, data);
        toast(`${Noun} saved`); load();
      } });
  }

  $('#q').oninput = debounce(e => { params.q = e.target.value.trim(); load(); });
  $$('select[data-f]', main).forEach(s => s.onchange = () => { params[s.dataset.f] = s.value; load(); });
  const add = $('#add'); if (add) add.onclick = () => openForm(null);
  $('#tbl').onclick = async e => {
    const b = e.target.closest('button[data-act]'); if (!b) return;
    const row = rows.find(r => r.id === Number(b.dataset.id));
    if (b.dataset.act === 'edit') openForm(row);
    else if (await confirmBox({ title: `${cfg.deleteLabel} ${cfg.noun}?`, body: cfg.deleteText(row), action: cfg.deleteLabel, danger: true, run: () => api.del(`${ep}/${row.id}`) })) { toast(`${Noun} ${cfg.deleteLabel.toLowerCase()}d`); load(); }
  };
  await load();
}
