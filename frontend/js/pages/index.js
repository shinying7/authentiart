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
