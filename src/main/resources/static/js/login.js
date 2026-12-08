(() => {
  const heights = [[62, 40, 78, 55, 90, 34, 70, 48, 84, 58, 30, 66], [45, 80, 36, 72, 52, 88, 28, 64, 76, 42, 60, 50], [70, 32, 58, 84, 46, 68, 38, 80, 54, 62, 74, 36]], hot = new Set(['0-5', '1-6', '2-1', '1-10']);
  let n = 0;
  document.getElementById('root').innerHTML = `
  <section class="login-art"><div><h2>Know what is on every shelf.</h2><p>Record stock in and out, see what is running low, and trace every change to the person who made it.</p></div>
    <div class="shelves" aria-hidden="true">${heights.map((row, r) => `<div class="shelf">${row.map((h, c) => `<i class="${hot.has(r + '-' + c) ? 'hot' : ''}" style="--h:${h};--n:${n++}"></i>`).join('')}</div>`).join('')}</div></section>
  <section class="login-form"><form id="f" novalidate><h1>Sign in to Stockroom</h1><p class="lead">Use the account your administrator gave you.</p>
    <label class="f"><span>Email</span><input name="email" type="email" autocomplete="username" required autofocus></label>
    <label class="f"><span>Password</span><input name="password" type="password" autocomplete="current-password" required></label>
    <p class="form-err" role="alert" hidden></p><button class="btn block" type="submit">Sign in</button>
    ${CONFIG.MOCK ? `<div class="demo"><span>Demo mode. Pick an account to fill the form:</span><div><button type="button" class="btn ghost sm" data-u="admin@ims.local" data-p="admin123">Admin</button><button type="button" class="btn ghost sm" data-u="staff@ims.local" data-p="staff123">Staff</button></div></div>` : ''}
  </form></section>`;
  const f = document.getElementById('f'), err = f.querySelector('.form-err'), btn = f.querySelector('[type=submit]');
  f.querySelectorAll('[data-u]').forEach(b => b.onclick = () => { f.email.value = b.dataset.u; f.password.value = b.dataset.p; f.password.focus(); });
  api.get('/api/auth/me').then(() => location.replace('dashboard.html')).catch(() => {});
  f.onsubmit = async e => {
    e.preventDefault(); err.hidden = true;
    if (!f.email.value.trim() || !f.password.value) { err.textContent = 'Enter your email and password.'; err.hidden = false; return; }
    btn.disabled = true;
    try { await api.post('/api/auth/login', { email: f.email.value.trim(), password: f.password.value }); location.replace('dashboard.html'); }
    catch (x) { err.textContent = x.message; err.hidden = false; btn.disabled = false; }
  };
})();
