App.start({ page: 'dashboard', title: 'Dashboard' }, async () => {
  const d = await api.get('/api/dashboard');
  $('#main').innerHTML = `
  <section class="figures panel">
    <div><span>Active products</span><strong>${num(d.productCount)}</strong></div>
    <div><span>Units on hand</span><strong>${num(d.totalUnits)}</strong></div>
    <div class="${d.lowStockCount ? 'alert' : ''}"><span>Low on stock</span><strong>${num(d.lowStockCount)}</strong></div>
    <div><span>Movements in the last 7 days</span><strong>${num(d.movementsLast7Days)}</strong></div>
  </section>
  <div class="grid-2">
    <section class="panel"><div class="panel-h"><h2>Running low</h2><a class="btn ghost sm" href="products.html">All products</a></div>
      ${d.lowStock.length ? `<div class="tbl-wrap"><table><thead><tr><th>Product</th><th>On hand</th><th class="num">Minimum</th><th></th></tr></thead><tbody>
      ${d.lowStock.map(p => `<tr><td><strong>${esc(p.name)}</strong><span class="sub">${esc(p.sku)}</span></td><td>${levelBar(p)}</td><td class="num">${p.minimumStock}</td>
        <td class="act"><a class="btn ghost sm" href="inventory.html?product=${p.id}&type=STOCK_IN">Record delivery</a></td></tr>`).join('')}</tbody></table></div>
      ${d.lowStockCount > d.lowStock.length ? `<div class="panel-f">Showing the ${d.lowStock.length} most urgent of ${d.lowStockCount}. Filter Products by “Low or out of stock” for the rest.</div>` : ''}`
      : `<p class="empty">Everything is above its minimum level.</p>`}
    </section>
    <section class="panel"><div class="panel-h"><h2>Latest movements</h2><a class="btn ghost sm" href="transactions.html">Full history</a></div>
      ${d.recent.length ? `<ul class="feed">${d.recent.map(t => `<li>${deltaTag(t)}<div><strong>${esc(t.productName)}</strong><span class="sub">${TYPE[t.type][0]} by ${esc(t.userName)}</span></div><time datetime="${t.createdAt}">${ago(t.createdAt)}</time></li>`).join('')}</ul>`
      : `<p class="empty">No stock has moved yet. Record a delivery from Inventory.</p>`}
    </section>
  </div>`;
});
