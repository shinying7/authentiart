(function () {
  if (!Auth.requireLogin()) return;
  const app = document.getElementById('app');
  const id = new URLSearchParams(location.search).get('id');
  if (!id) { app.innerHTML = '<div class="empty"><h3>No work selected</h3><p>Open a report from the gallery or from My works.</p></div>'; return; }

  function scoreLine(label, value, cls) {
    return '<div class="score-line"><span>' + label + '</span><div class="meter ' + cls + '"><span style="--value:' + value + '%"></span></div><b>' + value + '</b></div>';
  }

  function seal(status) {
    if (status === 'VERIFIED') return '<span class="seal seal-stamp">Verified</span>';
    if (status === 'DISPUTED') return '<span class="seal seal-warn seal-stamp">In<br>review</span>';
    if (status === 'REJECTED') return '<span class="seal seal-slate seal-stamp">Rejected</span>';
    return '<span class="seal seal-slate seal-stamp">Pending</span>';
  }

  function render(item) {
    const hidden = item.labelsHidden;
    const isOwner = item.creatorName === Auth.username();
    const humanSide = item.aiProbability < 50;
    const conf = item.confidence;
    let body = '';
    if (hidden) {
      body = '<div class="notice"><p>This work is a Challenge question for you. Its labels and detection report are revealed after you answer it in the <a href="challenge.html">Human vs AI Challenge</a>.</p></div>';
    } else {
      body =
        '<div class="compare"><div><small>Declared by the creator</small><span class="' + badgeClass(item.declared) + '">' + escapeHtml(Labels.declared[item.declared] || item.declared) + '</span></div>'
        + '<div><small>Detected by the system</small><span class="' + badgeClass(item.detectedLabel) + '">' + escapeHtml(Labels.detected[item.detectedLabel] || item.detectedLabel) + '</span></div></div>'
        + '<p style="margin-bottom:0.3rem"><strong>Confidence in this label: ' + conf + '%</strong> <span class="muted">(an estimate)</span></p>'
        + '<div class="meter ' + (item.detectedLabel === 'LIKELY_AI' ? 'meter-ai' : item.detectedLabel === 'LIKELY_HUMAN' ? 'meter-human' : '') + '" role="img" aria-label="' + conf + ' percent confidence"><span style="--value:' + conf + '%"></span></div>'
        + '<h3 style="margin-top:1.5rem">How the score was made</h3>' + (item.usedFallback ? '<div class="score-line"><span>AI service</span><b>Unavailable</b></div>': scoreLine('AI service', item.aiScore, 'meter-ai'))
        + scoreLine('Heuristic checks', item.heuristicScore, 'meter-ai')
        + scoreLine('Combined chance of AI', item.aiProbability, 'meter-ai')
        + '<p class="muted progress-note">Scores show the estimated chance that the work is AI-generated. The combined score weighs the AI service at 70% and the heuristic checks at 30%. At or below 35 is "likely human", at or above 65 is "likely AI", and anything in between is "uncertain".</p>'
        + (item.usedFallback ? '<div class="notice notice-warn"><p><strong>AI service unavailable.</strong> This result uses the built-in heuristic checks only, so treat it with extra caution.</p></div>' : '')
        + '<h3 style="margin-top:1.5rem">Explanation</h3><p>' + escapeHtml(item.explanation) + '</p>';
    }
    let statusNote = '';
    if (item.status === 'DISPUTED') statusNote = '<div class="notice notice-warn"><p>The declaration and the detection result do not agree, or the result is uncertain. An administrator reviews this work before it can be published.</p></div>';
    if (item.status === 'REJECTED') statusNote = '<div class="notice"><p>An administrator rejected this work.</p></div>';

    app.innerHTML =
      '<div class="report-head"><div><p class="muted" style="margin-bottom:0.2rem">Detection report &middot; <span class="mono">' + escapeHtml(item.id) + '</span></p>'
      + '<h1>' + escapeHtml(item.originalName) + '</h1></div>' + seal(item.status) + '</div>'
      + '<div class="split"><section class="stack"><div class="preview">' + (item.mediaType === 'VIDEO'
          ? '<video src="' + mediaUrl(item.id) + '" controls playsinline></video>'
          : '<img src="' + mediaUrl(item.id) + '" alt="The registered work">') + '</div>'
      + '<dl class="record"><dt>Registered by</dt><dd>' + creatorHtml(item) + '</dd>'
      + '<dt>Registered at</dt><dd>' + escapeHtml(formatTime(item.timestamp)) + ' <span class="muted">(when it reached AuthentiArt)</span></dd>'
      + '<dt>Type</dt><dd>' + (item.mediaType === 'VIDEO' ? 'Video' : 'Photo') + '</dd>'
      + '<dt>Status</dt><dd>' + statusBadge(item.status) + '</dd>'
      + '<dt>Confirmed class</dt><dd>' + (hidden ? '<span class="badge badge-pending">Hidden</span>' : '<span class="' + badgeClass(item.finalLabel) + '">' + escapeHtml(Labels.final[item.finalLabel] || item.finalLabel) + '</span>') + '</dd></dl>'
      + '<div><small class="muted">SHA-256 fingerprint</small><div class="hash">' + escapeHtml(item.hash) + '</div></div>'
      + (isOwner || Auth.role() === 'ADMIN' ? '<button class="btn" id="cert" type="button">Download certificate</button>' : '')
      + '</section><section class="stack card">' + statusNote + body
      + '<p class="muted progress-note">Detection results are estimates and do not prove how a file was made.</p></section></div>';

    const cert = document.getElementById('cert');
    if (cert) cert.addEventListener('click', () => downloadWithToken('/api/media/certificate', { id: item.id }, 'authentiart-' + item.id + '.txt'));
  }

  apiGet('/api/media/detail', { id }, { silent: true })
    .then((data) => render(data.item))
    .catch((err) => {
      app.innerHTML = '<div class="empty"><h3>This report is not available</h3><p>' + escapeHtml(err.message) + '</p><a class="btn" href="gallery.html">Open the gallery</a></div>';
    });
})();
