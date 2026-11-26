(function () {
  if (!Auth.requireLogin(['CREATOR'])) return;
  const summary = document.getElementById('summary');
  const works = document.getElementById('works');

  async function load() {
    try {
      const [me, list] = await Promise.all([apiGet('/api/me'), apiGet('/api/media/mine')]);
      const left = Math.max(0, 7 - me.verifiedHumanCount);
      summary.innerHTML =
        '<div class="stat"><b>' + me.mediaCount + '</b><span>works registered</span></div>'
        + '<div class="stat"><b>' + me.verifiedHumanCount + '</b><span>verified human-made</span></div>'
        + '<div class="stat" style="max-width:22rem">'
        + (me.hasBadge
            ? '<span class="creator-badge">Verified Human Creator</span><br><span>You have at least 7 verified human-made works.</span>'
            : '<b style="font-size:var(--step-1)">' + left + ' more to go</b><span>Get 7 works verified as human-made to earn the Verified Human Creator badge.</span>')
        + '</div>';

      if (list.items.length === 0) {
        works.innerHTML = '<div class="empty"><h3>No works yet</h3><p>Register your first image or video to get a timestamped record.</p><a class="btn btn-primary" href="upload.html">Register a work</a></div>';
        return;
      }
      works.innerHTML = '<div class="grid grid-3">' + list.items.map(card).join('') + '</div>';
      works.querySelectorAll('[data-cert]').forEach((button) => {
        button.addEventListener('click', () => downloadWithToken('/api/media/certificate', { id: button.dataset.cert }, 'authentiart-' + button.dataset.cert + '.txt'));
      });
    } catch (e) {
      works.innerHTML = '<div class="empty"><h3>Could not load your works</h3><p>Check that the backend is running, then reload.</p></div>';
    }
  }

  function card(item) {
    return '<article class="tag work-card"><div class="thumb">' + thumbHtml(item) + '</div>'
      + '<h3>' + escapeHtml(item.originalName) + '</h3>'
      + '<div class="badges">' + statusBadge(item.status) + ' ' + labelBadges(item) + '</div>'
      + '<p class="meta"><span class="mono">' + escapeHtml(item.id) + '</span> &middot; ' + escapeHtml(formatTime(item.timestamp)) + '</p>'
      + '<div class="row" style="margin-top:0.75rem;position:relative;z-index:1">'
      + '<a class="btn btn-sm btn-primary" href="report.html?id=' + encodeURIComponent(item.id) + '">Report</a>'
      + '<button class="btn btn-sm" type="button" data-cert="' + escapeHtml(item.id) + '">Certificate</button></div></article>';
  }
  load();
})();
