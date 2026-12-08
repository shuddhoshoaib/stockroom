/* Shared shell (sidebar, top bar), helpers, dialogs and toasts. */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* The API sends Java LocalDateTime values such as 2026-12-08T19:52:01.123456 (server local time, up to 9 decimals).
   Trim the fraction to milliseconds so every browser parses it the same way, as local time. */
const toDate = v => v instanceof Date ? v : new Date(typeof v === 'string' ? v.replace(/(\.\d{3})\d+/, '$1') : v);
const num = n => new Intl.NumberFormat().format(n ?? 0);
const money = n => new Intl.NumberFormat(CONFIG.LOCALE, { style: 'currency', currency: CONFIG.CURRENCY }).format(n ?? 0);
const when = iso => toDate(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
const ago = iso => { const m = Math.round((Date.now() - toDate(iso)) / 6e4); if (m < 1) return 'just now'; if (m < 60) return m + ' min ago';
  const h = Math.round(m / 60); if (h < 24) return h + ' h ago'; const d = Math.round(h / 24);
  return d < 14 ? d + ' days ago' : toDate(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }); };
const debounce = (f, ms = 250) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => f(...a), ms); }; };
const isoDay = d => { const x = new Date(d); return new Date(x - x.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };

const TYPE = { STOCK_IN: ['Stock in', 'in'], STOCK_OUT: ['Stock out', 'out'], ADJUSTMENT: ['Adjustment', 'adj'] };
const typeChip = t => `<span class="chip ${TYPE[t][1]}">${TYPE[t][0]}</span>`;
const deltaOf = t => t.newQuantity - t.previousQuantity;
const deltaTag = t => { const d = deltaOf(t); return `<span class="delta ${TYPE[t.type][1]}">${d > 0 ? '+' : d < 0 ? '−' : ''}${Math.abs(d)}</span>`; };
const stockState = p => !p.active ? 'off' : p.quantity === 0 ? 'out' : p.quantity <= p.minimumStock ? 'low' : 'ok';
const stockChip = p => { const s = stockState(p); return `<span class="chip ${s}">${{ off: 'Inactive', out: 'Out of stock', low: 'Low stock', ok: 'In stock' }[s]}</span>`; };
/* The memorable bit: quantity as a shelf-level bar, with a tick at the minimum-stock line. */
const levelBar = p => { const scale = Math.max(p.minimumStock * 3, p.quantity, 1), cls = p.quantity === 0 ? 'out' : p.quantity <= p.minimumStock ? 'low' : '';
  return `<div class="lvl ${cls}" title="Minimum stock: ${p.minimumStock}"><span class="lvl-n">${p.quantity}</span><div class="lvl-bar"><i style="width:${p.quantity / scale * 100}%"></i><b style="left:${p.minimumStock / scale * 100}%"></b></div></div>`; };

function toast(msg, kind = 'ok') {
  let box = $('#toasts'); if (!box) { box = document.createElement('div'); box.id = 'toasts'; box.setAttribute('role', 'status'); document.body.append(box); }
  const t = document.createElement('div'); t.className = 'toast ' + kind; t.textContent = msg; box.append(t);
  setTimeout(() => t.remove(), kind === 'error' ? 6000 : 3500);
}
function showFormErrors(form, e) {
  $$('.err', form).forEach(n => n.remove()); $$('.invalid', form).forEach(n => n.classList.remove('invalid'));
  const box = $('.form-err', form); let left = e.message || 'Something went wrong.';
  const fields = e.fields || {}; let shown = 0;
  for (const [name, msg] of Object.entries(fields)) { const el = form.elements[name]; if (!el) continue;
    el.classList.add('invalid'); el.closest('label')?.insertAdjacentHTML('beforeend', `<span class="err">${esc(msg)}</span>`); shown++; if (shown === 1) el.focus(); }
  if (box) { box.textContent = left; box.hidden = !left || (shown && e.status === 400); }
}
function modal({ title, body, submit = 'Save', danger = false, onSubmit }) {
  const d = document.createElement('dialog');
  d.innerHTML = `<form method="dialog" novalidate><div class="dlg-h"><h2>${esc(title)}</h2></div><div class="dlg-b">${body}<p class="form-err" role="alert" hidden></p></div>
    <div class="dlg-f"><button type="button" class="btn ghost" data-x>Cancel</button><button type="submit" class="btn ${danger ? 'danger-solid' : ''}">${esc(submit)}</button></div></form>`;
  document.body.append(d);
  const form = $('form', d), btn = $('[type=submit]', d);
  $('[data-x]', d).onclick = () => d.close();
  d.addEventListener('close', () => d.remove());
  form.onsubmit = async ev => { ev.preventDefault(); btn.disabled = true;
    try { await onSubmit(form, d); d.close(); } catch (e) { showFormErrors(form, e); } finally { btn.disabled = false; } };
  d.showModal(); const first = $('input,select,textarea', d); if (first) first.focus();
  return d;
}
const confirmBox = o => new Promise(res => { let ok = false;
  const d = modal({ title: o.title, body: `<p>${o.body}</p>`, submit: o.action, danger: o.danger, onSubmit: async () => { await o.run(); ok = true; } });
  d.addEventListener('close', () => res(ok)); });

const NAV = [['Overview', [['dashboard', 'Dashboard']]], ['Catalogue', [['products', 'Products'], ['categories', 'Categories'], ['suppliers', 'Suppliers']]],
  ['Stock', [['inventory', 'Inventory'], ['transactions', 'Transactions']]], ['Administration', [['reports', 'Reports', 1], ['users', 'Users', 1]]]];

const App = {
  user: null,
  async start(o, fn) {
    try { App.user = await api.get('/api/auth/me'); } catch { location.replace('login.html'); return; }
    if (o.admin && App.user.role !== 'ADMIN') { location.replace('dashboard.html'); return; }
    App.shell(o);
    try { await fn(App.user); } catch (e) { toast(e.message || 'Something went wrong.', 'error'); $('#main').insertAdjacentHTML('beforeend', `<p class="empty">This page could not load: ${esc(e.message)}</p>`); }
  },
  shell({ page, title }) {
    const u = App.user, admin = u.role === 'ADMIN'; document.title = title + ' · Stockroom';
    $('#root').innerHTML = `<div class="shell"><aside class="side" id="side"><a class="brand" href="dashboard.html"><span class="mark"><i></i><i></i><i></i></span>Stockroom</a>
      <nav aria-label="Main">${NAV.map(([g, items]) => { const v = items.filter(i => admin || !i[2]); return v.length ? `<div class="nav-g"><h3>${g}</h3>${v.map(([k, l]) => `<a href="${k}.html" ${k === page ? 'aria-current="page"' : ''}>${l}</a>`).join('')}</div>` : ''; }).join('')}</nav>
      ${CONFIG.MOCK ? `<div class="side-foot"><span>Demo mode: data stays in this browser.</span><button id="reset" type="button">Reset demo data</button></div>` : ''}</aside>
      <div class="content"><header class="top"><button class="btn ghost sm menu-btn" id="menu" type="button" aria-controls="side">Menu</button><h1>${esc(title)}</h1>
      <span class="who">${esc(u.fullName)}<em>${admin ? 'Admin' : 'Staff'}</em></span><button class="btn ghost sm" id="logout" type="button">Log out</button></header><main id="main"></main></div></div>`;
    $('#menu').onclick = () => $('#side').classList.toggle('open');
    $('#main').onclick = () => $('#side').classList.remove('open');
    $('#logout').onclick = async () => { try { await api.post('/api/auth/logout'); } catch {} location.replace('login.html'); };
    const r = $('#reset'); if (r) r.onclick = () => { if (confirm('Reset all demo data and sign out?')) { Mock.reset(); location.replace('login.html'); } };
  }
};
