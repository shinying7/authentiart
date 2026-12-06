/*
  AuthentiArt page layout.
  Renders the header (navigation, user, logout) and the footer on every page, and provides showToast().
  Needs js/api.js to be loaded first.
*/

function showToast(message, type) {
  let region = document.querySelector('.toast-region');
  if (!region) {
    region = document.createElement('div');
    region.className = 'toast-region';
    region.setAttribute('role', 'status');
    region.setAttribute('aria-live', 'polite');
    document.body.appendChild(region);
  }
  const toast = document.createElement('div');
  toast.className = 'toast' + (type ? ' toast-' + type : '');
  toast.textContent = message;
  region.appendChild(toast);
  setTimeout(() => toast.remove(), 5000);
}

(function () {
  function navLinks() {
    const links = [
      ['gallery.html', 'Gallery'],
      ['challenge.html', 'Challenge'],
      ['leaderboard.html', 'Leaderboard'],
      ['lookup.html', 'Lookup']
    ];
    if (Auth.role() === 'CREATOR') {
      links.push(['upload.html', 'Upload']);
      links.push(['my-works.html', 'My works']);
    }
    if (Auth.role() === 'ADMIN') {
      links.push(['admin.html', 'Admin']);
    }
    const current = location.pathname.split('/').pop() || 'index.html';
    return links.map(([href, label]) =>
      '<a href="' + href + '"' + (href === current ? ' aria-current="page"' : '') + '>' + label + '</a>'
    ).join('');
  }

  function userArea() {
    if (!Auth.isLoggedIn()) {
      return '<a class="btn btn-quiet btn-sm" href="login.html">Log in</a>'
           + '<a class="btn btn-primary btn-sm" href="register.html">Register</a>';
    }
    return '<span class="who">' + escapeHtml(Auth.username()) + '</span>'
         + '<span class="creator-badge" id="navBadge" hidden>Verified Human Creator</span>'
         + '<button class="btn btn-quiet btn-sm" id="logoutButton" type="button">Log out</button>';
  }

  /** Puts the dark pill behind the current page's link (no link is current on the home page: the pill hides). */
  function placePill() {
    const nav = document.querySelector('.nav-links');
    if (!nav) return;
    const pill = nav.querySelector('.nav-pill');
    const current = nav.querySelector('a[aria-current="page"]');
    if (!current) { pill.style.width = '0px'; return; }
    pill.style.width = current.offsetWidth + 'px';
    pill.style.transform = 'translateX(' + current.offsetLeft + 'px)';
  }

  function render() {
    const header = document.createElement('header');
    header.className = 'site-header';
    header.innerHTML =
      '<div class="container nav">'
      + '<a class="brand" href="index.html"><span class="brand-mark" aria-hidden="true"></span>AuthentiArt</a>'
      + '<nav class="nav-links" aria-label="Main"><span class="nav-pill" aria-hidden="true"></span>' + navLinks() + '</nav>'
      + '<div class="nav-user">' + userArea() + '</div>'
      + '</div>';
    document.body.insertBefore(header, document.body.firstChild);

    const footer = document.createElement('footer');
    footer.className = 'site-footer';
    footer.innerHTML = '<div class="container"><div class="foot-brand">AuthentiArt</div><p>AuthentiArt is a Universiti Malaya FOP project. '
      + 'Detection results are estimates, and an upload time shows when a file reached AuthentiArt, '
      + 'not when it was made.</p></div>';
    document.body.appendChild(footer);

    placePill();
    window.addEventListener('resize', placePill);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(placePill);

    const logout = document.getElementById('logoutButton');
    if (logout) {
      logout.addEventListener('click', async () => {
        try { await apiPost('/api/logout', null, null, { silent: true, noRedirect: true }); } catch (e) { /* ignore */ }
        Auth.clear();
        location.href = 'index.html';
      });
      // Show the Verified Human Creator badge when the backend says the user has it.
      apiGet('/api/me', null, { silent: true, noRedirect: true })
        .then((me) => { if (me.hasBadge) document.getElementById('navBadge').hidden = false; })
        .catch(() => { /* /api/me may not be implemented yet */ });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render);
  else render();
})();

/* Motion loader: pages that do not list the GSAP/Lenis/motion scripts themselves still get the shared motion layer. */
(function () {
  'use strict';
  if (window.__motionLoading) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  window.__motionLoading = true;
  const me = document.currentScript;
  const base = me && me.src ? me.src.replace(/layout\.js(\?.*)?$/, '') : 'js/';
  document.documentElement.classList.add('js-motion');
  function boot() {
    // Pages that list motion.js themselves load it after this file, so decide only once the whole page is parsed.
    if (window.Motion || document.querySelector('script[src*="motion.js"]')) return;
    const files = ['vendor/gsap.min.js', 'vendor/ScrollTrigger.min.js', 'vendor/lenis.min.js', 'motion.js'];
    (function next(i) {
      if (i >= files.length) return;
      const s = document.createElement('script');
      s.src = base + files[i];
      s.onload = () => next(i + 1);
      s.onerror = () => { document.documentElement.classList.remove('js-motion'); };
      document.head.appendChild(s);
    })(0);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
