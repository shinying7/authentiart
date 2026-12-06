/*
  AuthentiArt motion layer (GSAP + Lenis).
  Include after layout.js and ui.js, before the page script. It only decorates: every number, label and
  decision still comes from the Java backend. If GSAP is missing or the visitor prefers reduced motion,
  nothing here runs and the pages read exactly the same, only without movement.

  What it does
    - smooth scrolling (Lenis) wired into ScrollTrigger
    - curtain intro (home page only)
    - headlines rise word by word; cards, tables, stats and panels rise into view once
    - meters fill, numbers count up, seals are stamped, card photos settle
    - magnetic large buttons, nav pill that follows the pointer
    - home page: the specimen (sketch draws, scan line, fingerprint decodes, seal stamps), a marquee that reacts
      to scroll speed, slow aurora lights with pointer parallax
*/
(function () {
  const hasGsap = typeof window.gsap !== 'undefined';
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const api = { enabled: hasGsap && !reduced };
  window.Motion = api;
  if (!api.enabled) {
    api.countUp = function () {};
    api.stamp = function () {};
    return;
  }

  const gsap = window.gsap;
  const ST = window.ScrollTrigger;
  if (ST) gsap.registerPlugin(ST);
  gsap.defaults({ ease: 'power3.out', duration: 0.8 });
  document.documentElement.classList.add('js-motion');

  const EASE_OUT = 'expo.out';
  const EASE_IO = 'expo.inOut';
  const canHover = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // ---------- the curtain: full intro on the first page of a visit, a quick wipe on the next ones ----------
  let fast = false;
  try { fast = sessionStorage.getItem('aa-seen') === '1'; sessionStorage.setItem('aa-seen', '1'); }
  catch (e) { fast = (document.referrer || '').indexOf(location.origin) === 0; }

  // The curtain belongs to the home page only (index.html sets the has-curtain class in its <head>).
  const hasCurtain = document.documentElement.classList.contains('has-curtain');
  const curtain = document.createElement('div');
  curtain.className = 'curtain';
  curtain.setAttribute('aria-hidden', 'true');
  curtain.innerHTML = fast ? '' : '<span>AuthentiArt</span>';
  if (hasCurtain) document.body.appendChild(curtain);
  document.documentElement.classList.add('curtain-ready');
  const INTRO_END = hasCurtain ? (fast ? 0.85 : 1.55) : 0.1; // seconds after load when the page may start moving
  const introLeft = () => Math.max(0, INTRO_END - performance.now() / 1000);

  function playIntro() {
    if (!hasCurtain) return;
    const word = curtain.querySelector('span');
    const tl = gsap.timeline();
    if (word) tl.from(word, { yPercent: 60, autoAlpha: 0, duration: 0.8, ease: EASE_OUT }, 0.05);
    tl.to(curtain, { yPercent: -100, duration: fast ? 0.8 : 1.05, ease: EASE_IO }, fast ? 0.05 : 0.7);
    if (word) tl.to(word, { yPercent: -40, autoAlpha: 0, duration: 0.5, ease: 'power2.in' }, 0.62);
    tl.set(curtain, { display: 'none' });
  }

  // ---------- smooth scroll ----------
  let lenis = null;
  if (typeof window.Lenis === 'function') {
    lenis = new window.Lenis({ lerp: 0.085, wheelMultiplier: 0.95, smoothWheel: true });
    if (ST) lenis.on('scroll', ST.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
    api.lenis = lenis;
  }

  // ---------- numbers ----------
  /** Counts the number inside an element up from `from` (default 0). Keeps a prefix like "+" and a suffix like "%". */
  function countUp(el, from, duration) {
    const text = (el.textContent || '').trim();
    const m = /^([+\-]?)(\d+)(%?)$/.exec(text);
    if (!m) return;
    const target = parseInt(m[2], 10);
    const start = typeof from === 'number' ? from : 0;
    if (start === target) return;
    const state = { v: start };
    el.textContent = m[1] + start + m[3];
    gsap.to(state, {
      v: target, duration: duration || 1.4, ease: 'power3.out',
      onUpdate() { el.textContent = m[1] + Math.round(state.v) + m[3]; },
      onComplete() { el.textContent = text; }
    });
  }

  /** Stamps a seal onto the page: it drops in large and slightly rotated, then settles. */
  function stamp(seal, delay) {
    gsap.fromTo(seal,
      { autoAlpha: 0, scale: 2, rotation: -32 },
      { autoAlpha: 1, scale: 1, rotation: -9, duration: 0.7, delay: delay || 0, ease: 'back.out(2.4)', clearProps: 'visibility' });
  }
  api.countUp = countUp;
  api.stamp = stamp;

  function fillMeter(span) {
    gsap.fromTo(span, { scaleX: 0 }, { scaleX: 1, duration: 1.6, ease: 'expo.inOut', clearProps: 'transform' });
  }

  // ---------- headlines: words rise out of a mask ----------
  function splitWords(el) {
    if (el.dataset.split || el.children.length > 0) return false;
    const text = el.textContent.trim();
    if (!text) return false;
    el.dataset.split = '1';
    el.setAttribute('aria-label', text);
    el.innerHTML = text.split(/\s+/).map((w) => '<span class="w" aria-hidden="true"><span>' + w.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</span></span>').join(' ');
    return true;
  }
  function riseWords(el) {
    const words = el.querySelectorAll('.w > span');
    if (!words.length) return;
    gsap.set(words, { yPercent: 118 });
    const run = () => gsap.to(words, { yPercent: 0, duration: 0.95, stagger: 0.05, ease: EASE_OUT, delay: introLeft() });
    if (ST) ST.create({ trigger: el, start: 'top 92%', once: true, onEnter: run });
    else run();
  }

  // ---------- reveal on scroll (also for content a page script renders later) ----------
  const REVEAL = [
    '.card', '.tag:not(.specimen *)', '.stat-card', '.table', '.empty', '.review-card', '.vs-bar', '.home-vs',
    '.notice', '.toolbar', '.stat-row', '.tabs', '.dropzone', '.section-head', '.report-head', '.lookup-result > *'
  ].join(',');

  function isRendered(el) {
    return !!(el.offsetParent || el.getClientRects().length) && !el.closest('[hidden]');
  }

  const seen = new WeakSet();
  const queue = [];
  let flushScheduled = false;

  function enqueue(el) {
    if (seen.has(el)) return;
    seen.add(el);
    queue.push(el);
    if (!flushScheduled) {
      flushScheduled = true;
      requestAnimationFrame(flush);
    }
  }

  function flush() {
    flushScheduled = false;
    const items = queue.splice(0, queue.length).filter((el) => el.isConnected);
    if (items.length === 0) return;
    const visible = [];
    items.forEach((el) => {
      if (el.matches('.reveal')) { revealPanel(el); return; }
      if (el.closest('.specimen')) return;
      visible.push(el);
    });
    if (visible.length === 0) return;
    gsap.set(visible, { autoAlpha: 0, y: 44 });
    const enter = (batch) => {
      gsap.to(batch, { autoAlpha: 1, y: 0, duration: 0.85, stagger: 0.07, delay: introLeft(), ease: EASE_OUT, clearProps: 'transform,opacity,visibility' });
      batch.forEach((el) => {
        const img = el.querySelector && el.querySelector('.thumb img, .thumb video');
        if (img) gsap.fromTo(img, { scale: 1.28 }, { scale: 1, duration: 1.7, delay: introLeft() + 0.05, ease: EASE_OUT, clearProps: 'transform' });
      });
    };
    if (ST) ST.batch(visible, { start: 'top 95%', once: true, onEnter: enter });
    else enter(visible);
  }

  /** The Challenge answer panel: rises, then its seal is stamped, the points count up and the two verdicts slide in. */
  function revealPanel(panel) {
    const tl = gsap.timeline({ defaults: { ease: EASE_OUT } });
    tl.from(panel, { autoAlpha: 0, y: 50, scale: 0.97, duration: 0.9, clearProps: 'all' });
    const seal = panel.querySelector('.seal');
    if (seal) { gsap.set(seal, { autoAlpha: 0 }); tl.add(() => stamp(seal), 0.15); }
    const points = panel.querySelector('.points');
    if (points) tl.add(() => countUp(points, 0, 1.1), 0.35);
    const sides = panel.querySelectorAll('.versus > div');
    if (sides.length) tl.from(sides, { autoAlpha: 0, y: 24, stagger: 0.14, duration: 0.8, clearProps: 'all' }, 0.45);
    const win = panel.querySelector('.versus .win');
    if (win) tl.fromTo(win, { scale: 0.95 }, { scale: 1, duration: 0.6, ease: 'back.out(3)', clearProps: 'transform' }, 0.85);
  }

  // ---------- magnetic buttons ----------
  function makeMagnetic(btn) {
    if (!canHover || seen.has(btn)) return;
    seen.add(btn);
    btn.classList.add('magnetic');
    const qx = gsap.quickTo(btn, 'x', { duration: 0.6, ease: 'power3.out' });
    const qy = gsap.quickTo(btn, 'y', { duration: 0.6, ease: 'power3.out' });
    btn.addEventListener('mousemove', (e) => {
      const r = btn.getBoundingClientRect();
      qx((e.clientX - (r.left + r.width / 2)) * 0.28);
      qy((e.clientY - (r.top + r.height / 2)) * 0.38 - 2);
    });
    btn.addEventListener('mouseleave', () => { qx(0); qy(0); });
  }

  // ---------- anything that appears anywhere ----------
  function decorate(root) {
    if (root.nodeType !== 1) return;
    const pick = (sel) => (root.matches && root.matches(sel) ? [root] : []).concat(Array.prototype.slice.call(root.querySelectorAll(sel)));

    pick('main h1:not(.lines), main h2').forEach((h) => {
      if (h.closest('.specimen') || !isRendered(h)) return;
      if (splitWords(h)) riseWords(h);
    });

    pick(REVEAL + ',.reveal').forEach((el) => { if (isRendered(el)) enqueue(el); });

    // The Challenge question must be usable at once, so it animates immediately instead of waiting for scroll.
    pick('.challenge-media').forEach((el) => {
      if (seen.has(el)) return;
      seen.add(el);
      gsap.from(el, { autoAlpha: 0, scale: 0.94, filter: 'blur(18px)', duration: 1.3, delay: introLeft(), ease: EASE_OUT, clearProps: 'all' });
    });
    pick('.guess-row .btn').forEach((el, i) => {
      if (seen.has(el)) return;
      seen.add(el);
      gsap.from(el, { autoAlpha: 0, y: 28, duration: 0.9, delay: introLeft() + 0.3 + i * 0.1, ease: EASE_OUT, clearProps: 'transform,opacity,visibility' });
    });

    pick('.btn-lg:not(:disabled)').forEach((b) => { if (isRendered(b)) makeMagnetic(b); });

    pick('.meter > span').forEach((span) => {
      if (span.closest('.specimen') || seen.has(span) || !isRendered(span)) return;
      seen.add(span);
      if (ST) {
        gsap.set(span, { scaleX: 0 });
        ST.create({ trigger: span, start: 'top 96%', once: true, onEnter: () => gsap.delayedCall(introLeft(), () => fillMeter(span)) });
      } else fillMeter(span);
    });

    pick('.stat b, .stat-card b, .vs-row b, [data-count]').forEach((el) => {
      if (el.closest('.specimen') || seen.has(el) || !isRendered(el)) return;
      seen.add(el);
      if (el.closest('.scoreboard')) return; // the Challenge scoreboard re-renders after every answer; the page keeps it still
      if (ST) ST.create({ trigger: el, start: 'top 96%', once: true, onEnter: () => gsap.delayedCall(introLeft(), () => countUp(el)) });
      else countUp(el);
    });

    pick('.seal').forEach((seal) => {
      if (seal.closest('.specimen') || seal.closest('.reveal') || seen.has(seal) || !isRendered(seal)) return;
      seen.add(seal);
      gsap.set(seal, { autoAlpha: 0 });
      stamp(seal, introLeft() + 0.3);
    });

    pick('.toast').forEach((toast) => {
      if (seen.has(toast)) return;
      seen.add(toast);
      gsap.from(toast, { x: 60, autoAlpha: 0, duration: 0.7, ease: EASE_OUT });
    });

    pick('.steps li.is-done').forEach((li) => {
      if (seen.has(li)) return;
      seen.add(li);
      gsap.fromTo(li, { x: -8 }, { x: 0, duration: 0.7, ease: 'back.out(3)', clearProps: 'transform' });
    });
  }

  const observer = new MutationObserver((records) => {
    records.forEach((rec) => {
      if (rec.type === 'attributes') { if (!rec.target.hasAttribute('hidden')) decorate(rec.target); return; }
      rec.addedNodes.forEach(decorate);
    });
  });

  // ---------- header pill follows the pointer ----------
  function setupNav() {
    const nav = document.querySelector('.nav-links');
    if (!nav) return;
    const pill = nav.querySelector('.nav-pill');
    const links = Array.prototype.slice.call(nav.querySelectorAll('a'));
    if (!pill || links.length === 0) return;
    const current = nav.querySelector('a[aria-current="page"]');
    function moveTo(link) {
      gsap.to(pill, { x: link.offsetLeft, width: link.offsetWidth, duration: 0.65, ease: 'expo.out', overwrite: 'auto' });
    }
    function rest() {
      links.forEach((l) => l.classList.remove('hot'));
      if (current) moveTo(current);
      else gsap.to(pill, { width: 0, duration: 0.4, overwrite: 'auto' });
    }
    links.forEach((link) => {
      link.addEventListener('mouseenter', () => {
        links.forEach((l) => l.classList.toggle('hot', l === link));
        if (!current) gsap.set(pill, { x: link.offsetLeft });
        moveTo(link);
      });
      link.addEventListener('focus', () => link.dispatchEvent(new Event('mouseenter')));
    });
    nav.addEventListener('mouseleave', rest);
    nav.addEventListener('focusout', (e) => { if (!nav.contains(e.relatedTarget)) rest(); });
    gsap.fromTo('.site-header .nav', { y: -14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.6, delay: introLeft(), ease: EASE_OUT, clearProps: 'transform' });
  }

  function pageEnter() {
    const rest = document.querySelectorAll('main .page-head > :not(h1), main .auth-aside > :not(h1), main .auth-card > :not(h1)');
    if (rest.length) gsap.from(rest, { y: 18, autoAlpha: 0, duration: 0.9, stagger: 0.09, delay: introLeft() + 0.45, ease: EASE_OUT, clearProps: 'transform,opacity,visibility' });
  }

  // ---------- home: the specimen, aurora ----------
  function setupHome() {
    const frame = document.getElementById('specimenFrame');
    if (!frame) return;
    const hash = document.getElementById('specimenHash');
    const finalHash = hash ? hash.textContent : '';
    const record = document.querySelector('.specimen-record');
    const seal = document.getElementById('specimenSeal');
    const meter = record.querySelector('.meter > span');
    const count = record.querySelector('[data-count]');
    const paths = Array.prototype.slice.call(frame.querySelectorAll('.strokes path'));
    const sun = frame.querySelector('.sun');
    const scan = frame.querySelector('.scanline');
    const crops = frame.querySelectorAll('.crop');

    paths.forEach((p) => {
      const len = p.getTotalLength();
      p.style.strokeDasharray = len;
      p.style.strokeDashoffset = len;
    });

    const glyphs = '0123456789abcdef';
    const scramble = { p: 0 };
    function writeHash() {
      const fixed = Math.floor(scramble.p * finalHash.length);
      let out = finalHash.slice(0, fixed);
      for (let i = fixed; i < finalHash.length; i++) {
        const ch = finalHash[i];
        out += /[0-9a-f]/.test(ch) ? glyphs[Math.floor(Math.random() * 16)] : ch;
      }
      hash.textContent = out;
    }

    gsap.set('.lines, .specimen', { visibility: 'visible' });
    const tl = gsap.timeline({ defaults: { ease: EASE_OUT }, delay: introLeft() });
    tl.from('.lines .line > span', { yPercent: 118, duration: 1.5, stagger: 0.13 }, 0.05)
      .fromTo('[data-hero-fade]', { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 1.1, stagger: 0.12, clearProps: 'transform,opacity,visibility' }, 0.65)
      .from(frame, { autoAlpha: 0, y: 70, scale: 0.95, duration: 1.5 }, 0.2)
      .from(crops, { scale: 0, duration: 0.6, stagger: 0.07, ease: 'back.out(3)' }, 0.9)
      .fromTo(sun, { scale: 0, transformOrigin: '50% 50%' }, { scale: 1, duration: 1.1, ease: 'back.out(1.8)' }, 1.05)
      .to(paths, { strokeDashoffset: 0, duration: 1.5, stagger: 0.11, ease: 'power2.inOut' }, 1.0)
      .fromTo(record, { autoAlpha: 0, y: 56 }, { autoAlpha: 1, y: 0, duration: 1.1 }, 2.3)
      .set(scan, { autoAlpha: 1, y: 0 }, 2.7)
      .to(scan, { y: () => frame.clientHeight - 3, duration: 1.5, ease: 'power1.inOut' }, 2.7)
      .to(scan, { autoAlpha: 0, duration: 0.3 }, 4.1)
      .to(scramble, { p: 1, duration: 1.7, ease: 'power2.in', onUpdate: writeHash, onComplete: () => { hash.textContent = finalHash; } }, 2.8)
      .fromTo(meter, { scaleX: 0 }, { scaleX: 1, duration: 1.4, ease: 'expo.inOut' }, 3.3)
      .add(() => countUp(count, 0, 1.4), 3.3)
      .set(seal, { autoAlpha: 0 }, 0)
      .add(() => stamp(seal), 4.55)
      .fromTo(record, { y: 0 }, { y: 7, duration: 0.07, yoyo: true, repeat: 1, ease: 'power1.inOut' }, 4.72);

    // Click or press on the specimen to run it again.
    frame.style.cursor = 'pointer';
    frame.addEventListener('click', () => {
      paths.forEach((p) => { p.style.strokeDashoffset = p.getTotalLength(); });
      gsap.set(seal, { autoAlpha: 0 });
      tl.seek(1.0);
      tl.play();
    });

    // aurora lights drift on their own and lean toward the pointer
    const lights = gsap.utils.toArray('.aurora i');
    lights.forEach((l, i) => {
      gsap.to(l, { xPercent: i ? 18 : -16, yPercent: i ? -14 : 18, duration: 9 + i * 3, ease: 'sine.inOut', repeat: -1, yoyo: true });
    });
    if (canHover) {
      const hero = document.querySelector('.hero');
      const spec = document.querySelector('.specimen');
      const qs = lights.map((l, i) => ({ x: gsap.quickTo(l, 'x', { duration: 1.6, ease: 'power3.out' }), y: gsap.quickTo(l, 'y', { duration: 1.6, ease: 'power3.out' }), k: i ? -60 : 70 }));
      const sx = gsap.quickTo(spec, 'x', { duration: 1.1, ease: 'power3.out' });
      const sy = gsap.quickTo(spec, 'y', { duration: 1.1, ease: 'power3.out' });
      hero.addEventListener('mousemove', (e) => {
        const nx = e.clientX / window.innerWidth - 0.5, ny = e.clientY / window.innerHeight - 0.5;
        qs.forEach((q) => { q.x(nx * q.k); q.y(ny * q.k); });
        sx(nx * -16); sy(ny * -12);
      });
    }
    // the headline and the lights drift as the page scrolls away
    if (ST) {
      gsap.to('.hero-copy', { yPercent: 14, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
      gsap.to('.aurora', { yPercent: 25, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    }
  }

  // ---------- home: marquee that speeds up and reverses with the scroll ----------
  function setupMarquee() {
    const track = document.querySelector('.marquee-track');
    if (!track) return;
    const loop = gsap.to(track, { xPercent: -50, ease: 'none', duration: 26, repeat: -1 });
    let last = window.scrollY, dir = 1, ts = 1;
    gsap.ticker.add(() => {
      const y = window.scrollY, dy = y - last;
      last = y;
      if (dy !== 0) dir = dy > 0 ? 1 : -1;
      const target = dir * (1 + Math.min(Math.abs(dy) * 0.32, 9));
      ts += (target - ts) * 0.07;
      loop.timeScale(ts);
    });
  }

  // ---------- home: three columns draw their rule ----------
  function setupHow() {
    document.querySelectorAll('.how-item').forEach((item) => {
      gsap.set(item, { '--line': 0 });
      gsap.set(item.children, { autoAlpha: 0, y: 28 });
      const run = () => {
        gsap.to(item, { '--line': 1, duration: 1.5, ease: EASE_IO });
        gsap.to(item.children, { autoAlpha: 1, y: 0, duration: 1.1, stagger: 0.12, delay: 0.25, ease: EASE_OUT, clearProps: 'transform,opacity,visibility' });
      };
      if (ST) ST.create({ trigger: item, start: 'top 90%', once: true, onEnter: run });
      else run();
    });
  }

  function start() {
    try {
      playIntro();
      setupNav();
      pageEnter();
      setupHome();
      setupMarquee();
      setupHow();
      decorate(document.querySelector('main') || document.body);
      document.documentElement.classList.add('pm-ready');
      observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
      if (ST) {
        window.addEventListener('load', () => ST.refresh());
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ST.refresh());
      }
    } catch (e) {
      // Never leave the page hidden because an animation failed.
      document.documentElement.classList.remove('js-motion');
      document.documentElement.classList.add('pm-ready');
      gsap.set(curtain, { display: 'none' });
      gsap.set('*', { clearProps: 'visibility,opacity' });
      console.error('Motion layer stopped:', e);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(start, 0));
  else setTimeout(start, 0);
})();

/* ---------- premium layer: progress bar, hiding header, spotlight borders, image reveal, page transitions ---------- */
(function () {
  'use strict';
  if (!window.Motion || !window.Motion.enabled) return;
  const root = document.documentElement;
  const lenis = window.Motion.lenis;

  // Scroll progress hairline (transform only; page height is cached, never read while scrolling)
  const bar = document.createElement('div');
  bar.className = 'pm-progress';
  document.body.appendChild(bar);
  const header = document.querySelector('.site-header');
  let maxScroll = 1, last = window.scrollY, hidden = false, ticking = false, curY = last;
  function measure() { maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight); }
  measure();
  window.addEventListener('resize', measure);
  window.addEventListener('load', measure);
  if (window.ResizeObserver) new ResizeObserver(measure).observe(document.body);
  function paint() {
    ticking = false;
    bar.style.transform = 'scaleX(' + Math.min(1, Math.max(0, curY / maxScroll)) + ')';
    if (header) {
      const dy = curY - last;
      let want = hidden;
      if (curY < 160 || dy < -3) want = false;
      else if (dy > 8) want = true;
      if (want !== hidden) { hidden = want; header.classList.toggle('pm-hidden', hidden); }
    }
    last = curY;
  }
  function onScroll(y) { curY = y; if (!ticking) { ticking = true; requestAnimationFrame(paint); } }
  if (lenis) lenis.on('scroll', (e) => onScroll(e.scroll));
  else window.addEventListener('scroll', () => onScroll(window.scrollY), { passive: true });
  paint();

  // Spotlight ring on cards only: rect cached on enter, one update per frame
  const SPOT = '.card, .tag, .stat-card, .review-card';
  let hot = null, rect = null, px = 0, py = 0, pending = false;
  function spot() {
    pending = false;
    if (!hot || !rect) return;
    hot.style.setProperty('--mx', (px - rect.left) + 'px');
    hot.style.setProperty('--my', (py - rect.top) + 'px');
  }
  document.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    const el = e.target.closest ? e.target.closest(SPOT) : null;
    if (el !== hot) {
      if (hot) hot.classList.remove('pm-hot');
      hot = el;
      if (el) { el.classList.add('pm-spot', 'pm-hot'); rect = el.getBoundingClientRect(); }
    }
    if (!el) return;
    px = e.clientX; py = e.clientY;
    if (!pending) { pending = true; requestAnimationFrame(spot); }
  }, { passive: true });
  window.addEventListener('scroll', () => { if (hot) rect = hot.getBoundingClientRect(); }, { passive: true });

  // Thumbnails fade and settle in (opacity and transform only)
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      en.target.classList.add('pm-in');
      io.unobserve(en.target);
    });
  }, { threshold: 0.1 }) : null;
  function scanThumbs() {
    if (!io) return;
    document.querySelectorAll('.thumb:not(.pm-thumb)').forEach((t) => {
      t.classList.add('pm-thumb');
      io.observe(t);
      setTimeout(() => t.classList.add('pm-in'), 3000);
    });
  }
  scanThumbs();
  let scanTimer = 0;
  new MutationObserver(() => { clearTimeout(scanTimer); scanTimer = setTimeout(scanThumbs, 120); }).observe(document.body, { childList: true, subtree: true });

  // Page transition: quick fade out, then follow the link
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.target || a.hasAttribute('download')) return;
    let url;
    try { url = new URL(a.href, location.href); } catch (err) { return; }
    if (url.protocol !== location.protocol || url.host !== location.host) return;
    if (url.pathname === location.pathname && url.search === location.search) return;
    e.preventDefault();
    root.classList.add('pm-leaving');
    setTimeout(() => { location.href = url.href; }, 260);
  });
  window.addEventListener('pageshow', () => root.classList.remove('pm-leaving'));
})();
