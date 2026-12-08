App.start({ page: 'inventory', title: 'Inventory' }, async user => {
  const admin = user.role === 'ADMIN', qs = new URLSearchParams(location.search);
  let products = await api.get('/api/products?active=true');
  const MODE = {
    STOCK_IN: { url: '/api/inventory/stock-in', label: 'Stock in', qty: 'Quantity received', field: 'quantity', go: 'Record stock in' },
    STOCK_OUT: { url: '/api/inventory/stock-out', label: 'Stock out', qty: 'Quantity issued', field: 'quantity', go: 'Record stock out' },
    ADJUSTMENT: { url: '/api/inventory/adjustment', label: 'Adjustment', qty: 'Counted quantity', field: 'newQuantity', go: 'Save adjustment' } };
  const modes = Object.keys(MODE).filter(k => admin || k !== 'ADMIN' && k !== 'ADJUSTMENT');
  let type = modes.includes(qs.get('type')) ? qs.get('type') : 'STOCK_IN';
  const main = $('#main');
  if (!products.length) { main.innerHTML = '<p class="empty">There are no active products yet. <a href="products.html">Add a product</a> first.</p>'; return; }
  const first = products.some(p => p.id === Number(qs.get('product'))) ? Number(qs.get('product')) : products[0].id;
  main.innerHTML = `<div class="grid-split">
    <section class="panel pad"><form id="mv" class="stack" style="gap:16px" novalidate>
      <div class="seg" role="group" aria-label="Movement type">${modes.map(k => `<button type="button" data-t="${k}">${MODE[k].label}</button>`).join('')}</div>
      <label class="f"><span>Product</span><select name="productId">${products.map(p => `<option value="${p.id}" ${p.id === first ? 'selected' : ''}>${esc(p.name)} (${esc(p.sku)})</option>`).join('')}</select></label>
      <div class="onhand"><span>On hand <b id="cur"></b></span><span class="after" id="after"></span></div>
      <label class="f" id="qwrap"><span id="qlabel"></span><input type="number" step="1" min="0" inputmode="numeric" autocomplete="off"></label>
      <label class="f"><span>Note <small id="nhint">Optional</small></span><textarea name="note" rows="2" placeholder="Supplier, requester or reason"></textarea></label>
      <p class="form-err" role="alert" hidden></p>
      <button class="btn block" id="go" type="submit"></button></form></section>
    <section class="panel"><div class="panel-h"><h2 id="hh">History</h2><a class="btn ghost sm" id="all" href="transactions.html">All transactions</a></div><div id="hist"></div></section></div>`;
  const form = $('#mv'), sel = form.elements.productId, input = $('#qwrap input'), cur = () => products.find(p => p.id === Number(sel.value));

  function preview() {
    const p = cur(), v = input.value === '' ? null : Number(input.value), el = $('#after'); el.className = 'after';
    $('#cur').textContent = p.quantity;
    if (v === null || !Number.isFinite(v)) { el.textContent = type === 'ADJUSTMENT' ? 'Enter what you counted' : 'Minimum stock: ' + p.minimumStock; return; }
    const next = type === 'STOCK_IN' ? p.quantity + v : type === 'STOCK_OUT' ? p.quantity - v : v;
    if (next < 0) { el.textContent = `Only ${p.quantity} available`; el.classList.add('bad'); return; }
    const d = next - p.quantity; el.textContent = `After: ${next} (${d >= 0 ? '+' : '−'}${Math.abs(d)})`;
  }
  function setType(t) {
    type = t; const m = MODE[t]; input.name = m.field; input.value = ''; input.min = t === 'ADJUSTMENT' ? 0 : 1;
    $$('.seg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === t));
    $('#qlabel').textContent = m.qty; $('#go').textContent = m.go; $('#nhint').textContent = t === 'ADJUSTMENT' ? 'Required: say why the count changed' : 'Optional';
    $$('.err', form).forEach(n => n.remove()); $$('.invalid', form).forEach(n => n.classList.remove('invalid')); preview();
  }
  async function history() {
    const p = cur(); $('#hh').textContent = 'History for ' + p.name; $('#all').href = 'transactions.html?productId=' + p.id;
    const t = (await api.get('/api/transactions?productId=' + p.id)).slice(0, 8);
    $('#hist').innerHTML = t.length ? `<ul class="feed">${t.map(x => `<li>${deltaTag(x)}<div><strong>${x.previousQuantity} to ${x.newQuantity}</strong><span class="sub">${TYPE[x.type][0]} by ${esc(x.userName)}${x.note ? ': ' + esc(x.note) : ''}</span></div><time datetime="${x.createdAt}">${ago(x.createdAt)}</time></li>`).join('')}</ul>` : '<p class="empty">No movements recorded for this product yet.</p>';
  }
  $$('.seg button').forEach(b => b.onclick = () => setType(b.dataset.t));
  sel.onchange = () => { input.value = ''; preview(); history(); };
  input.oninput = preview;
  form.onsubmit = async e => {
    e.preventDefault(); const btn = $('#go'), m = MODE[type], p = cur(); btn.disabled = true;
    try {
      const r = await api.post(m.url, { productId: p.id, [m.field]: input.value === '' ? null : Number(input.value), note: form.elements.note.value });
      toast(`${m.label} recorded. ${p.name} now has ${r.newQuantity}.`);
      Object.assign(p, await api.get('/api/products/' + p.id)); form.elements.note.value = ''; setType(type); await history();
    } catch (err) { showFormErrors(form, err); } finally { btn.disabled = false; }
  };
  setType(type); history();
});
