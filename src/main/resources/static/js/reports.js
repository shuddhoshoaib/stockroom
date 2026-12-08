App.start({ page: 'reports', title: 'Reports', admin: true }, async () => {
  const [stock, low] = await Promise.all([api.get('/api/products?active=true'), api.get('/api/reports/low-stock')]);
  const units = stock.reduce((s, p) => s + p.quantity, 0), worth = stock.reduce((s, p) => s + p.quantity * p.unitPrice, 0);
  $('#main').innerHTML = `<div class="stack">
    <section class="panel"><div class="panel-h"><h2>Low-stock list</h2><span class="sub">${low.length} item${low.length === 1 ? '' : 's'} at or below minimum</span></div>
      ${low.length ? `<div class="tbl-wrap"><table><thead><tr><th>Product</th><th>Supplier</th><th>On hand</th><th class="num">Minimum</th><th>Status</th></tr></thead><tbody>
      ${low.map(p => `<tr><td><strong>${esc(p.name)}</strong><span class="sub">${esc(p.sku)}</span></td><td>${esc(p.supplierName || '-')}</td><td>${levelBar(p)}</td><td class="num">${p.minimumStock}</td><td>${stockChip(p)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="empty">Nothing is below its minimum level.</p>'}</section>
    <section class="panel"><div class="panel-h"><h2>Movement summary</h2>
      <div class="range"><label class="f">From<input type="date" id="from"></label><label class="f">To<input type="date" id="to"></label></div></div>
      <div class="tbl-wrap" id="sum"></div></section>
    <section class="panel"><div class="panel-h"><h2>Current stock</h2><span class="sub">${num(units)} units, valued at ${money(worth)}</span></div>
      <div class="tbl-wrap"><table><thead><tr><th>Product</th><th>Category</th><th>On hand</th><th class="num">Unit price</th><th class="num">Value</th></tr></thead><tbody>
      ${stock.map(p => `<tr><td><strong>${esc(p.name)}</strong><span class="sub">${esc(p.sku)}</span></td><td>${esc(p.categoryName)}</td><td>${levelBar(p)}</td><td class="num">${money(p.unitPrice)}</td><td class="num">${money(p.quantity * p.unitPrice)}</td></tr>`).join('')}</tbody></table></div></section></div>`;
  const from = $('#from'), to = $('#to'); to.value = isoDay(Date.now()); from.value = isoDay(Date.now() - 29 * 864e5);
  async function summary() {
    try { const r = await api.get('/api/reports/movement-summary?' + new URLSearchParams({ from: from.value, to: to.value }));
      $('#sum').innerHTML = r.length ? `<table><thead><tr><th>Product</th><th class="num">Received</th><th class="num">Issued</th><th class="num">Adjusted</th><th class="num">Movements</th></tr></thead><tbody>
      ${r.map(x => `<tr><td><strong>${esc(x.name)}</strong><span class="sub">${esc(x.sku)}</span></td><td class="num">${x.stockIn}</td><td class="num">${x.stockOut}</td><td class="num">${x.adjustment > 0 ? '+' : ''}${x.adjustment}</td><td class="num">${x.transactions}</td></tr>`).join('')}</tbody></table>` : '<p class="empty">No stock moved in this date range.</p>';
    } catch (e) { $('#sum').innerHTML = `<p class="empty">${esc(e.message)}</p>`; } }
  from.onchange = to.onchange = summary; summary();
});
