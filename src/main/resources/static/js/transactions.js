App.start({ page: 'transactions', title: 'Transactions' }, async () => {
  const qs = new URLSearchParams(location.search), main = $('#main'), p = { q: '', type: '', from: '', to: '', productId: qs.get('productId') || '' };
  main.innerHTML = `<div class="toolbar"><input type="search" id="q" placeholder="Search product, user or note" aria-label="Search">
    <select id="type" aria-label="Type"><option value="">All types</option><option value="STOCK_IN">Stock in</option><option value="STOCK_OUT">Stock out</option><option value="ADJUSTMENT">Adjustment</option></select>
    <label class="f" style="display:flex;align-items:center;gap:6px;font-weight:400">From <input type="date" id="from"></label>
    <label class="f" style="display:flex;align-items:center;gap:6px;font-weight:400">To <input type="date" id="to"></label>
    <span id="scope" class="sub"></span></div>
    <section class="panel"><div class="tbl-wrap" id="tbl"><p class="empty">Loading…</p></div></section>`;
  async function load() {
    try {
      const rows = await api.get('/api/transactions?' + new URLSearchParams(Object.entries(p).filter(([, v]) => v)));
      $('#scope').innerHTML = p.productId ? `Filtered to one product. <a href="transactions.html">Show all</a>` : '';
      $('#tbl').innerHTML = rows.length ? `<table><thead><tr><th>Date</th><th>Product</th><th>Type</th><th class="num">Change</th><th class="num">Before</th><th class="num">After</th><th>User</th><th>Note</th></tr></thead><tbody>
      ${rows.map(t => `<tr><td>${when(t.createdAt)}</td><td><strong>${esc(t.productName)}</strong><span class="sub">${esc(t.sku)}</span></td><td>${typeChip(t.type)}</td>
        <td class="num">${deltaTag(t)}</td><td class="num">${t.previousQuantity}</td><td class="num"><strong>${t.newQuantity}</strong></td><td>${esc(t.userName)}</td><td>${esc(t.note)}</td></tr>`).join('')}</tbody></table>`
        : '<p class="empty">No movements match these filters.</p>';
    } catch (e) { $('#tbl').innerHTML = `<p class="empty">${esc(e.message)}</p>`; }
  }
  $('#q').oninput = debounce(e => { p.q = e.target.value.trim(); load(); });
  ['type', 'from', 'to'].forEach(k => $('#' + k).onchange = e => { p[k] = e.target.value; load(); });
  load();
});
