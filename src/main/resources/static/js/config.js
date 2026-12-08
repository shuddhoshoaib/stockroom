/* Stockroom settings.
   MOCK: false -> talks to the Spring Boot REST API (stockroom-api). This is the default now.
                  Run the frontend with start.bat / start.sh: it serves these files on http://localhost:5500
                  and forwards every /api/... request to the backend on http://localhost:8080, so the browser
                  sees one origin and the session cookie + CSRF token work with no CORS setup.
   MOCK: true  -> old demo mode: runs fully in the browser with localStorage data, no backend needed. */
const CONFIG = {
  MOCK: false,
  BASE: '',            // keep empty: requests go to /api/... on the same origin (the proxy, or Spring Boot itself)
  CURRENCY: 'BDT',
  LOCALE: 'en-BD'
};
