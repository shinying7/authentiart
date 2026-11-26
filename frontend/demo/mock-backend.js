/*
  AuthentiArt DEMO backend. Runs entirely in the browser: it answers the same /api/... calls as the Java server
  (see docs/API.md) so the real frontend can be clicked through without Java. Data lives in localStorage.

  Not used by the real system. Detection here is SIMULATED from the file name:
    name contains "ai", "gen", "midjourney" ...  -> likely AI
    name contains "maybe" or "uncertain"         -> uncertain
    anything else                                -> likely human
*/
(function () {
  const KEY = 'authentiart-demo-v2';
  const SESSION = 'authentiart-demo-session-v2';

  // ---------- storage ----------
  // localStorage first; if the page runs in a frame that blocks it, window.name carries the data between pages.
  let memory = null;
  function load() {
    if (memory) return memory;
    try { const raw = localStorage.getItem(KEY); if (raw) { memory = JSON.parse(raw); return memory; } } catch (e) { /* blocked */ }
    try { if (window.name.indexOf(KEY + '=') === 0) { memory = JSON.parse(window.name.slice(KEY.length + 1)); return memory; } } catch (e) { /* not ours */ }
    memory = seed();
    persist();
    return memory;
  }
  function persist() {
    const text = JSON.stringify(memory);
    try { localStorage.setItem(KEY, text); return; } catch (e) { /* full or blocked */ }
    try { window.name = KEY + '=' + text; } catch (e) { /* keep working in memory */ }
  }

  // Auth normally uses sessionStorage; the demo also keeps it in localStorage so it survives page changes everywhere.
  // The login lives in the same store as the data, so it survives page changes in every kind of frame.
  Auth._get = function (key) {
    const db = load();
    return (db.session && db.session[key]) || '';
  };
  Auth.save = function (data) {
    const db = load();
    db.session = { token: data.token, role: data.role, username: data.username, userId: data.userId };
    persist();
  };
  Auth.clear = function () {
    const db = load();
    db.session = {};
    persist();
  };

  // ---------- helpers ----------
  function pad(n) { return String(n).padStart(2, '0'); }
  function stamp(date) {
    const d = date || new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
  }
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function fakeHash(seed) {
    const r = rng(seed * 7919 + 13);
    let s = '';
    for (let i = 0; i < 64; i++) s += '0123456789abcdef'[Math.floor(r() * 16)];
    return s;
  }
  async function sha256(blob) {
    const buf = await blob.arrayBuffer();
    const digest = await crypto.subtle.digest('SHA-256', buf);
    return Array.prototype.map.call(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
  }

  class DemoError extends Error {
    constructor(code, message, status) { super(message); this.code = code; this.status = status || 400; }
  }

  // ---------- generated artwork for the sample works ----------
  function artSvg(seed, style) {
    const r = rng(seed);
    const W = 800, H = 600;
    let body = '';
    if (style === 'sketch') {
      const paper = ['#f4efe6', '#efeadf', '#f6f1e7'][Math.floor(r() * 3)];
      const ink = ['#22303c', '#3b2a22', '#1f3a4d'][Math.floor(r() * 3)];
      body += '<rect width="800" height="600" fill="' + paper + '"/>';
      const hills = 3 + Math.floor(r() * 2);
      for (let h = 0; h < hills; h++) {
        let d = 'M0 ' + (330 + h * 55);
        for (let x = 0; x <= 800; x += 40) d += ' L' + x + ' ' + (330 + h * 55 + (r() - 0.5) * 70 + Math.sin(x / 90 + h) * 30).toFixed(1);
        body += '<path d="' + d + '" fill="none" stroke="' + ink + '" stroke-width="' + (1.4 + r()).toFixed(1) + '" stroke-linecap="round" stroke-linejoin="round" opacity="0.85"/>';
        for (let k = 0; k < 14; k++) {
          const x = r() * 800, y = 345 + h * 55 + r() * 40;
          body += '<path d="M' + x.toFixed(0) + ' ' + y.toFixed(0) + ' l' + (14 + r() * 16).toFixed(0) + ' ' + (10 + r() * 14).toFixed(0) + '" stroke="' + ink + '" stroke-width="0.9" opacity="0.5"/>';
        }
      }
      const sx = 120 + r() * 560, sy = 110 + r() * 80, sr = 36 + r() * 30;
      let sun = '';
      for (let k = 0; k < 3; k++) {
        const j = k * 1.6;
        sun += '<ellipse cx="' + (sx + (r() - 0.5) * 3).toFixed(1) + '" cy="' + (sy + (r() - 0.5) * 3).toFixed(1) + '" rx="' + (sr + j).toFixed(1) + '" ry="' + (sr - j * 0.4).toFixed(1) + '" fill="none" stroke="' + ink + '" stroke-width="1.2" opacity="0.7"/>';
      }
      body += sun + '<circle cx="' + sx.toFixed(0) + '" cy="' + sy.toFixed(0) + '" r="' + (sr * 0.55).toFixed(0) + '" fill="#e8890c" opacity="0.75"/>';
      for (let k = 0; k < 7; k++) {
        const x = 60 + r() * 680;
        body += '<path d="M' + x.toFixed(0) + ' 470 q' + ((r() - 0.5) * 14).toFixed(0) + ' -40 ' + ((r() - 0.5) * 20).toFixed(0) + ' -' + (70 + r() * 60).toFixed(0) + '" fill="none" stroke="' + ink + '" stroke-width="1.6" stroke-linecap="round"/>';
      }
    } else if (style === 'wash') {
      const paper = ['#f3efe4', '#f7f2e8'][Math.floor(r() * 2)];
      const pal = [['#c9573b', '#e9a23b', '#5c7c6b'], ['#3f6f8f', '#9db9c6', '#e0b25a'], ['#8b4a5e', '#d98c6f', '#46606a']][Math.floor(r() * 3)];
      body += '<defs><filter id="g" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves="3" seed="' + Math.floor(seed) + '"/><feDisplacementMap in="SourceGraphic" scale="46"/><feGaussianBlur stdDeviation="5"/></filter>'
        + '<filter id="p"><feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="' + Math.floor(seed) + '"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.12 0"/></filter></defs>';
      body += '<rect width="800" height="600" fill="' + paper + '"/><g filter="url(#g)">';
      for (let k = 0; k < 7; k++) {
        body += '<ellipse cx="' + (120 + r() * 560).toFixed(0) + '" cy="' + (100 + r() * 400).toFixed(0) + '" rx="' + (90 + r() * 150).toFixed(0) + '" ry="' + (60 + r() * 110).toFixed(0) + '" fill="' + pal[k % 3] + '" opacity="' + (0.35 + r() * 0.3).toFixed(2) + '"/>';
      }
      body += '</g><rect width="800" height="600" filter="url(#p)"/>';
    } else if (style === 'geo') {
      const hue = Math.floor(r() * 360);
      body += '<defs><radialGradient id="b" cx="50%" cy="50%" r="75%"><stop offset="0" stop-color="hsl(' + hue + ',80%,18%)"/><stop offset="1" stop-color="hsl(' + ((hue + 70) % 360) + ',85%,6%)"/></radialGradient>'
        + '<linearGradient id="l" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(' + ((hue + 160) % 360) + ',95%,65%)"/><stop offset="1" stop-color="hsl(' + ((hue + 280) % 360) + ',95%,70%)"/></linearGradient></defs>';
      body += '<rect width="800" height="600" fill="url(#b)"/><g transform="translate(400 300)" fill="none" stroke="url(#l)" stroke-width="1.6">';
      const n = 24;
      for (let k = 0; k < n; k++) {
        body += '<g transform="rotate(' + (k * 360 / n) + ')"><ellipse cx="0" cy="-120" rx="34" ry="120"/><ellipse cx="0" cy="-200" rx="18" ry="64"/></g>';
      }
      body += '<circle r="52"/><circle r="26"/><circle r="250" opacity="0.5"/></g>';
    } else {
      const hue = Math.floor(r() * 360);
      body += '<defs><linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(' + hue + ',70%,14%)"/><stop offset="1" stop-color="hsl(' + ((hue + 60) % 360) + ',80%,30%)"/></linearGradient>';
      for (let k = 0; k < 6; k++) {
        const hh = (hue + k * 47) % 360;
        body += '<radialGradient id="o' + k + '" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="hsl(' + hh + ',100%,88%)"/><stop offset="0.35" stop-color="hsl(' + hh + ',95%,62%)"/><stop offset="1" stop-color="hsl(' + ((hh + 40) % 360) + ',90%,28%)"/></radialGradient>';
      }
      body += '<filter id="s"><feGaussianBlur stdDeviation="14"/></filter></defs><rect width="800" height="600" fill="url(#b)"/>';
      for (let k = 0; k < 6; k++) {
        const x = 110 + r() * 580, y = 110 + r() * 380, rr = 40 + r() * 90;
        body += '<ellipse cx="' + x.toFixed(0) + '" cy="' + (y + rr * 0.95).toFixed(0) + '" rx="' + rr.toFixed(0) + '" ry="' + (rr * 0.22).toFixed(0) + '" fill="#000" opacity="0.35" filter="url(#s)"/>'
          + '<circle cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" r="' + rr.toFixed(0) + '" fill="url(#o' + k + ')"/>';
      }
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '">' + body + '</svg>';
  }
  function artUrl(seed, style) { return 'data:image/svg+xml;utf8,' + encodeURIComponent(artSvg(seed, style)); }

  // ---------- seed data ----------
  function seed() {
    const base = new Date(2026, 10, 24, 9, 12, 0).getTime();
    const at = (min) => stamp(new Date(base + min * 60000));
    const users = [
      { id: 'U001', username: 'admin', password: 'admin123', role: 'ADMIN', date: '2026-11-20' },
      { id: 'U002', username: 'aina', password: 'password123', role: 'CREATOR', date: '2026-11-21' },
      { id: 'U003', username: 'chloe', password: 'password123', role: 'CREATOR', date: '2026-11-21' },
      { id: 'U004', username: 'ben', password: 'password123', role: 'VIEWER', date: '2026-11-22' },
      { id: 'U005', username: 'dev', password: 'password123', role: 'VIEWER', date: '2026-11-22' }
    ];
    const W = (id, owner, name, style, sd, declared, det, conf, status, fin, min, extra) => Object.assign({
      id, ownerId: owner, mediaType: 'PHOTO', originalName: name, art: { style, seed: sd },
      declared, detectedLabel: det, confidence: conf, status, finalLabel: fin, timestamp: at(min),
      hash: fakeHash(sd), heuristicScore: 0, aiScore: 0, aiProbability: 0, usedFallback: false, explanation: '', timesShown: 0, timesWrong: 0
    }, extra || {});
    const media = [
      W('M001', 'U002', 'harbour-sketch.png', 'sketch', 11, 'HUMAN', 'LIKELY_HUMAN', 88, 'VERIFIED', 'HUMAN', 0),
      W('M002', 'U002', 'market-wash.png', 'wash', 12, 'HUMAN', 'LIKELY_HUMAN', 81, 'VERIFIED', 'HUMAN', 35),
      W('M003', 'U002', 'ridge-lines.png', 'sketch', 13, 'HUMAN', 'LIKELY_HUMAN', 84, 'VERIFIED', 'HUMAN', 80),
      W('M004', 'U003', 'prompt-mandala.png', 'geo', 14, 'AI', 'LIKELY_AI', 93, 'VERIFIED', 'AI', 120),
      W('M005', 'U003', 'glass-orbs.png', 'orbs', 15, 'AI', 'LIKELY_AI', 90, 'VERIFIED', 'AI', 160),
      W('M006', 'U003', 'rain-study.png', 'wash', 16, 'HUMAN', 'LIKELY_HUMAN', 72, 'VERIFIED', 'HUMAN', 200),
      W('M007', 'U002', 'dune-fields.png', 'sketch', 17, 'HUMAN', 'LIKELY_HUMAN', 79, 'VERIFIED', 'HUMAN', 240),
      W('M008', 'U003', 'neon-bloom.png', 'geo', 18, 'AI', 'LIKELY_AI', 87, 'VERIFIED', 'AI', 280),
      W('M009', 'U002', 'evening-boats.png', 'wash', 19, 'HUMAN', 'LIKELY_HUMAN', 76, 'VERIFIED', 'HUMAN', 330),
      W('M010', 'U003', 'chrome-garden.png', 'orbs', 20, 'AI', 'LIKELY_AI', 85, 'VERIFIED', 'AI', 380),
      W('M011', 'U003', 'studio-light.png', 'orbs', 21, 'HUMAN', 'LIKELY_AI', 82, 'DISPUTED', 'NONE', 430,
        { explanation: 'Very smooth gradients and highlights that repeat with no sensor noise. Typical of generated images.', aiProbability: 82, aiScore: 85, heuristicScore: 75 }),
      W('M012', 'U002', 'pencil-maybe.png', 'sketch', 22, 'HUMAN', 'UNCERTAIN', 52, 'DISPUTED', 'NONE', 470,
        { explanation: 'Mixed signals: natural line wobble, but the resolution and aspect ratio are common in generated images.', aiProbability: 52, aiScore: 55, heuristicScore: 46 })
    ];
    media.forEach((m) => {
      if (m.status === 'VERIFIED') {
        const ai = m.detectedLabel === 'LIKELY_AI';
        m.aiProbability = ai ? m.confidence : 100 - m.confidence;
        m.aiScore = Math.max(2, Math.min(98, m.aiProbability + (ai ? 3 : -3)));
        m.heuristicScore = Math.max(2, Math.min(98, m.aiProbability - (ai ? 6 : -6)));
        m.explanation = ai ? 'Smooth gradients, symmetric structure and no brush or pen irregularities.' : 'Natural stroke wobble, paper texture and uneven pressure are consistent with hand-made work.';
      }
    });
    const answers = [];
    const ans = (uid, mid, guess, min) => {
      const m = media.find((x) => x.id === mid);
      const aiSaid = m.detectedLabel === 'LIKELY_AI' ? 'AI' : m.detectedLabel === 'LIKELY_HUMAN' ? 'HUMAN' : 'NONE';
      answers.push({ userId: uid, mediaId: mid, guess, correct: guess === m.finalLabel, aiCorrect: aiSaid === m.finalLabel, timestamp: at(min) });
    };
    ans('U004', 'M001', 'HUMAN', 600); ans('U004', 'M004', 'AI', 601); ans('U004', 'M005', 'HUMAN', 602); ans('U004', 'M002', 'HUMAN', 603); ans('U004', 'M008', 'AI', 604);
    ans('U005', 'M001', 'AI', 610); ans('U005', 'M004', 'AI', 611); ans('U005', 'M006', 'HUMAN', 612);
    ans('U003', 'M001', 'HUMAN', 620); ans('U003', 'M002', 'HUMAN', 621);
    media.forEach((m) => {
      const a = answers.filter((x) => x.mediaId === m.id);
      m.timesShown = a.length;
      m.timesWrong = a.filter((x) => !x.correct).length;
    });
    return { users, media, answers, sessions: {}, images: {}, nextMedia: 13, nextUser: 6 };
  }

  // ---------- domain logic ----------
  function userById(db, id) { return db.users.find((u) => u.id === id); }
  function nameOf(db, id) { const u = userById(db, id); return u ? u.username : 'Unknown'; }
  function hasBadge(db, id) {
    const u = userById(db, id);
    return !!u && u.role === 'CREATOR' && db.media.filter((m) => m.ownerId === id && m.status === 'VERIFIED' && m.finalLabel === 'HUMAN').length >= 3;
  }
  function authed(db, headers, query) {
    const token = headers['x-token'] || query.token || '';
    const uid = db.sessions[token];
    const user = uid ? userById(db, uid) : null;
    if (!user) throw new DemoError('UnauthorizedException', 'Your login has expired. Please log in again.', 401);
    return user;
  }
  function needRole(user, roles) {
    if (roles.indexOf(user.role) < 0) throw new DemoError('UnauthorizedException', 'Your account cannot do that.', 403);
  }
  function answered(db, uid, mid) { return db.answers.some((a) => a.userId === uid && a.mediaId === mid); }
  function inPool(m) { return m.status === 'VERIFIED' && (m.finalLabel === 'HUMAN' || m.finalLabel === 'AI'); }
  function hidden(db, m, viewer) {
    return inPool(m) && viewer && viewer.role !== 'ADMIN' && m.ownerId !== viewer.id && !answered(db, viewer.id, m.id);
  }
  function summary(db, m, viewer) {
    const h = hidden(db, m, viewer);
    return {
      id: m.id, mediaType: m.mediaType, originalName: h ? 'Work ' + m.id : m.originalName, creatorName: nameOf(db, m.ownerId),
      creatorHasBadge: hasBadge(db, m.ownerId), declared: h ? 'HIDDEN' : m.declared, detectedLabel: h ? 'HIDDEN' : m.detectedLabel,
      confidence: h ? 0 : m.confidence, status: m.status, finalLabel: h ? 'HIDDEN' : m.finalLabel, timestamp: m.timestamp, labelsHidden: h
    };
  }
  function detail(db, m, viewer) {
    const s = summary(db, m, viewer);
    const h = s.labelsHidden;
    return Object.assign(s, {
      hash: m.hash, heuristicScore: h ? 0 : m.heuristicScore, aiScore: h ? 0 : m.aiScore, aiProbability: h ? 0 : m.aiProbability,
      usedFallback: m.usedFallback, explanation: h ? '' : m.explanation, timesShown: m.timesShown, timesWrong: m.timesWrong
    });
  }
  function simulate(name, hash) {
    const n = name.toLowerCase();
    const byte = parseInt(hash.slice(0, 2), 16);
    let ai;
    if (/(^|[^a-z])(ai|gen|generated|midjourney|dalle|stable|prompt)/.test(n)) ai = 76 + (byte % 18);
    else if (/maybe|uncertain|unsure/.test(n)) ai = 46 + (byte % 12);
    else ai = 8 + (byte % 24);
    const heuristic = Math.max(2, Math.min(98, ai + ((byte % 9) - 4) * 2));
    const api = Math.max(2, Math.min(98, ai + ((byte % 7) - 3)));
    const combined = Math.round(api * 0.7 + heuristic * 0.3);
    let label = 'UNCERTAIN', conf = 100 - Math.abs(combined - 50) * 0 - 0;
    if (combined <= 35) { label = 'LIKELY_HUMAN'; conf = 100 - combined; }
    else if (combined >= 65) { label = 'LIKELY_AI'; conf = combined; }
    else conf = 50 + Math.abs(combined - 50);
    const explanation = label === 'LIKELY_AI'
      ? 'Smooth gradients, uniform detail and no natural noise. Demo result simulated from the file name.'
      : label === 'LIKELY_HUMAN'
        ? 'Natural texture and irregular detail are consistent with hand-made work. Demo result simulated from the file name.'
        : 'Mixed signals: some features look natural and others look generated. Demo result simulated from the file name.';
    return { label, confidence: conf, aiProbability: combined, aiScore: api, heuristicScore: heuristic, explanation };
  }
  function decide(declared, label) {
    if (label === 'UNCERTAIN') return { status: 'DISPUTED', final: 'NONE' };
    if (declared === 'HUMAN') return label === 'LIKELY_HUMAN' ? { status: 'VERIFIED', final: 'HUMAN' } : { status: 'DISPUTED', final: 'NONE' };
    if (declared === 'AI') return label === 'LIKELY_AI' ? { status: 'VERIFIED', final: 'AI' } : { status: 'DISPUTED', final: 'NONE' };
    return { status: 'VERIFIED', final: 'AI_ASSISTED' };
  }
  const DISPUTED_MESSAGE = 'Your declaration does not match the detection result, or the result is uncertain, so the work was sent to an administrator for review.';

  function scoreFor(db, uid) {
    const mine = db.answers.filter((a) => a.userId === uid);
    let total = 0, streak = 0, best = 0, correct = 0, aiCorrect = 0;
    mine.forEach((a) => {
      if (a.correct) { streak++; correct++; total += 10 + 2 * (streak - 1); best = Math.max(best, streak); } else streak = 0;
      if (a.aiCorrect) aiCorrect++;
    });
    return { totalScore: total, currentStreak: streak, bestStreak: best, answered: mine.length, correct, aiCorrect };
  }

  // ---------- image storage ----------
  async function thumbnail(blob) {
    try {
      const bmp = await createImageBitmap(blob);
      const scale = Math.min(1, 720 / Math.max(bmp.width, bmp.height));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(bmp.width * scale));
      c.height = Math.max(1, Math.round(bmp.height * scale));
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      return c.toDataURL('image/jpeg', 0.78);
    } catch (e) {
      return null;
    }
  }
  function validateFile(filename, blob) {
    const ext = (filename.split('.').pop() || '').toLowerCase();
    if (['jpg', 'jpeg', 'png', 'mp4'].indexOf(ext) < 0) throw new DemoError('UnsupportedFileTypeException', 'Only JPG, JPEG, PNG and MP4 files can be registered.');
    const limit = ext === 'mp4' ? 50 * 1024 * 1024 : 10 * 1024 * 1024;
    if (blob.size > limit) throw new DemoError('FileTooLargeException', ext === 'mp4' ? 'Videos can be at most 50 MB.' : 'Images can be at most 10 MB.');
    return ext;
  }

  // ---------- routes ----------
  const routes = {};

  routes['POST /api/register'] = async (ctx) => {
    const { q, db } = ctx;
    const username = q.username || '', password = q.password || '', role = q.role || '';
    if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) throw new DemoError('InvalidInputException', 'Username must be 3 to 20 characters: letters, digits or underscore.');
    if (password.length < 6 || password.length > 64) throw new DemoError('InvalidInputException', 'Password must be 6 to 64 characters.');
    if (role !== 'CREATOR' && role !== 'VIEWER') throw new DemoError('InvalidInputException', 'Choose the account type Creator or Viewer.');
    if (db.users.some((u) => u.username.toLowerCase() === username.toLowerCase())) throw new DemoError('DuplicateUsernameException', 'The username "' + username + '" is already taken.');
    const id = 'U' + String(db.nextUser++).padStart(3, '0');
    db.users.push({ id, username, password, role, date: stamp().slice(0, 10) });
    persist();
    return { userId: id };
  };
  routes['POST /api/login'] = async (ctx) => {
    const { q, db } = ctx;
    const u = db.users.find((x) => x.username.toLowerCase() === (q.username || '').toLowerCase());
    if (!u || u.password !== q.password) throw new DemoError('InvalidLoginException', 'Wrong username or password.');
    const token = Array.prototype.map.call(crypto.getRandomValues(new Uint8Array(24)), (b) => b.toString(16).padStart(2, '0')).join('');
    db.sessions[token] = u.id;
    persist();
    return { token, userId: u.id, username: u.username, role: u.role, homePage: u.role === 'ADMIN' ? 'admin.html' : u.role === 'CREATOR' ? 'upload.html' : 'gallery.html' };
  };
  routes['POST /api/logout'] = async (ctx) => {
    const token = ctx.headers['x-token'];
    if (token) { delete ctx.db.sessions[token]; persist(); }
    return {};
  };
  routes['GET /api/me'] = async (ctx) => {
    const u = authed(ctx.db, ctx.headers, ctx.q);
    const mine = ctx.db.media.filter((m) => m.ownerId === u.id);
    return {
      userId: u.id, username: u.username, role: u.role, registeredDate: u.date, mediaCount: mine.length,
      verifiedHumanCount: mine.filter((m) => m.status === 'VERIFIED' && m.finalLabel === 'HUMAN').length, hasBadge: hasBadge(ctx.db, u.id)
    };
  };

  routes['POST /api/upload'] = async (ctx) => {
    const u = authed(ctx.db, ctx.headers, ctx.q);
    needRole(u, ['CREATOR']);
    const filename = ctx.q.filename || 'upload', declared = ctx.q.declared;
    if (['HUMAN', 'AI', 'AI_ASSISTED'].indexOf(declared) < 0) throw new DemoError('InvalidInputException', 'Say how the work was made before you register it.');
    const blob = ctx.body;
    if (!blob || !blob.size) throw new DemoError('InvalidInputException', 'The file is empty.');
    const ext = validateFile(filename, blob);
    const hash = await sha256(blob);
    const dup = ctx.db.media.filter((m) => m.hash === hash).sort((a, b) => (a.timestamp < b.timestamp ? -1 : 1))[0];
    if (dup) {
      if (dup.ownerId === u.id && dup.status === 'PENDING') {
        ctx.db.media = ctx.db.media.filter((m) => m !== dup);
        delete ctx.db.images[dup.id];
      } else {
        throw new DemoError('DuplicateUploadException', 'This exact file was already registered by ' + nameOf(ctx.db, dup.ownerId) + ' on ' + dup.timestamp.replace('T', ' ') + ' (record ' + dup.id + ').');
      }
    }
    const id = 'M' + String(ctx.db.nextMedia++).padStart(3, '0');
    const item = {
      id, ownerId: u.id, mediaType: 'PHOTO', originalName: filename, declared, detectedLabel: 'UNCERTAIN', confidence: 0,
      status: 'PENDING', finalLabel: 'NONE', timestamp: stamp(), hash, heuristicScore: 0, aiScore: 0, aiProbability: 0,
      usedFallback: false, explanation: '', timesShown: 0, timesWrong: 0
    };
    ctx.db.media.push(item);
    if (ext === 'mp4') {
      persist();
      return { mediaId: id, mediaType: 'PHOTO', status: 'PENDING', needsFrames: true, message: 'Video saved. Capturing frames for analysis.' };
    }
    const url = await thumbnail(blob);
    if (url) ctx.db.images[id] = url;
    const sim = simulate(filename, hash);
    Object.assign(item, { detectedLabel: sim.label, confidence: sim.confidence, aiProbability: sim.aiProbability, aiScore: sim.aiScore, heuristicScore: sim.heuristicScore, explanation: sim.explanation });
    const d = decide(declared, sim.label);
    item.status = d.status; item.finalLabel = d.final;
    persist();
    return { mediaId: id, mediaType: 'PHOTO', status: item.status, needsFrames: false, message: item.status === 'VERIFIED' ? 'Registered and verified.' : DISPUTED_MESSAGE };
  };
  routes['POST /api/upload/frame'] = async (ctx) => {
    const u = authed(ctx.db, ctx.headers, ctx.q);
    const item = ctx.db.media.find((m) => m.id === ctx.q.mediaId && m.ownerId === u.id);
    if (!item) throw new DemoError('InvalidInputException', 'Unknown work.');
    if (String(ctx.q.index) === '0' && ctx.body) {
      const url = await thumbnail(ctx.body);
      if (url) ctx.db.images[item.id] = url;
      persist();
    }
    return { received: 1 + parseInt(ctx.q.index || '0', 10) };
  };
  routes['POST /api/analyze'] = async (ctx) => {
    const u = authed(ctx.db, ctx.headers, ctx.q);
    const item = ctx.db.media.find((m) => m.id === ctx.q.mediaId && m.ownerId === u.id);
    if (!item) throw new DemoError('InvalidInputException', 'Unknown work.');
    const sim = simulate(item.originalName, item.hash);
    Object.assign(item, { detectedLabel: sim.label, confidence: sim.confidence, aiProbability: sim.aiProbability, aiScore: sim.aiScore, heuristicScore: sim.heuristicScore, explanation: sim.explanation });
    const d = decide(item.declared, sim.label);
    item.status = d.status; item.finalLabel = d.final;
    persist();
    return { mediaId: item.id, status: item.status, detectedLabel: item.detectedLabel, confidence: item.confidence, message: item.status === 'VERIFIED' ? 'Registered and verified.' : DISPUTED_MESSAGE };
  };
  routes['GET /api/media/mine'] = async (ctx) => {
    const u = authed(ctx.db, ctx.headers, ctx.q);
    return { items: ctx.db.media.filter((m) => m.ownerId === u.id).sort((a, b) => (a.timestamp < b.timestamp ? 1 : -1)).map((m) => summary(ctx.db, m, u)) };
  };
  routes['GET /api/media/detail'] = async (ctx) => {
    const u = authed(ctx.db, ctx.headers, ctx.q);
    const m = ctx.db.media.find((x) => x.id === ctx.q.id);
    if (!m || !(m.ownerId === u.id || u.role === 'ADMIN' || m.status === 'VERIFIED')) throw new DemoError('UnauthorizedException', 'This report is not available to you.', 403);
    return { item: detail(ctx.db, m, u) };
  };
  routes['GET /api/media/certificate'] = async (ctx) => {
    const u = authed(ctx.db, ctx.headers, ctx.q);
    const m = ctx.db.media.find((x) => x.id === ctx.q.id);
    if (!m) throw new DemoError('InvalidInputException', 'Unknown work.');
    if (m.ownerId !== u.id && u.role !== 'ADMIN') throw new DemoError('UnauthorizedException', 'Only the uploader can download the certificate.', 403);
    return {
      __text: 'AUTHENTIART PROVENANCE CERTIFICATE\n==================================\n'
        + 'Record ID:        ' + m.id + '\nFile name:        ' + m.originalName + '\nFile type:        ' + m.mediaType + '\n'
        + 'Registered by:    ' + nameOf(ctx.db, m.ownerId) + '\nRegistered at:    ' + m.timestamp.replace('T', ' ') + ' (system time)\n'
        + 'SHA-256:          ' + m.hash + '\nDeclared by creator: ' + m.declared + '\n'
        + 'AI detection:     ' + m.detectedLabel + ', confidence ' + m.confidence + ' percent (an estimate)\n'
        + 'Detection notes:  ' + m.explanation + '\n\nDetection results are estimates. A timestamp shows when a file reached AuthentiArt, not when it was made.\n'
    };
  };
  routes['GET /api/gallery'] = async (ctx) => {
    let viewer = null;
    try { viewer = authed(ctx.db, ctx.headers, ctx.q); } catch (e) { viewer = null; }
    const anon = viewer || { id: '', role: 'VIEWER' };
    return { items: ctx.db.media.filter((m) => m.status === 'VERIFIED').sort((a, b) => (a.timestamp < b.timestamp ? 1 : -1)).map((m) => summary(ctx.db, m, anon)) };
  };

  routes['POST /api/lookup'] = async (ctx) => {
    const blob = ctx.body;
    if (!blob || !blob.size) throw new DemoError('InvalidInputException', 'Choose a file to check.');
    const hash = await sha256(blob);
    const hit = ctx.db.media.filter((m) => m.hash === hash).sort((a, b) => (a.timestamp < b.timestamp ? -1 : 1))[0];
    if (!hit) return { found: false, hash };
    return { found: true, mediaId: hit.id, creatorName: nameOf(ctx.db, hit.ownerId), timestamp: hit.timestamp, status: hit.status, hash };
  };

  routes['GET /api/challenge/next'] = async (ctx) => {
    const u = authed(ctx.db, ctx.headers, ctx.q);
    const pool = ctx.db.media.filter((m) => inPool(m) && m.ownerId !== u.id && !answered(ctx.db, u.id, m.id));
    if (pool.length === 0) return { empty: true };
    const m = pool[Math.floor(Math.random() * pool.length)];
    return { empty: false, mediaId: m.id, mediaType: m.mediaType };
  };
  routes['POST /api/challenge/answer'] = async (ctx) => {
    const u = authed(ctx.db, ctx.headers, ctx.q);
    const m = ctx.db.media.find((x) => x.id === ctx.q.mediaId);
    if (!m || !inPool(m) || m.ownerId === u.id) throw new DemoError('InvalidInputException', 'That work is not part of the Challenge.');
    if (ctx.q.guess !== 'HUMAN' && ctx.q.guess !== 'AI') throw new DemoError('InvalidInputException', 'Guess Human or AI.');
    if (answered(ctx.db, u.id, m.id)) throw new DemoError('AlreadyAnsweredException', 'You already answered this work.');
    const aiSaid = m.detectedLabel === 'LIKELY_AI' ? 'AI' : m.detectedLabel === 'LIKELY_HUMAN' ? 'HUMAN' : 'NONE';
    const correct = ctx.q.guess === m.finalLabel;
    const before = scoreFor(ctx.db, u.id);
    ctx.db.answers.push({ userId: u.id, mediaId: m.id, guess: ctx.q.guess, correct, aiCorrect: aiSaid === m.finalLabel, timestamp: stamp() });
    m.timesShown++; if (!correct) m.timesWrong++;
    if (m.timesShown >= 5 && m.timesWrong / m.timesShown >= 0.7) { m.status = 'DISPUTED'; m.finalLabel = 'NONE'; }
    const after = scoreFor(ctx.db, u.id);
    persist();
    return {
      correct, aiCorrect: aiSaid === m.finalLabel, finalLabel: m.finalLabel === 'NONE' ? (ctx.q.guess === 'HUMAN' ? 'AI' : 'HUMAN') : m.finalLabel, detectedLabel: m.detectedLabel, confidence: m.confidence,
      explanation: m.explanation, pointsEarned: after.totalScore - before.totalScore, streak: after.currentStreak, totalScore: after.totalScore
    };
  };
  routes['GET /api/challenge/me'] = async (ctx) => Object.assign({}, scoreFor(ctx.db, authed(ctx.db, ctx.headers, ctx.q).id));
  routes['GET /api/leaderboard'] = async (ctx) => {
    const players = {};
    ctx.db.answers.forEach((a) => { players[a.userId] = true; });
    const rows = Object.keys(players).map((uid) => Object.assign({ uid, username: nameOf(ctx.db, uid) }, scoreFor(ctx.db, uid)))
      .sort((a, b) => b.totalScore - a.totalScore || b.bestStreak - a.bestStreak);
    const total = ctx.db.answers.length;
    const hc = ctx.db.answers.filter((a) => a.correct).length, ac = ctx.db.answers.filter((a) => a.aiCorrect).length;
    return {
      top: rows.slice(0, 10).map((r, i) => ({ rank: i + 1, username: r.username, totalScore: r.totalScore, bestStreak: r.bestStreak, answered: r.answered, accuracy: r.answered ? Math.round(r.correct * 100 / r.answered) : 0 })),
      humanAccuracy: total ? Math.round(hc * 100 / total) : 0, aiAccuracy: total ? Math.round(ac * 100 / total) : 0, totalAnswers: total
    };
  };

  routes['GET /api/admin/disputed'] = async (ctx) => {
    needRole(authed(ctx.db, ctx.headers, ctx.q), ['ADMIN']);
    return { items: ctx.db.media.filter((m) => m.status === 'DISPUTED').map((m) => detail(ctx.db, m, { id: '', role: 'ADMIN' })) };
  };
  routes['POST /api/admin/review'] = async (ctx) => {
    needRole(authed(ctx.db, ctx.headers, ctx.q), ['ADMIN']);
    const m = ctx.db.media.find((x) => x.id === ctx.q.mediaId);
    if (!m || m.status !== 'DISPUTED') throw new DemoError('InvalidInputException', 'That work is not waiting for review.');
    if (ctx.q.decision === 'REJECT') { m.status = 'REJECTED'; m.finalLabel = 'NONE'; }
    else if (ctx.q.decision === 'HUMAN' || ctx.q.decision === 'AI') { m.status = 'VERIFIED'; m.finalLabel = ctx.q.decision; m.timesShown = 0; m.timesWrong = 0; }
    else throw new DemoError('InvalidInputException', 'Decision must be HUMAN, AI or REJECT.');
    persist();
    return { status: m.status, finalLabel: m.finalLabel };
  };
  routes['POST /api/admin/addknown'] = async (ctx) => {
    const u = authed(ctx.db, ctx.headers, ctx.q);
    needRole(u, ['ADMIN']);
    const label = ctx.q.label;
    if (label !== 'HUMAN' && label !== 'AI') throw new DemoError('InvalidInputException', 'Label must be HUMAN or AI.');
    const blob = ctx.body;
    if (!blob || !blob.size) throw new DemoError('InvalidInputException', 'The file is empty.');
    validateFile(ctx.q.filename || 'known.png', blob);
    const hash = await sha256(blob);
    const dup = ctx.db.media.find((m) => m.hash === hash);
    if (dup) throw new DemoError('DuplicateUploadException', 'This exact file was already registered by ' + nameOf(ctx.db, dup.ownerId) + ' (record ' + dup.id + ').');
    const id = 'M' + String(ctx.db.nextMedia++).padStart(3, '0');
    const url = await thumbnail(blob);
    if (url) ctx.db.images[id] = url;
    ctx.db.media.push({
      id, ownerId: u.id, mediaType: 'PHOTO', originalName: ctx.q.filename || 'known.png', declared: label, detectedLabel: label === 'AI' ? 'LIKELY_AI' : 'LIKELY_HUMAN',
      confidence: 99, status: 'VERIFIED', finalLabel: label, timestamp: stamp(), hash, heuristicScore: 50, aiScore: 50, aiProbability: label === 'AI' ? 99 : 1,
      usedFallback: false, explanation: 'Added by an administrator with a known source.', timesShown: 0, timesWrong: 0
    });
    persist();
    return { mediaId: id };
  };
  routes['GET /api/admin/stats'] = async (ctx) => {
    needRole(authed(ctx.db, ctx.headers, ctx.q), ['ADMIN']);
    const db = ctx.db;
    return {
      users: db.users.length, creators: db.users.filter((u) => u.role === 'CREATOR').length, viewers: db.users.filter((u) => u.role === 'VIEWER').length,
      media: db.media.length, verified: db.media.filter((m) => m.status === 'VERIFIED').length, disputed: db.media.filter((m) => m.status === 'DISPUTED').length,
      rejected: db.media.filter((m) => m.status === 'REJECTED').length, pending: db.media.filter((m) => m.status === 'PENDING').length,
      challengeAnswers: db.answers.length, poolHuman: db.media.filter((m) => inPool(m) && m.finalLabel === 'HUMAN').length, poolAi: db.media.filter((m) => inPool(m) && m.finalLabel === 'AI').length
    };
  };

  // ---------- media files ----------
  window.mediaUrl = function (id) {
    const db = load();
    const m = db.media.find((x) => x.id === id);
    if (db.images[id]) return db.images[id];
    if (m && m.art) return artUrl(m.art.seed, m.art.style);
    return 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600"><rect width="800" height="600" fill="#e6e8e3"/></svg>');
  };

  // ---------- fetch interception ----------
  const realFetch = window.fetch.bind(window);
  function json(obj, status) {
    return new Response(JSON.stringify(obj), { status: status || 200, headers: { 'Content-Type': 'application/json' } });
  }
  window.fetch = async function (input, init) {
    const raw = typeof input === 'string' ? input : input.url;
    const url = new URL(raw, location.href);
    if (!url.pathname.startsWith('/api/')) return realFetch(input, init);
    const method = ((init && init.method) || 'GET').toUpperCase();
    const headers = {};
    if (init && init.headers) Object.keys(init.headers).forEach((k) => { headers[k.toLowerCase()] = init.headers[k]; });
    const q = {};
    url.searchParams.forEach((v, k) => { q[k] = v; });
    await new Promise((r) => setTimeout(r, 120 + Math.random() * 140));
    const handler = routes[method + ' ' + url.pathname];
    if (!handler) return json({ ok: false, error: 'NotFound', message: 'Unknown API endpoint.' }, 404);
    try {
      const out = await handler({ db: load(), q, headers, body: init ? init.body : null });
      if (out && out.__text !== undefined) return new Response(out.__text, { status: 200, headers: { 'Content-Type': 'text/plain' } });
      return json(Object.assign({ ok: true }, out));
    } catch (e) {
      if (e instanceof DemoError) return json({ ok: false, error: e.code, message: e.message }, e.status);
      console.error(e);
      return json({ ok: false, error: 'ServerError', message: 'The demo backend hit an error: ' + e.message }, 500);
    }
  };

  // ---------- demo ribbon ----------
  function ribbon() {
    const style = document.createElement('style');
    style.textContent = '.demo-fab{position:fixed;left:1rem;bottom:1rem;z-index:70;font:600 0.82rem/1 var(--font-body,system-ui);display:flex;flex-direction:column;align-items:flex-start;gap:.5rem}'
      + '.demo-fab button.demo-toggle{cursor:pointer;border:0;border-radius:999px;padding:.6rem .95rem;background:#e8890c;color:#1a1000;font:inherit;box-shadow:0 10px 24px -10px rgba(0,0,0,.5)}'
      + '.demo-panel{width:min(21rem,calc(100vw - 2rem));background:#0e1217;color:#d7dce3;border-radius:18px;padding:1rem 1.1rem;font-weight:450;line-height:1.5;box-shadow:0 24px 48px -16px rgba(0,0,0,.6)}'
      + '.demo-panel h4{margin:0 0 .4rem;color:#fff;font:800 1.6rem/1 "Bricolage Grotesque",system-ui,sans-serif}.demo-panel p{margin:0 0 .6rem;max-width:none}.demo-panel code{background:#1c242e;padding:.05rem .35rem;border-radius:6px;color:#fff}'
      + '.demo-panel button{cursor:pointer;border:1px solid #3a4553;background:transparent;color:#fff;border-radius:999px;padding:.4rem .8rem;font:inherit}';
    document.head.appendChild(style);
    const box = document.createElement('div');
    box.className = 'demo-fab';
    box.innerHTML = '<div class="demo-panel" hidden><h4>Demo mode</h4>'
      + '<p>This page runs without the Java server. Everything is stored in your browser, and detection is simulated from the file name.</p>'
      + '<p><b>Accounts</b><br><code>admin</code> / <code>admin123</code> reviews disputes<br><code>aina</code> / <code>password123</code> creator with the badge<br><code>ben</code> / <code>password123</code> viewer</p>'
      + '<p><b>Try this</b><br>Upload a file called <code>photo.png</code> as Human-made: verified. Call it <code>ai-art.png</code> and declare Human-made: disputed, and it appears in the admin queue. Videos show a still frame in the demo.</p>'
      + '<button type="button" id="demoReset">Reset demo data</button></div>'
      + '<button type="button" class="demo-toggle" aria-expanded="false">Demo guide</button>';
    document.body.appendChild(box);
    const panel = box.querySelector('.demo-panel');
    const toggle = box.querySelector('.demo-toggle');
    toggle.addEventListener('click', () => {
      panel.hidden = !panel.hidden;
      toggle.setAttribute('aria-expanded', String(!panel.hidden));
      if (window.gsap && !panel.hidden) window.gsap.from(panel, { y: 16, autoAlpha: 0, duration: 0.45, ease: 'expo.out' });
    });
    box.querySelector('#demoReset').addEventListener('click', () => {
      try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
      try { window.name = ''; } catch (e) { /* ignore */ }
      memory = null;
      location.href = 'index.html';
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ribbon); else ribbon();
})();
