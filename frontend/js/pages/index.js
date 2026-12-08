// Home page. OWNER: D.
// Shows the Humans vs AI score and the newest gallery works.

async function loadVersus() {
  try {
    const data = await apiGet('/api/leaderboard', null, { silent: true });
    document.getElementById('humanText').textContent = data.humanAccuracy + '%';
    document.getElementById('aiText').textContent = data.aiAccuracy + '%';
    document.getElementById('humanBar').style.setProperty('--value', data.humanAccuracy + '%');
    document.getElementById('aiBar').style.setProperty('--value', data.aiAccuracy + '%');
  } catch (e) {
    document.getElementById('versus').hidden = true;
  }
}

async function loadRecent() {
  const box = document.getElementById('recent');
  try {
    const data = await apiGet('/api/gallery', null, { silent: true });
    if (data.items.length === 0) {
      box.innerHTML = '<p class="muted">No verified works yet.</p>';
      return;
    }
    let html = '';
    // the gallery is newest first, so take the first 4
    for (let i = 0; i < data.items.length && i < 4; i++) {
      const item = data.items[i];
      let thumb = '';
      if (item.mediaType === 'VIDEO') {
        thumb = '<video src="' + mediaUrl(item.id) + '" muted preload="metadata"></video>';
      } else {
        thumb = '<img src="' + mediaUrl(item.id) + '" alt="' + escapeHtml(item.originalName) + '">';
      }
      html = html + '<a class="tag" style="display:block; text-decoration:none" href="report.html?id=' + encodeURIComponent(item.id) + '">'
        + '<div class="thumb">' + thumb + '</div>'
        + '<h3>' + escapeHtml(item.originalName) + '</h3>'
        + '<p class="muted">by ' + escapeHtml(item.creatorName) + '</p>'
        + '</a>';
    }
    box.innerHTML = html;
  } catch (e) {
    box.innerHTML = '<p class="muted">Could not load the gallery.</p>';
  }
}

loadVersus();
loadRecent();

// Hero polish: the fingerprint resolves as the page opens, and the hero drifts slightly with the pointer.
(function () {
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fp = document.getElementById('fp');
  if (fp && !reduce) {
    const final = fp.textContent;
    const glyphs = '0123456789abcdef';
    const start = performance.now() + 500;
    (function tick(now) {
      const t = Math.min(1, Math.max(0, (now - start) / 900));
      let out = '';
      for (let i = 0; i < final.length; i++) {
        const ch = final[i];
        out += (ch === '\u2026' || i < final.length * t) ? ch : glyphs[Math.floor(Math.random() * 16)];
      }
      fp.textContent = out;
      if (t < 1) requestAnimationFrame(tick);
    })(performance.now());
  }
  const hero = document.querySelector('.hero');
  if (hero && !reduce && window.matchMedia('(hover: hover)').matches) {
    let pending = false, x = 0, y = 0;
    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      x = (e.clientX - r.left) / r.width - 0.5;
      y = (e.clientY - r.top) / r.height - 0.5;
      if (!pending) { pending = true; requestAnimationFrame(() => { pending = false; hero.style.setProperty('--px', x.toFixed(3)); hero.style.setProperty('--py', y.toFixed(3)); }); }
    }, { passive: true });
    hero.addEventListener('pointerleave', () => { hero.style.setProperty('--px', 0); hero.style.setProperty('--py', 0); });
  }
})();

// The hash wall is two identical halves that scroll upward without a seam, each tall enough to fill the card.
(function () {
  const run = document.querySelector('.hexrun');
  if (!run) return;
  const base = Array.prototype.slice.call(run.children, 0, 6).map((n) => n.outerHTML).join('');
  const half = base + base + base;
  run.innerHTML = half + half;
})();
