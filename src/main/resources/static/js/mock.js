/* In-browser stand-in for the Spring Boot API. Mirrors the REST contract from the build guide,
   including validation and role checks, and keeps its data in localStorage. Demo only. */
const Mock = (() => {
  const KEY = 'stockroom.demo.v1', SK = 'stockroom.demo.session';
  const mem = {};
  const store = {
    get: k => { try { return localStorage.getItem(k); } catch { return mem[k] ?? null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch { mem[k] = String(v); } },
    del: k => { try { localStorage.removeItem(k); } catch { delete mem[k]; } }
  };
  const err = (status, message, fields) => Object.assign(new Error(message), { status, fields });
  const bad = fields => { throw err(400, 'Please correct the highlighted fields.', fields); };
  const nid = a => a.reduce((m, x) => Math.max(m, x.id), 0) + 1;

  function seed() {
    const now = Date.now(), day = 864e5; let s = 11;
    const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
    const at = d => new Date(now - d * day).toISOString();
    const users = [
      { id: 1, fullName: 'Nusrat Jahan', email: 'admin@ims.local', password: 'admin123', role: 'ADMIN', active: true, createdAt: at(60) },
      { id: 2, fullName: 'Rafi Ahmed', email: 'staff@ims.local', password: 'staff123', role: 'STAFF', active: true, createdAt: at(45) },
      { id: 3, fullName: 'Tania Akter', email: 'tania@ims.local', password: 'staff123', role: 'STAFF', active: true, createdAt: at(30) }];
    const categories = [[1, 'Stationery', 'Paper, pens and desk supplies'], [2, 'Cleaning', 'Janitorial and hygiene'], [3, 'Electronics', 'Cables, batteries and accessories'], [4, 'Pantry', 'Kitchen and refreshments']]
      .map(([id, name, description]) => ({ id, name, description, active: true }));
    const suppliers = [[1, 'Dhaka Paper House', '01711-000111', 'orders@dhakapaper.example', '12 Nilkhet Road, Dhaka'], [2, 'Greenline Traders', '01811-000222', 'sales@greenline.example', '45 Tejgaon I/A, Dhaka'], [3, 'Bitwave Electronics', '01911-000333', 'hello@bitwave.example', 'Level 3, Multiplan Center, Dhaka']]
      .map(([id, name, phone, email, address]) => ({ id, name, phone, email, address, active: true }));
    const P = [['A4 copy paper, 500 sheets', 'PAP-A4-500', 1, 1, 520, 20], ['Ballpoint pens, blue (box of 50)', 'PEN-BLU-50', 1, 1, 390, 10],
      ['Heavy-duty stapler', 'STP-HD-01', 1, 1, 650, 5], ['Whiteboard marker set', 'WBM-SET-04', 1, 1, 280, 12],
      ['Floor cleaner, 5 L', 'CLN-FLR-5L', 2, 2, 740, 8], ['Hand wash refill, 1 L', 'CLN-HW-1L', 2, 2, 320, 15],
      ['Garbage bags, large (roll)', 'CLN-GB-L', 2, 2, 180, 20], ['USB-C cable, 1 m', 'ELE-USBC-1M', 3, 3, 450, 10],
      ['Wireless mouse', 'ELE-MSE-W1', 3, 3, 1250, 6], ['AA batteries (pack of 8)', 'ELE-AA-8', 3, 3, 360, 12],
      ['Tea bags (100 count)', 'PAN-TEA-100', 4, 2, 410, 10], ['Bottled water 500 ml (case of 24)', 'PAN-WTR-24', 4, 2, 480, 10]];
    const outNotes = ['Issued to front office', 'Used by cleaning team', 'Requested by accounts', 'Meeting room refill'];
    const products = [], transactions = [];
    P.forEach(([name, sku, categoryId, supplierId, unitPrice, minimumStock], i) => {
      const p = { id: i + 1, name, sku, description: '', categoryId, supplierId, unitPrice, minimumStock, quantity: 0, active: true };
      const ops = [['STOCK_IN', 21, 'Opening stock']];
      for (let k = 0; k < 3; k++) ops.push([rnd() < .3 ? 'STOCK_IN' : 'STOCK_OUT', 16 - k * 5 - rnd() * 3, null]);
      ops.sort((a, b) => b[1] - a[1]);
      const run = (type, d, note) => {
        const prev = p.quantity; let q;
        if (type === 'STOCK_IN') q = note === 'Opening stock' ? minimumStock * 3 + Math.round(rnd() * minimumStock * 2) : Math.ceil(rnd() * minimumStock * 2) + 2;
        else q = Math.min(prev, Math.ceil(rnd() * prev * .4) + 1);
        if (!q) return;
        p.quantity = type === 'STOCK_IN' ? prev + q : prev - q;
        transactions.push({ productId: p.id, userId: 1 + (rnd() * 3 | 0), type, quantity: q, previousQuantity: prev, newQuantity: p.quantity,
          note: note || (type === 'STOCK_IN' ? 'Supplier delivery' : outNotes[rnd() * 4 | 0]), createdAt: at(d) });
      };
      ops.forEach(o => run(...o));
      if (i % 4 === 1 || i === 6) {
        const target = i === 6 ? 0 : Math.max(0, minimumStock - 1 - (i % 3));
        if (p.quantity > target) { const prev = p.quantity; p.quantity = target;
          transactions.push({ productId: p.id, userId: 2, type: 'STOCK_OUT', quantity: prev - target, previousQuantity: prev, newQuantity: target, note: 'Bulk issue to branch office', createdAt: at(.4 + i / 20) }); }
      }
      products.push(p);
    });
    transactions.sort((a, b) => a.createdAt < b.createdAt ? -1 : 1).forEach((t, i) => t.id = i + 1);
    return { users, categories, suppliers, products, transactions };
  }

  let db;
  const save = () => store.set(KEY, JSON.stringify(db));
  const load = () => { try { db = JSON.parse(store.get(KEY)); } catch { db = null; } if (!db) { db = seed(); save(); } };

  const pub = ({ password, ...u }) => u;
  const pv = p => ({ ...p, categoryName: db.categories.find(c => c.id === p.categoryId)?.name || '', supplierName: db.suppliers.find(s => s.id === p.supplierId)?.name || '' });
  const tv = t => { const p = db.products.find(x => x.id === t.productId), u = db.users.find(x => x.id === t.userId);
    return { ...t, transactionId: t.id, productName: p?.name, sku: p?.sku, userName: u?.fullName }; };
  const match = (o, q) => !q || Object.values(o).some(v => typeof v === 'string' && v.toLowerCase().includes(q.toLowerCase()));
  const byActive = (rows, q) => q.active === 'true' ? rows.filter(r => r.active) : q.active === 'false' ? rows.filter(r => !r.active) : rows;
  const isLow = p => p.quantity <= p.minimumStock;
  const lowList = () => db.products.filter(p => p.active && isLow(p)).sort((a, b) => a.quantity / (a.minimumStock || 1) - b.quantity / (b.minimumStock || 1)).map(pv);
  const int0 = v => v === null || v === undefined || v === '' ? 0 : Number(v);

  function checkProduct(b, selfId, isNew) {
    const f = {}, name = (b.name || '').trim(), sku = (b.sku || '').trim();
    if (!name) f.name = 'Name is required';
    if (!sku) f.sku = 'SKU is required';
    if (b.unitPrice === null || b.unitPrice === undefined || b.unitPrice === '' || !(Number(b.unitPrice) >= 0)) f.unitPrice = 'Enter a price of 0 or more';
    if (!Number.isInteger(int0(b.minimumStock)) || int0(b.minimumStock) < 0) f.minimumStock = 'Enter a whole number, 0 or more';
    if (isNew && (!Number.isInteger(int0(b.quantity)) || int0(b.quantity) < 0)) f.quantity = 'Enter a whole number, 0 or more';
    if (!db.categories.some(c => c.id === Number(b.categoryId) && c.active)) f.categoryId = 'Choose an active category';
    if (b.supplierId && !db.suppliers.some(s => s.id === Number(b.supplierId) && s.active)) f.supplierId = 'Choose an active supplier';
    if (Object.keys(f).length) bad(f);
    if (db.products.some(p => p.sku.toLowerCase() === sku.toLowerCase() && p.id !== selfId)) throw err(409, 'That SKU already belongs to another product.', { sku: 'SKU already in use' });
    return { name, sku, description: (b.description || '').trim(), categoryId: Number(b.categoryId), supplierId: b.supplierId ? Number(b.supplierId) : null,
      unitPrice: Number(b.unitPrice), minimumStock: int0(b.minimumStock) };
  }
  function checkNamed(list, b, selfId, label) {
    const name = (b.name || '').trim();
    if (!name) bad({ name: 'Name is required' });
    if (list.some(x => x.name.toLowerCase() === name.toLowerCase() && x.id !== selfId)) throw err(409, `A ${label} with that name already exists.`, { name: 'Name already in use' });
    return name;
  }
  function checkUser(b, selfId, isNew) {
    const f = {}, email = (b.email || '').trim();
    if (!(b.fullName || '').trim()) f.fullName = 'Full name is required';
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) f.email = 'Enter a valid email address';
    if (!['ADMIN', 'STAFF'].includes(b.role)) f.role = 'Choose a role';
    if ((isNew || b.password) && String(b.password || '').length < 8) f.password = 'Use at least 8 characters';
    if (Object.keys(f).length) bad(f);
    if (db.users.some(u => u.email.toLowerCase() === email.toLowerCase() && u.id !== selfId)) throw err(409, 'That email is already in use.', { email: 'Email already in use' });
    return { fullName: b.fullName.trim(), email, role: b.role };
  }
  function move(type, b, me) {
    const p = db.products.find(x => x.id === Number(b.productId));
    if (!p) throw err(404, 'Product not found.');
    if (!p.active) throw err(409, 'This product is inactive. Reactivate it before recording stock.');
    const prev = p.quantity; let next, qty;
    if (type === 'ADJUSTMENT') {
      next = Number(b.newQuantity);
      if (b.newQuantity === '' || b.newQuantity == null || !Number.isInteger(next) || next < 0) throw err(400, 'Counted quantity must be a whole number, 0 or more.', { newQuantity: 'Enter the counted quantity' });
      if (!(b.note || '').trim()) throw err(400, 'A reason is required for adjustments.', { note: 'Say why the count changed' });
      if (next === prev) throw err(400, 'The count matches the recorded quantity, so there is nothing to adjust.', { newQuantity: 'Same as recorded quantity' });
      qty = Math.abs(next - prev);
    } else {
      qty = Number(b.quantity);
      if (!Number.isInteger(qty) || qty <= 0) throw err(400, 'Quantity must be a whole number above zero.', { quantity: 'Enter a quantity above 0' });
      if (type === 'STOCK_OUT' && qty > prev) throw err(409, `Only ${prev} on hand. You can't issue ${qty}.`, { quantity: `Only ${prev} available` });
      next = type === 'STOCK_IN' ? prev + qty : prev - qty;
    }
    p.quantity = next;
    const t = { id: nid(db.transactions), productId: p.id, userId: me.id, type, quantity: qty, previousQuantity: prev, newQuantity: next, note: (b.note || '').trim(), createdAt: new Date().toISOString() };
    db.transactions.push(t); save();
    return { transactionId: t.id, productId: p.id, type, quantity: qty, previousQuantity: prev, newQuantity: next, createdAt: t.createdAt };
  }

  async function handle(method, url, body) {
    await new Promise(r => setTimeout(r, 80));
    load();
    const [path, qs] = url.split('?'), q = Object.fromEntries(new URLSearchParams(qs || ''));
    const [res, a, b2] = path.replace(/^\/api\//, '').split('/'), id = /^\d+$/.test(a || '') ? Number(a) : null;
    body = body || {};
    if (res === 'auth') {
      if (a === 'login') {
        const u = db.users.find(x => x.active && x.email.toLowerCase() === String(body.email || '').trim().toLowerCase() && x.password === body.password);
        if (!u) throw err(401, 'Email or password is incorrect.');
        store.set(SK, u.id); return pub(u);
      }
      if (a === 'logout') { store.del(SK); return null; }
      const u = db.users.find(x => x.id === Number(store.get(SK)) && x.active);
      if (!u) throw err(401, 'Please sign in to continue.');
      return pub(u);
    }
    const me = db.users.find(x => x.id === Number(store.get(SK)) && x.active);
    if (!me) throw err(401, 'Please sign in to continue.');
    const admin = me.role === 'ADMIN', need = () => { if (!admin) throw err(403, 'Only administrators can do this.'); };
    const M = method.toUpperCase();

    if (res === 'dashboard') {
      const act = db.products.filter(p => p.active), wk = Date.now() - 7 * 864e5;
      return { productCount: act.length, totalUnits: act.reduce((s, p) => s + p.quantity, 0), lowStockCount: lowList().length,
        movementsLast7Days: db.transactions.filter(t => new Date(t.createdAt) > wk).length,
        lowStock: lowList().slice(0, 6), recent: [...db.transactions].reverse().slice(0, 7).map(tv) };
    }
    if (res === 'products') {
      if (M === 'GET' && id) { const p = db.products.find(x => x.id === id); if (!p) throw err(404, 'Product not found.'); return pv(p); }
      if (M === 'GET') {
        let r = byActive(db.products, q).map(pv);
        if (q.categoryId) r = r.filter(p => p.categoryId === Number(q.categoryId));
        if (q.low === 'true') r = r.filter(isLow);
        return r.filter(p => match(p, q.q)).sort((x, y) => x.name.localeCompare(y.name));
      }
      if (M === 'POST') {
        const d = checkProduct(body, null, true), p = { id: nid(db.products), ...d, quantity: 0, active: true };
        db.products.push(p);
        const qty = int0(body.quantity);
        if (qty > 0) { p.quantity = qty; db.transactions.push({ id: nid(db.transactions), productId: p.id, userId: me.id, type: 'STOCK_IN', quantity: qty, previousQuantity: 0, newQuantity: qty, note: 'Opening stock', createdAt: new Date().toISOString() }); }
        save(); return pv(p);
      }
      const p = db.products.find(x => x.id === id); if (!p) throw err(404, 'Product not found.');
      if (M === 'PUT') { Object.assign(p, checkProduct(body, id, false)); if (admin && typeof body.active === 'boolean') p.active = body.active; save(); return pv(p); }
      if (M === 'DELETE') { need(); if (db.transactions.some(t => t.productId === id)) p.active = false; else db.products = db.products.filter(x => x.id !== id); save(); return null; }
    }
    if (res === 'categories' || res === 'suppliers') {
      const cat = res === 'categories', list = db[res], label = cat ? 'category' : 'supplier';
      const view = r => cat ? { ...r, productCount: db.products.filter(p => p.categoryId === r.id && p.active).length } : r;
      if (M === 'GET') return byActive(list, q).filter(r => match(r, q.q)).map(view).sort((x, y) => x.name.localeCompare(y.name));
      need();
      if (M === 'POST') { const name = checkNamed(list, body, null, label); const r = cat ? { id: nid(list), name, description: (body.description || '').trim(), active: true }
        : { id: nid(list), name, phone: body.phone || '', email: body.email || '', address: body.address || '', active: true }; list.push(r); save(); return r; }
      const r = list.find(x => x.id === id); if (!r) throw err(404, `${label[0].toUpperCase() + label.slice(1)} not found.`);
      if (M === 'PUT') { const name = checkNamed(list, body, id, label); Object.assign(r, cat ? { name, description: (body.description || '').trim() } : { name, phone: body.phone || '', email: body.email || '', address: body.address || '' });
        if (typeof body.active === 'boolean') { if (cat && !body.active && r.active && db.products.some(p => p.categoryId === id && p.active)) throw err(409, 'Move or deactivate this category’s products first.'); r.active = body.active; } save(); return r; }
      if (M === 'DELETE') { const n = cat ? db.products.filter(p => p.categoryId === id && p.active).length : 0;
        if (n) throw err(409, `${r.name} is used by ${n} active product${n > 1 ? 's' : ''}. Move them to another category first.`); r.active = false; save(); return null; }
    }
    if (res === 'users') {
      need();
      if (M === 'GET') return byActive(db.users, q).map(pub).filter(u => match(u, q.q)).sort((x, y) => x.fullName.localeCompare(y.fullName));
      if (M === 'POST') { const u = { id: nid(db.users), ...checkUser(body, null, true), password: body.password, active: true, createdAt: new Date().toISOString() }; db.users.push(u); save(); return pub(u); }
      const u = db.users.find(x => x.id === id); if (!u) throw err(404, 'User not found.');
      if (M === 'PUT') { const d = checkUser(body, id, false);
        if (id === me.id && (body.active === false || d.role !== 'ADMIN')) throw err(409, 'You can’t deactivate or demote your own account.');
        Object.assign(u, d); if (body.password) u.password = body.password; if (typeof body.active === 'boolean') u.active = body.active; save(); return pub(u); }
    }
    if (res === 'inventory' && M === 'POST') {
      if (a === 'adjustment') need();
      return move({ 'stock-in': 'STOCK_IN', 'stock-out': 'STOCK_OUT', adjustment: 'ADJUSTMENT' }[a], body, me);
    }
    if (res === 'transactions' && M === 'GET') {
      const from = q.from ? new Date(q.from + 'T00:00:00') : null, to = q.to ? new Date(q.to + 'T23:59:59.999') : null;
      return [...db.transactions].reverse().filter(t => (!q.productId || t.productId === Number(q.productId)) && (!q.type || t.type === q.type)
        && (!from || new Date(t.createdAt) >= from) && (!to || new Date(t.createdAt) <= to)).map(tv).filter(t => match(t, q.q)).slice(0, 500);
    }
    if (res === 'reports' && a === 'low-stock') return lowList();
    if (res === 'reports' && a === 'movement-summary') {
      need();
      const from = q.from ? new Date(q.from + 'T00:00:00') : 0, to = q.to ? new Date(q.to + 'T23:59:59.999') : new Date(8.64e15), rows = {};
      db.transactions.filter(t => new Date(t.createdAt) >= from && new Date(t.createdAt) <= to).forEach(t => {
        const r = rows[t.productId] ||= { productId: t.productId, stockIn: 0, stockOut: 0, adjustment: 0, transactions: 0 };
        if (t.type === 'STOCK_IN') r.stockIn += t.quantity; else if (t.type === 'STOCK_OUT') r.stockOut += t.quantity; else r.adjustment += t.newQuantity - t.previousQuantity;
        r.transactions++; });
      return Object.values(rows).map(r => { const p = db.products.find(x => x.id === r.productId); return { ...r, name: p.name, sku: p.sku }; }).sort((x, y) => y.transactions - x.transactions);
    }
    throw err(404, 'That endpoint does not exist.');
  }
  return { handle, reset() { store.del(KEY); store.del(SK); } };
})();
if (typeof module !== 'undefined') module.exports = Mock;
