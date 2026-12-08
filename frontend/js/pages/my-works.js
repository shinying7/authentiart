(function () {
  if (!Auth.requireLogin(['CREATOR'])) return;
  const summary = document.getElementById('summary');
  const works = document.getElementById('works');
  const reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGsap = typeof gsap !== 'undefined' && !reduced;
  const BADGE_TARGET = 7;   // same number as MediaManager.BADGE_THRESHOLD

  let items = [];
  let allItems = [];
  let filter = 'ALL';
  let active = -1;          // index of the lit work (changes as soon as the carousel crosses halfway)
  let cards = [];
  let thumbs = [];
  let track = null;

  // carousel position: pos glides towards target every frame, so drag, wheel, keys and buttons all feel the same
  let pos = 0, target = 0, raf = 0, lastT = 0, dragging = false, cardW = 300;

  // ---------- load ----------
  async function load() {
    try {
      const [me, list] = await Promise.all([apiGet('/api/me'), apiGet('/api/media/mine')]);
      renderSummary(me);
      allItems = list.items;
      items = allItems;
      if (items.length === 0) {
        works.innerHTML = '<div class="mw-empty"><svg class="mw-empty-art" viewBox="0 0 120 120" fill="none" aria-hidden="true"><circle cx="60" cy="60" r="46" class="me-ring"/><path d="M36 70c0-16 11-26 24-26s24 10 24 26M43 78c0-11 8-18 17-18s17 7 17 18M50 86c0-6 4-10 10-10s10 4 10 10M60 100v-6" class="me-ridge"/><path d="M20 60h80" class="me-beam"/></svg><h3>No works yet</h3><p>Register your first image or video to get a timestamped record.</p><a class="btn btn-primary" href="upload.html">Register a work</a></div>';
        return;
      }
      renderFilter();
      renderStage();
    } catch (e) {
      works.innerHTML = '<div class="mw-empty"><h3>Could not load your works</h3><p>Check that the backend is running, then reload.</p></div>';
    }
  }

  // ---------- status filter ----------
  function renderFilter() {
    const bar = document.getElementById('mwFilter');
    const order = ['VERIFIED', 'PENDING', 'DISPUTED', 'REJECTED'];
    const counts = {};
    allItems.forEach((it) => { counts[it.status] = (counts[it.status] || 0) + 1; });
    const present = order.filter((s) => counts[s]);
    if (present.length < 2) { bar.hidden = true; return; }
    bar.innerHTML = '<button type="button" class="mw-f is-on" data-f="ALL">All <small>' + allItems.length + '</small></button>'
      + present.map((s) => '<button type="button" class="mw-f mw-s-' + s + '" data-f="' + s + '"><i></i>' + escapeHtml(Labels.status[s] || s) + ' <small>' + counts[s] + '</small></button>').join('');
    bar.hidden = false;
    bar.querySelectorAll('.mw-f').forEach((b) => b.addEventListener('click', () => applyFilter(b.dataset.f)));
  }

  function applyFilter(f) {
    if (f === filter) return;
    filter = f;
    document.querySelectorAll('#mwFilter .mw-f').forEach((b) => b.classList.toggle('is-on', b.dataset.f === f));
    items = f === 'ALL' ? allItems : allItems.filter((it) => it.status === f);
    active = -1;
    renderStage();
  }

  // ---------- stats: big numerals + a segmented badge ring ----------
  function polar(r, deg) {
    const a = deg * Math.PI / 180;
    return (50 + r * Math.cos(a)).toFixed(2) + ' ' + (50 + r * Math.sin(a)).toFixed(2);
  }

  function ringSvg(done) {
    const seg = 360 / BADGE_TARGET, gap = 9, r = 44;
    let track = '', fill = '';
    for (let i = 0; i < BADGE_TARGET; i++) {
      const a0 = -90 + i * seg + gap / 2, a1 = a0 + seg - gap;
      const d = 'M' + polar(r, a0) + ' A' + r + ' ' + r + ' 0 0 1 ' + polar(r, a1);
      track += '<path class="seg-track" d="' + d + '"/>';
      fill += '<path class="seg-fill' + (i < done ? ' want' : '') + '" pathLength="1" style="--n:' + i + '" d="' + d + '"/>';
    }
    return '<svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="mwRingGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffc46b"/><stop offset="1" stop-color="#e8890c"/></linearGradient></defs>' + track + fill + '</svg>';
  }

  function renderSummary(me) {
    const done = Math.min(me.verifiedHumanCount, BADGE_TARGET);
    const left = Math.max(0, BADGE_TARGET - me.verifiedHumanCount);
    summary.innerHTML =
      '<div class="mw-stat"><b data-count="' + me.mediaCount + '">' + (hasGsap ? 0 : me.mediaCount) + '</b><span>works registered</span></div>'
      + '<div class="mw-stat is-human"><b data-count="' + me.verifiedHumanCount + '">' + (hasGsap ? 0 : me.verifiedHumanCount) + '</b><span>verified human-made</span></div>'
      + '<div class="mw-ring-cell"><div class="mw-ring" role="img" aria-label="' + me.verifiedHumanCount + ' of ' + BADGE_TARGET + ' verified human works">' + ringSvg(done)
      + '<div class="mw-ring-num"><span>' + done + '<small>/' + BADGE_TARGET + '</small></span></div></div>'
      + '<div class="mw-ring-text">' + (me.hasBadge
          ? '<span class="creator-badge">Verified Human Creator</span><small>Badge earned.</small>'
          : '<b>' + left + ' more to go</b><small>Get ' + BADGE_TARGET + ' works verified as human-made for the badge.</small>') + '</div></div>';

    const fills = summary.querySelectorAll('.seg-fill.want');
    const lightRing = () => fills.forEach((f) => f.classList.add('on'));
    if (!hasGsap) { lightRing(); return; }
    requestAnimationFrame(() => requestAnimationFrame(lightRing));
    summary.querySelectorAll('[data-count]').forEach((el, k) => {
      const o = { v: 0 }, end = Number(el.dataset.count);
      gsap.to(o, { v: end, duration: 1.4, delay: 0.35 + k * 0.12, ease: 'power3.out', onUpdate: () => { el.textContent = Math.round(o.v); } });
    });
    gsap.from('.mw-stat, .mw-ring-cell', { opacity: 0, y: 24, duration: 0.9, stagger: 0.1, delay: 0.2, ease: 'power3.out', clearProps: 'opacity,transform' });
    gsap.from('.mw-title p', { opacity: 0, y: 14, duration: 0.8, delay: 0.5, ease: 'power3.out', clearProps: 'opacity,transform' });
  }

  // ---------- carousel ----------
  function cardHtml(item, i) {
    const status = Labels.status[item.status] || item.status;
    return '<button type="button" class="mw-card mw-s-' + escapeHtml(item.status) + '" data-i="' + i + '" aria-label="' + escapeHtml(item.originalName) + ', ' + escapeHtml(status) + '">'
      + '<span class="mw-thumb">' + thumbHtml(item) + '</span><span class="mw-dim"></span>'
      + '<span class="mw-card-top"><span class="mw-chip">' + escapeHtml(status) + '</span>'
      + (item.mediaType === 'VIDEO' ? '<span class="mw-chip mw-chip-type">Video</span>' : '') + '</span>'
      + '<span class="mw-card-no">' + pad(i + 1) + '</span></button>';
  }

  const arrowL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5"/></svg>';
  const arrowR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 5.5 16 12l-6.5 6.5"/></svg>';

  function renderStage() {
    works.innerHTML =
      '<div class="mw-track" id="track" role="region" aria-roledescription="carousel" aria-label="Your works">' + items.map(cardHtml).join('') + '</div>'
      + '<div class="mw-cap"><div class="mw-cap-info"><span class="mw-chip" id="capStatus"></span><h2 id="capName"></h2><p id="capMeta"></p></div>'
      + '<div class="mw-cap-side"><div class="mw-count" id="count" aria-live="polite"></div>'
      + '<div class="mw-cap-btns"><button class="mw-arrow" id="prev" type="button" aria-label="Previous work">' + arrowL + '</button>'
      + '<button class="mw-arrow" id="next" type="button" aria-label="Next work">' + arrowR + '</button>'
      + '<button class="mw-open" id="openBtn" type="button">Open work</button></div></div></div>'
      + '<p class="mw-tip">Drag, use the arrow keys, or click a work. Click the centre work to open it.</p>';
    track = document.getElementById('track');
    cards = Array.prototype.slice.call(track.querySelectorAll('.mw-card'));
    thumbs = cards.map((c) => c.querySelector('.mw-thumb'));
    measure();

    // fly in from the right, then settle on the first work
    pos = reduced ? 0 : 2.6; target = 0;
    setActive(0, true);
    render();
    kick();

    document.getElementById('prev').addEventListener('click', () => go(target - 1));
    document.getElementById('next').addEventListener('click', () => go(target + 1));
    document.getElementById('openBtn').addEventListener('click', () => openDetail(active, cards[active]));
    cards.forEach((card) => card.addEventListener('click', onCardClick));
    track.addEventListener('keydown', onTrackKey);
    window.addEventListener('resize', () => { measure(); render(); });
    setupDrag();
    setupWheel();
    if (hasGsap) gsap.from('.mw-cap > *, .mw-tip', { opacity: 0, y: 22, duration: 0.9, stagger: 0.1, delay: 0.5, ease: 'power3.out', clearProps: 'opacity,transform' });
  }

  function measure() { cardW = cards[0].offsetWidth || 300; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function pad(n) { return n < 10 ? '0' + n : String(n); }

  // one frame: every card is placed from its distance (o) to the carousel position
  function render() {
    for (let i = 0; i < cards.length; i++) {
      const o = i - pos, ao = Math.abs(o), sign = o < 0 ? -1 : 1;
      const near = Math.min(ao, 1);
      const x = o * cardW * 0.56 + sign * near * cardW * 0.44;
      const z = -Math.min(ao, 3) * 130;
      const ry = -clamp(o, -1, 1) * 34;
      const s = 1.1 - near * 0.14 - Math.max(0, Math.min(ao, 3) - 1) * 0.03;
      const op = 1 - clamp((ao - 2.4) / 1.4, 0, 1);
      const card = cards[i];
      card.style.transform = 'translate3d(' + x.toFixed(1) + 'px,0,' + z.toFixed(1) + 'px) rotateY(' + ry.toFixed(2) + 'deg) scale(' + s.toFixed(3) + ')';
      card.style.opacity = op.toFixed(3);
      card.style.zIndex = String(100 - Math.round(ao * 10));
      card.style.pointerEvents = op < 0.05 ? 'none' : '';
      card.style.setProperty('--dim', (near * 0.5).toFixed(3));
      thumbs[i].style.transform = 'translate3d(' + (-clamp(o, -2, 2) * 5).toFixed(2) + '%,0,0) scale(1.14)';
    }
    const n = items.length;
    const bar = document.querySelector('#count i');
    if (bar) bar.style.setProperty('--p', n > 1 ? clamp(pos / (n - 1), 0, 1).toFixed(3) : 1);
  }

  function tick(t) {
    const dt = Math.min(0.05, (t - lastT) / 1000 || 0.016);
    lastT = t;
    if (!dragging) {
      pos += (target - pos) * (reduced ? 1 : 1 - Math.exp(-dt * 7));
      if (Math.abs(target - pos) < 0.0006) pos = target;
    }
    render();
    raf = (dragging || pos !== target) ? requestAnimationFrame(tick) : 0;
  }
  function kick() { if (!raf) { lastT = performance.now(); raf = requestAnimationFrame(tick); } }

  function go(i) {
    target = clamp(Math.round(i), 0, items.length - 1);
    setActive(target);
    kick();
  }

  // everything that is not motion: caption, counter, background colour, focus order
  function setActive(i, instant) {
    if (i === active) return;
    active = i;
    const item = items[i];
    const status = Labels.status[item.status] || item.status;
    const chip = document.getElementById('capStatus');
    chip.className = 'mw-chip mw-s-' + item.status;
    chip.textContent = status;
    document.getElementById('capName').textContent = item.originalName;
    document.getElementById('capMeta').textContent = item.id + '  ·  ' + (item.mediaType === 'VIDEO' ? 'Video' : 'Photo') + '  ·  ' + formatTime(item.timestamp);
    document.getElementById('count').innerHTML = pad(i + 1) + '<small>/ ' + pad(items.length) + '</small><i></i>';
    document.getElementById('prev').disabled = i === 0;
    document.getElementById('next').disabled = i === items.length - 1;
    cards.forEach((c, k) => {
      c.classList.toggle('is-active', k === i);
      c.tabIndex = k === i ? 0 : -1;
      c.setAttribute('aria-current', k === i ? 'true' : 'false');
    });
    if (hasGsap && !instant) {
      gsap.fromTo(['#capStatus', '#capName', '#capMeta'], { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.6, stagger: 0.05, ease: 'power3.out', overwrite: true });
    }
  }

  function onCardClick(e) {
    if (track.dataset.moved === '1') { track.dataset.moved = '0'; return; }
    const i = Number(e.currentTarget.dataset.i);
    if (i === active) openDetail(i, e.currentTarget);
    else go(i);
  }

  function onTrackKey(e) {
    const keys = { ArrowLeft: () => go(target - 1), ArrowRight: () => go(target + 1), Home: () => go(0), End: () => go(items.length - 1) };
    if (!keys[e.key]) return;
    e.preventDefault();
    keys[e.key]();
    cards[target].focus({ preventScroll: true });
  }

  function setupDrag() {
    let startX = 0, startPos = 0, down = false, vel = 0, lastX = 0, lastMove = 0;
    track.addEventListener('pointerdown', (e) => {
      if (e.button > 0) return;
      down = true; startX = lastX = e.clientX; startPos = pos; vel = 0; lastMove = performance.now();
      track.dataset.moved = '0';
    });
    window.addEventListener('pointermove', (e) => {
      if (!down) return;
      if (!dragging && Math.abs(e.clientX - startX) > 6) { dragging = true; track.classList.add('is-dragging'); track.dataset.moved = '1'; kick(); }
      if (!dragging) return;
      const step = cardW * 0.8;
      const now = performance.now();
      const dp = (lastX - e.clientX) / step;
      vel = 0.6 * vel + 0.4 * (dp / Math.max(0.008, (now - lastMove) / 1000));
      lastX = e.clientX; lastMove = now;
      // a little rubber-band past the first and last work
      let p = startPos + (startX - e.clientX) / step;
      if (p < 0) p *= 0.35; else if (p > items.length - 1) p = items.length - 1 + (p - (items.length - 1)) * 0.35;
      pos = p;
      setActive(clamp(Math.round(pos), 0, items.length - 1));
    });
    const release = () => {
      if (!down) return;
      down = false;
      if (dragging) {
        dragging = false; track.classList.remove('is-dragging');
        const idle = performance.now() - lastMove > 90;
        go(pos + (idle ? 0 : clamp(vel * 0.16, -1.5, 1.5)));
        setTimeout(() => { track.dataset.moved = '0'; }, 0);
      }
    };
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
  }

  function setupWheel() {
    let lock = 0, acc = 0;
    track.addEventListener('wheel', (e) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;   // vertical wheel keeps scrolling the page
      e.preventDefault();
      acc += e.deltaX;
      const now = Date.now();
      if (Math.abs(acc) > 40 && now - lock > 320) { go(target + (acc > 0 ? 1 : -1)); lock = now; acc = 0; }
    }, { passive: false });
  }

  // ---------- detail panel (the active card grows into it) ----------
  let overlay = null, panel = null, detailIndex = -1, originCard = null, opening = false;

  function isNarrow() { return window.innerWidth <= 820; }

  function finalRect() {
    const m = isNarrow() ? 10 : Math.max(20, Math.round(window.innerWidth * 0.03));
    const w = Math.min(1360, window.innerWidth - m * 2);
    const h = Math.min(isNarrow() ? window.innerHeight - m * 2 : 800, window.innerHeight - m * 2);
    return { left: Math.round((window.innerWidth - w) / 2), top: Math.round((window.innerHeight - h) / 2), width: w, height: h };
  }

  function infoHtml(item) {
    const hidden = item.labelsHidden;
    const detected = hidden ? 'Hidden' : (Labels.detected[item.detectedLabel] || item.detectedLabel);
    const declared = hidden ? 'Hidden' : (Labels.declared[item.declared] || item.declared);
    const confirmed = hidden ? 'Hidden' : (Labels.final[item.finalLabel] || item.finalLabel);
    return '<span class="mw-status mw-s-' + escapeHtml(item.status) + '">' + escapeHtml(Labels.status[item.status] || item.status) + '</span>'
      + '<div><h2>' + escapeHtml(item.originalName) + '</h2><p class="mw-d-id">' + escapeHtml(item.id) + '  ·  ' + (item.mediaType === 'VIDEO' ? 'Video' : 'Photo') + '</p></div>'
      + '<dl class="mw-facts">'
      + '<div><dt>Declared by you</dt><dd>' + escapeHtml(declared) + '</dd></div>'
      + '<div><dt>Detected by the system</dt><dd>' + escapeHtml(detected) + '</dd></div>'
      + '<div><dt>Confirmed class</dt><dd>' + escapeHtml(confirmed) + '</dd></div>'
      + '<div><dt>Registered</dt><dd>' + escapeHtml(formatTime(item.timestamp)) + '</dd></div></dl>'
      + (hidden ? '' : '<div class="mw-conf"><div class="mw-conf-row"><span>Confidence in the detected label</span><b>' + item.confidence + '%</b></div>'
          + '<div class="mw-conf-bar"><i style="--v:' + item.confidence + '"></i></div></div>')
      + '<div class="mw-d-actions"><a class="btn btn-primary" href="report.html?id=' + encodeURIComponent(item.id) + '">Open the detection report</a>'
      + '<button class="btn" type="button" data-cert="' + escapeHtml(item.id) + '">Download certificate</button></div>';
  }

  function mediaHtml(item) {
    if (item.mediaType === 'VIDEO') {
      return '<video class="mw-d-main" src="' + mediaUrl(item.id) + '" controls playsinline preload="metadata"></video>';
    }
    return '<img class="mw-d-bg" src="' + mediaUrl(item.id) + '" alt=""><img class="mw-d-main" src="' + mediaUrl(item.id) + '" alt="Uploaded work ' + escapeHtml(item.id) + '">';
  }

  function fillDetail(i) {
    const item = items[i];
    detailIndex = i;
    panel.querySelector('.mw-d-media').innerHTML = mediaHtml(item);
    const info = panel.querySelector('.mw-d-info');
    info.innerHTML = infoHtml(item);
    info.querySelectorAll('[data-cert]').forEach((button) => {
      button.addEventListener('click', () => downloadWithToken('/api/media/certificate', { id: button.dataset.cert }, 'authentiart-' + button.dataset.cert + '.txt'));
    });
    panel.querySelector('[data-prev]').disabled = i === 0;
    panel.querySelector('[data-next]').disabled = i === items.length - 1;
  }

  function buildOverlay() {
    overlay = document.createElement('div');
    overlay.className = 'mw-detail';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Work details');
    overlay.innerHTML = '<div class="mw-backdrop"></div><div class="mw-panel"><div class="mw-d-media"></div><div class="mw-d-info"></div>'
      + '<button class="mw-d-close" type="button" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>'
      + '<div class="mw-d-nav"><button class="mw-arrow" type="button" data-prev aria-label="Previous work">' + arrowL + '</button>'
      + '<button class="mw-arrow" type="button" data-next aria-label="Next work">' + arrowR + '</button></div></div>';
    document.body.appendChild(overlay);
    panel = overlay.querySelector('.mw-panel');
    overlay.querySelector('.mw-backdrop').addEventListener('click', closeDetail);
    overlay.querySelector('.mw-d-close').addEventListener('click', closeDetail);
    panel.querySelector('[data-prev]').addEventListener('click', () => stepDetail(-1));
    panel.querySelector('[data-next]').addEventListener('click', () => stepDetail(1));
    overlay.addEventListener('wheel', (e) => e.stopPropagation(), { passive: true });
    overlay.addEventListener('touchmove', (e) => e.stopPropagation(), { passive: true });
  }

  function setBox(el, r, radius) {
    el.style.left = r.left + 'px'; el.style.top = r.top + 'px';
    el.style.width = r.width + 'px'; el.style.height = r.height + 'px';
    if (radius !== undefined) el.style.borderRadius = radius + 'px';
  }

  function openDetail(i, card) {
    if (opening) return;
    opening = true;
    originCard = card;
    if (!overlay) buildOverlay();
    fillDetail(i);
    overlay.classList.add('is-open');
    const to = finalRect();
    const narrow = isNarrow();
    const media = panel.querySelector('.mw-d-media');
    const info = panel.querySelector('.mw-d-info');
    const extras = overlay.querySelectorAll('.mw-d-close, .mw-d-nav');
    document.documentElement.style.overflow = 'hidden';

    if (!hasGsap) {
      setBox(panel, to, 28);
      overlay.querySelector('.mw-backdrop').style.opacity = 1;
      if (narrow) media.style.height = '42%'; else media.style.width = '52%';
      info.style.opacity = 1; extras.forEach((x) => { x.style.opacity = 1; });
      card.classList.add('is-hidden-for-open');
      opening = false;
      overlay.querySelector('.mw-d-close').focus();
      return;
    }

    const from = card.getBoundingClientRect();
    setBox(panel, { left: from.left, top: from.top, width: from.width, height: from.height }, 24);
    gsap.set(media, narrow ? { height: '100%', width: '100%' } : { width: '100%', height: '100%' });
    gsap.set(info, { opacity: 0, x: narrow ? 0 : 40, y: narrow ? 40 : 0 });
    gsap.set(extras, { opacity: 0 });
    card.classList.add('is-hidden-for-open');

    const ease = 'power4.inOut';
    const tl = gsap.timeline({ onComplete: () => { opening = false; overlay.querySelector('.mw-d-close').focus(); } });
    tl.to(overlay.querySelector('.mw-backdrop'), { opacity: 1, duration: 0.6, ease: 'power2.out' }, 0)
      .to(panel, { left: to.left, top: to.top, width: to.width, height: to.height, borderRadius: 28, duration: 0.85, ease }, 0)
      .to(media, narrow ? { height: '42%', duration: 0.85, ease } : { width: '52%', duration: 0.85, ease }, 0)
      .to(info, { opacity: 1, x: 0, y: 0, duration: 0.7, ease: 'power3.out' }, 0.5)
      .from(info.children, { opacity: 0, y: 18, duration: 0.6, stagger: 0.07, ease: 'power3.out' }, 0.55)
      .to(extras, { opacity: 1, duration: 0.4 }, 0.75);
    animateConfidence(0.9);
  }

  function animateConfidence(delay) {
    const bar = panel.querySelector('.mw-conf-bar i');
    if (!bar) return;
    if (hasGsap) gsap.to(bar, { scaleX: 1, duration: 1, delay, ease: 'power3.out' });
    else bar.style.transform = 'scaleX(1)';
  }

  function stepDetail(d) {
    const next = detailIndex + d;
    if (next < 0 || next >= items.length || opening) return;
    const info = panel.querySelector('.mw-d-info');
    const media = panel.querySelector('.mw-d-media');
    const swap = () => {
      fillDetail(next);
      go(next);
      originCard.classList.remove('is-hidden-for-open');
      originCard = cards[next];
      originCard.classList.add('is-hidden-for-open');
      if (hasGsap) {
        gsap.fromTo(info.children, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.05, ease: 'power3.out' });
        gsap.fromTo(media, { opacity: 0 }, { opacity: 1, duration: 0.5 });
      }
      animateConfidence(0.25);
    };
    if (hasGsap) {
      gsap.to([info, media], { opacity: 0, duration: 0.2, onComplete: () => { gsap.set(info, { opacity: 1 }); swap(); } });
    } else swap();
  }

  function closeDetail() {
    if (!overlay || !overlay.classList.contains('is-open') || opening) return;
    const card = originCard;
    const finish = () => {
      overlay.classList.remove('is-open');
      card.classList.remove('is-hidden-for-open');
      panel.querySelector('.mw-d-media').innerHTML = '';
      document.documentElement.style.overflow = '';
      card.focus({ preventScroll: true });
    };
    if (!hasGsap) { finish(); return; }
    opening = true;
    const narrow = isNarrow();
    const media = panel.querySelector('.mw-d-media');
    const info = panel.querySelector('.mw-d-info');
    const extras = overlay.querySelectorAll('.mw-d-close, .mw-d-nav');
    const from = card.getBoundingClientRect();
    const ease = 'power4.inOut';
    const tl = gsap.timeline({ onComplete: () => { opening = false; finish(); } });
    tl.to([info, extras], { opacity: 0, duration: 0.25, ease: 'power2.in' }, 0)
      .to(media, narrow ? { height: '100%', duration: 0.7, ease } : { width: '100%', duration: 0.7, ease }, 0.1)
      .to(panel, { left: from.left, top: from.top, width: from.width, height: from.height, borderRadius: 24, duration: 0.7, ease }, 0.1)
      .to(overlay.querySelector('.mw-backdrop'), { opacity: 0, duration: 0.5, ease: 'power2.in' }, 0.25);
  }

  window.addEventListener('keydown', (e) => {
    if (!overlay || !overlay.classList.contains('is-open')) return;
    if (e.key === 'Escape') closeDetail();
    else if (e.key === 'ArrowLeft') stepDetail(-1);
    else if (e.key === 'ArrowRight') stepDetail(1);
  });
  window.addEventListener('resize', () => {
    if (overlay && overlay.classList.contains('is-open') && !opening) {
      setBox(panel, finalRect());
      const media = panel.querySelector('.mw-d-media');
      media.style.width = isNarrow() ? '100%' : '52%';
      media.style.height = isNarrow() ? '42%' : '100%';
    }
  });

  load();
})();
