/*
  Small rendering helpers shared by the pages (gallery, my works, report, admin, home).
  Include after api.js and layout.js. They only build HTML text; every decision is made by the Java backend.
*/

/** Thumbnail markup for a work. Uses the token in the URL because <img> and <video> cannot send headers. */
function thumbHtml(item) {
  if (item.mediaType === 'VIDEO') {
    return '<video src="' + mediaUrl(item.id) + '#t=0.1" preload="metadata" muted playsinline></video>';
  }
  return '<img src="' + mediaUrl(item.id) + '" alt="Uploaded work ' + escapeHtml(item.id) + '" loading="lazy">';
}

/** Declared and detected badges, or a "hidden" chip while the work is still a Challenge question for this viewer. */
function labelBadges(item) {
  if (item.labelsHidden) {
    return '<span class="badge badge-pending" title="Answer this work in the Challenge to reveal its labels">Labels hidden</span>';
  }
  return '<span class="' + badgeClass(item.declared) + '">Declared: ' + escapeHtml(Labels.declared[item.declared] || item.declared) + '</span> '
       + '<span class="' + badgeClass(item.detectedLabel) + '">' + escapeHtml(Labels.detected[item.detectedLabel] || item.detectedLabel) + ' ' + item.confidence + '%</span>';
}

function creatorHtml(item) {
  return escapeHtml(item.creatorName) + (item.creatorHasBadge ? ' <span class="creator-badge" title="At least 7 verified human-made works">Verified Human Creator</span>' : '');
}

function statusBadge(status) {
  return '<span class="' + badgeClass(status) + '">' + escapeHtml(Labels.status[status] || status) + '</span>';
}

/** Runs an async click handler with a loading state on the button; always restores the button. */
async function withLoading(button, work) {
  button.classList.add('is-loading');
  button.disabled = true;
  try { return await work(); }
  finally { button.classList.remove('is-loading'); button.disabled = false; }
}

/** Downloads a text file from an endpoint that needs the token header. */
async function downloadWithToken(path, params, fileName) {
  const response = await fetch(path + buildQuery(params), { headers: { 'X-Token': Auth.token() } });
  if (!response.ok) {
    let message = 'The download failed.';
    try { message = (await response.json()).message || message; } catch (e) { /* not JSON */ }
    showToast(message, 'error');
    return;
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** Wires a drop zone: clicking, keyboard and drag and drop all call onFile(file). */
function setupDropzone(zone, input, onFile) {
  zone.addEventListener('click', () => input.click());
  zone.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } });
  zone.addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('is-over'); });
  zone.addEventListener('dragleave', () => zone.classList.remove('is-over'));
  zone.addEventListener('drop', (e) => {
    e.preventDefault();
    zone.classList.remove('is-over');
    if (e.dataTransfer.files.length > 0) onFile(e.dataTransfer.files[0]);
  });
  input.addEventListener('change', () => { if (input.files.length > 0) onFile(input.files[0]); });
}

function formatBytes(n) {
  if (n < 1024) return n + ' B';
  if (n < 1024 * 1024) return (n / 1024).toFixed(0) + ' KB';
  return (n / (1024 * 1024)).toFixed(1) + ' MB';
}
