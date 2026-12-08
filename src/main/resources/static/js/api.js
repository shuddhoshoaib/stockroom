/* Single place for every network call. Pages never call fetch() directly.
   Backend contract (stockroom-api, Spring Boot):
   - Session cookie auth (JSESSIONID) set by POST /api/auth/login.
   - CSRF: the server sets an XSRF-TOKEN cookie; every non-GET request must echo it in the X-XSRF-TOKEN header.
   - Errors are JSON: { message, fields? } with status 400/401/403/404/409 (500 for unexpected ones). */
const cookie = n => (document.cookie.match(new RegExp('(?:^|; )' + n + '=([^;]*)')) || [])[1];
const isCsrfError = (status, data) => status === 403 && /security token/i.test(data.message || '');

async function send(url, options, method) {
  const headers = { 'Accept': 'application/json', ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...(options.headers || {}) };
  const xsrf = cookie('XSRF-TOKEN');                       // Spring Security CSRF cookie
  if (method !== 'GET' && xsrf) headers['X-XSRF-TOKEN'] = decodeURIComponent(xsrf);
  const res = await fetch(CONFIG.BASE + url, { ...options, method, headers, credentials: CONFIG.BASE ? 'include' : 'same-origin', cache: 'no-store' });
  if (res.status === 204) return { res, data: null };
  const text = await res.text();
  let data = {};
  try { data = text ? JSON.parse(text) : {}; } catch { data = { message: res.ok ? '' : 'The server sent an unexpected response (' + res.status + ').' }; }
  return { res, data };
}

async function apiRequest(url, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  try {
    if (CONFIG.MOCK) return await Mock.handle(method, url, options.body ? JSON.parse(options.body) : null);
    let { res, data } = await send(url, options, method);
    // No/expired CSRF cookie (e.g. first request after clearing cookies): fetch a fresh token once, then retry.
    if (method !== 'GET' && isCsrfError(res.status, data || {})) {
      await send('/api/auth/me', {}, 'GET').catch(() => {});
      ({ res, data } = await send(url, options, method));
    }
    if (!res.ok) {
      data = data || {};
      const message = data.message || (res.status >= 500 ? 'The server had a problem (' + res.status + '). Check the backend log.' : 'Request failed (' + res.status + ').');
      throw Object.assign(new Error(message), { status: res.status, fields: data.fields || data.errors });
    }
    return data;
  } catch (e) {
    if (e.status === 401 && !/login(\.html)?$/.test(location.pathname)) location.replace('login.html');
    if (!e.status) e.message = /fetch|network|load failed/i.test(e.message) ? 'Can’t reach the server. Check that the backend is running.' : e.message;
    throw e;
  }
}
const api = {
  get: u => apiRequest(u),
  post: (u, b) => apiRequest(u, { method: 'POST', body: JSON.stringify(b || {}) }),
  put: (u, b) => apiRequest(u, { method: 'PUT', body: JSON.stringify(b || {}) }),
  del: u => apiRequest(u, { method: 'DELETE' })
};
