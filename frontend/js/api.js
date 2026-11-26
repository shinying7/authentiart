/*
  AuthentiArt API helpers.  OWNER: A (Leader). Do not edit; ask A for changes.
  Include on every page BEFORE layout.js:
      <script src="js/api.js"></script>
      <script src="js/layout.js"></script>

  Usage:
      const data = await apiGet('/api/gallery');
      const data = await apiPost('/api/login', { username, password });
      const data = await apiPost('/api/upload', { filename: file.name, declared: 'HUMAN' }, file);  // body = raw bytes / File / Blob
  Errors are thrown as ApiError (code = exception class name, message = text for the user) and shown
  as a toast automatically. Pass { silent: true } as the last argument to skip the toast.
  Business decisions are never made here; the Java backend decides everything.
*/

const Auth = {
  _get(key) {
    try { return sessionStorage.getItem(key) || ''; } catch (e) { return ''; }
  },
  token() { return this._get('token'); },
  role() { return this._get('role'); },
  username() { return this._get('username'); },
  userId() { return this._get('userId'); },
  isLoggedIn() { return this.token() !== ''; },
  save(data) {
    try {
      sessionStorage.setItem('token', data.token);
      sessionStorage.setItem('role', data.role);
      sessionStorage.setItem('username', data.username);
      sessionStorage.setItem('userId', data.userId);
    } catch (e) { /* storage blocked: the user simply has to log in again */ }
  },
  clear() {
    try { sessionStorage.clear(); } catch (e) { /* ignore */ }
  },
  /** Page helper: call at the top of a page script. Returns false (and redirects) when not allowed. */
  requireLogin(roles) {
    if (!this.isLoggedIn()) {
      const page = location.pathname.split('/').pop() || 'index.html';
      location.href = 'login.html?next=' + encodeURIComponent(page);
      return false;
    }
    if (roles && roles.length > 0 && !roles.includes(this.role())) {
      if (window.showToast) showToast('Your account cannot open that page.', 'error');
      setTimeout(() => { location.href = 'index.html'; }, 900);
      return false;
    }
    return true;
  }
};

class ApiError extends Error {
  constructor(code, message, status) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

function buildQuery(params) {
  if (!params) return '';
  const parts = [];
  for (const key of Object.keys(params)) {
    if (params[key] !== undefined && params[key] !== null) {
      parts.push(encodeURIComponent(key) + '=' + encodeURIComponent(params[key]));
    }
  }
  return parts.length ? '?' + parts.join('&') : '';
}

async function apiRequest(method, path, params, body, opts) {
  const options = opts || {};
  const headers = {};
  if (Auth.token()) headers['X-Token'] = Auth.token();
  if (body !== undefined && body !== null) headers['Content-Type'] = 'application/octet-stream';

  let response;
  try {
    response = await fetch(path + buildQuery(params), { method, headers, body });
  } catch (e) {
    const err = new ApiError('NetworkError', 'Cannot reach the server. Check that the Java backend is running.', 0);
    if (!options.silent && window.showToast) showToast(err.message, 'error');
    throw err;
  }

  let data = null;
  try { data = await response.json(); } catch (e) { /* not JSON */ }

  if (!data || data.ok !== true) {
    const err = new ApiError(
      data && data.error ? data.error : 'BadResponse',
      data && data.message ? data.message : 'The server sent an unexpected answer.',
      response.status
    );
    if (response.status === 401 && !options.noRedirect && Auth.isLoggedIn()) {
      Auth.clear();
      location.href = 'login.html';
    }
    if (!options.silent && window.showToast) showToast(err.message, 'error');
    throw err;
  }
  return data;
}

function apiGet(path, params, opts) { return apiRequest('GET', path, params, null, opts); }
function apiPost(path, params, body, opts) { return apiRequest('POST', path, params, body, opts); }

/** URL for <img src> / <video src>: these tags cannot send headers, so the token goes in the URL. */
function mediaUrl(id) {
  return '/api/media/file?id=' + encodeURIComponent(id) + '&token=' + encodeURIComponent(Auth.token());
}

function escapeHtml(text) {
  return String(text === undefined || text === null ? '' : text)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/** '2026-11-26T14:30:00' becomes '26 Nov 2026, 14:30'. */
function formatTime(timestamp) {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(timestamp || '');
  if (!m) return timestamp || '';
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return parseInt(m[3], 10) + ' ' + months[parseInt(m[2], 10) - 1] + ' ' + m[1] + ', ' + m[4] + ':' + m[5];
}

/** Human-friendly names for the enum values in docs/API.md. */
const Labels = {
  declared: { HUMAN: 'Human-made', AI: 'AI-generated', AI_ASSISTED: 'AI-assisted' },
  detected: { LIKELY_HUMAN: 'Likely human', UNCERTAIN: 'Uncertain', LIKELY_AI: 'Likely AI' },
  status: { PENDING: 'Pending', VERIFIED: 'Verified', DISPUTED: 'Disputed', REJECTED: 'Rejected' },
  final: { HUMAN: 'Human-made', AI: 'AI-generated', AI_ASSISTED: 'AI-assisted', NONE: 'Not confirmed' }
};

/** CSS class of the badge for a status or label value. */
function badgeClass(value) {
  switch (value) {
    case 'HUMAN': case 'LIKELY_HUMAN': return 'badge badge-human';
    case 'AI': case 'LIKELY_AI': return 'badge badge-ai';
    case 'VERIFIED': return 'badge badge-verified';
    case 'DISPUTED': return 'badge badge-disputed';
    case 'REJECTED': return 'badge badge-rejected';
    default: return 'badge badge-pending';
  }
}
