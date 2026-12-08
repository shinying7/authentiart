// Leaderboard page. OWNER: D.
// The list is already sorted by the backend (hand-written sort in ChallengeManager).

let myEntry = null;   // my row in the top list (or null)
let topList = [];

function initial(name) { return escapeHtml(String(name).charAt(0).toUpperCase()); }

// numbers count up so the board feels alive
function countUp(el, to) {
  const start = performance.now(), dur = 900;
  function tick(now) {
    const t = Math.min(1, (now - start) / dur);
    el.textContent = Math.round(to * (1 - Math.pow(1 - t, 3)));
    if (t < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

async function loadLeaderboard() {
  const box = document.getElementById('board');
  try {
    const data = await apiGet('/api/leaderboard');

    // Humans vs AI bars
    document.getElementById('humanText').textContent = data.humanAccuracy + '%';
    document.getElementById('aiText').textContent = data.aiAccuracy + '%';
    document.getElementById('humanBar').style.setProperty('--value', data.humanAccuracy + '%');
    document.getElementById('aiBar').style.setProperty('--value', data.aiAccuracy + '%');

    topList = data.top;
    if (data.top.length === 0) {
      box.innerHTML = '<div class="empty"><h3>No players yet</h3><p>Be the first one on the board.</p>'
        + '<a class="btn btn-primary" href="challenge.html">Try the challenge</a></div>';
      return;
    }
    const me = Auth.username();
    for (let i = 0; i < data.top.length; i++) {
      if (data.top[i].username === me) myEntry = data.top[i];
    }

    // podium for the top 3, in the order 2nd, 1st, 3rd
    const order = [1, 0, 2];
    const crown = '<svg class="crown" viewBox="0 0 32 24"><path d="M3 20L1 6l8 6 7-10 7 10 8-6-2 14z"/></svg>';
    let podium = '';
    for (let k = 0; k < order.length; k++) {
      const p = data.top[order[k]];
      if (p) {
        podium = podium + '<div class="step step-' + (order[k] + 1) + (p.username === me ? ' is-me' : '') + '">'
          + '<div class="avatar">' + (order[k] === 0 ? crown : '') + initial(p.username) + '</div>'
          + '<b>' + escapeHtml(p.username) + '</b>'
          + '<span class="pts"><span class="cu" data-to="' + p.totalScore + '">0</span> pts</span>'
          + '<div class="block">' + (order[k] + 1) + '</div></div>';
      }
    }
    document.getElementById('podium').innerHTML = podium;
    document.querySelectorAll('#podium .cu').forEach(function (el) { countUp(el, Number(el.dataset.to)); });

    const topScore = Math.max(1, data.top[0].totalScore);
    let rows = '';
    for (let i = 0; i < data.top.length; i++) {
      const p = data.top[i];
      const isMe = p.username === me;
      const you = isMe ? ' <span class="badge badge-human">You</span>' : '';
      const pct = Math.round(p.totalScore * 100 / topScore);
      rows = rows + '<tr' + (isMe ? ' class="me"' : '') + '>'
        + '<td class="rk r' + p.rank + '">' + p.rank + '</td>'
        + '<td><div class="pl"><span class="mini">' + initial(p.username) + '</span><span>' + escapeHtml(p.username) + you + '</span></div></td>'
        + '<td class="sc"><b>' + p.totalScore + '</b><div class="bar"><i data-w="' + pct + '"></i></div></td>'
        + '<td>' + p.bestStreak + '</td>'
        + '<td>' + p.accuracy + '%</td>'
        + '</tr>';
    }
    box.innerHTML = '<table class="table">'
      + '<thead><tr><th>Rank</th><th>Player</th><th>Score</th><th>Best streak</th><th>Accuracy</th></tr></thead>'
      + '<tbody>' + rows + '</tbody></table>';
    requestAnimationFrame(function () { requestAnimationFrame(function () {
      box.querySelectorAll('.bar i').forEach(function (i) { i.style.width = i.dataset.w + '%'; });
    }); });
    renderMeCard();
  } catch (e) {
    box.innerHTML = '<div class="empty"><h3>Could not load the leaderboard</h3><p>Check that the server is running.</p></div>';
  }
}

// "your rank" card: how far to the next place, plus the share button
function renderMeCard() {
  const card = document.getElementById('meCard');
  if (!myEntry) {
    card.innerHTML = '<div class="me-info"><h3>You are not on the board yet</h3>'
      + '<p>Answer a few works in the challenge and climb to the top.</p></div>'
      + '<div class="me-actions"><a class="btn" href="challenge.html">Play the challenge</a></div>';
    card.hidden = false;
    return;
  }
  const i = myEntry.rank - 1;
  let line, fill = 100;
  if (i === 0) {
    const second = topList[1];
    line = second ? 'You are #1. Keep your lead: ' + (myEntry.totalScore - second.totalScore) + ' pts ahead of ' + escapeHtml(second.username) + '.' : 'You are #1. Nobody is chasing you yet.';
  } else {
    const above = topList[i - 1];
    const gap = above.totalScore - myEntry.totalScore + 1;
    line = gap + ' pts to pass ' + escapeHtml(above.username) + ' and reach #' + above.rank + '.';
    fill = Math.round(myEntry.totalScore * 100 / Math.max(1, above.totalScore));
  }
  card.innerHTML = '<div class="me-rank"><small>Your rank</small>#' + myEntry.rank + '</div>'
    + '<div class="me-info"><h3>' + myEntry.totalScore + ' pts &middot; best streak ' + myEntry.bestStreak + '</h3>'
    + '<p>' + line + '</p><div class="me-gap"><i data-w="' + fill + '"></i></div></div>'
    + '<div class="me-actions"><button class="btn" type="button" id="btnShare">Share my rank</button>'
    + '<a class="btn ghost" href="challenge.html">Climb higher</a></div>';
  card.hidden = false;
  requestAnimationFrame(function () { requestAnimationFrame(function () {
    const f = card.querySelector('.me-gap i'); f.style.width = f.dataset.w + '%';
  }); });
  document.getElementById('btnShare').addEventListener('click', openShare);
}

/* ---------- share card (drawn on a canvas, 1080 x 1350 = Instagram portrait) ---------- */
function captionText() {
  return 'I am ranked #' + myEntry.rank + ' on AuthentiArt with ' + myEntry.totalScore
    + ' pts. Can you tell human art from AI? Beat me: ' + shareLink();
}
function shareLink() { return location.origin.indexOf('http') === 0 ? location.origin + '/challenge.html' : 'AuthentiArt Challenge'; }

function drawShareCard() {
  const c = document.getElementById('shareCanvas');
  const g = c.getContext('2d');
  const W = 1080, H = 1350;
  const disp = '"Bricolage Grotesque", "Geist", system-ui, sans-serif';
  g.fillStyle = '#f1f2ef'; g.fillRect(0, 0, W, H);
  // fingerprint ridges
  g.lineWidth = 3;
  for (let r = 60; r < 900; r += 34) {
    g.strokeStyle = r % 2 ? 'rgba(36,87,255,0.10)' : 'rgba(232,137,12,0.12)';
    g.beginPath(); g.ellipse(W - 120, 230, r * 1.05, r * 0.8, -0.35, Math.PI * 0.15, Math.PI * 1.45); g.stroke();
  }
  // top bar
  g.fillStyle = '#0e1217'; g.beginPath(); g.arc(100, 110, 26, 0, 7); g.fill();
  g.fillStyle = '#2457ff'; g.beginPath(); g.arc(100, 110, 9, 0, 7); g.fill();
  g.fillStyle = '#0e1217'; g.font = '700 40px ' + disp; g.textBaseline = 'middle'; g.fillText('AuthentiArt', 142, 110);
  // rank
  g.textBaseline = 'alphabetic';
  g.fillStyle = '#5b6470'; g.font = '500 36px ' + disp; g.fillText('My rank on the leaderboard', 90, 400);
  const rk = '#' + myEntry.rank;
  g.fillStyle = myEntry.rank === 1 ? '#e8890c' : '#0e1217';
  g.font = '800 ' + (rk.length > 2 ? 300 : 380) + 'px ' + disp; g.fillText(rk, 80, 700);
  if (myEntry.rank === 1) {   // crown
    g.fillStyle = '#e8890c'; g.strokeStyle = '#0e1217'; g.lineWidth = 5; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(700, 560); g.lineTo(680, 430); g.lineTo(760, 490); g.lineTo(830, 390); g.lineTo(900, 490); g.lineTo(980, 430); g.lineTo(960, 560); g.closePath(); g.fill(); g.stroke();
  }
  // name
  g.fillStyle = '#0e1217'; g.font = '700 64px ' + disp; g.fillText(String(myEntry.username).slice(0, 18), 90, 810);
  // stats
  const stats = [['Score', myEntry.totalScore], ['Best streak', myEntry.bestStreak], ['Accuracy', myEntry.accuracy + '%']];
  for (let i = 0; i < 3; i++) {
    const x = 90 + i * 320;
    g.fillStyle = 'rgba(255,255,255,0.8)'; g.strokeStyle = 'rgba(14,18,23,0.12)'; g.lineWidth = 2;
    g.beginPath(); g.roundRect(x, 870, 290, 170, 28); g.fill(); g.stroke();
    g.fillStyle = '#5b6470'; g.font = '500 28px ' + disp; g.fillText(stats[i][0], x + 28, 922);
    g.fillStyle = '#0e1217'; g.font = '800 70px ' + disp; g.fillText(String(stats[i][1]), x + 28, 1004);
  }
  // CTA
  g.fillStyle = '#0e1217'; g.beginPath(); g.roundRect(90, 1110, 900, 130, 65); g.fill();
  g.fillStyle = '#fff'; g.font = '700 46px ' + disp; g.textAlign = 'center';
  g.fillText('Human or AI? Beat my score.', W / 2, 1192);
  g.textAlign = 'left';
}

let shareFile = null;
function canvasBlob() {
  return new Promise(function (res) { document.getElementById('shareCanvas').toBlob(res, 'image/png'); });
}

async function openShare() {
  if (!myEntry) return;
  if (document.fonts && document.fonts.ready) { await document.fonts.ready; }
  drawShareCard();
  const blob = await canvasBlob();
  shareFile = new File([blob], 'authentiart-rank-' + myEntry.rank + '.png', { type: 'image/png' });
  const canNative = !!(navigator.canShare && navigator.canShare({ files: [shareFile] }));
  document.getElementById('shareHint').textContent = canNative
    ? 'Pick Instagram in the share sheet to post it to your story or feed.'
    : 'Instagram cannot be opened from a website on desktop. Download the image and post it from the Instagram app (or instagram.com), then paste the caption.';
  document.getElementById('shareNative').textContent = canNative ? 'Share to Instagram' : 'Download and open Instagram';
  document.getElementById('shareModal').hidden = false;
}

function closeShare() { document.getElementById('shareModal').hidden = true; }

function downloadCard() {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(shareFile); a.download = shareFile.name;
  document.body.appendChild(a); a.click(); a.remove();
}

async function copyCaption() {
  try { await navigator.clipboard.writeText(captionText()); showToast('Caption and link copied.', 'success'); }
  catch (e) { showToast('Could not copy. Select the text manually.', 'error'); }
}

async function shareNative() {
  if (navigator.canShare && navigator.canShare({ files: [shareFile] })) {
    try { await navigator.share({ files: [shareFile], text: captionText() }); } catch (e) { /* user closed the sheet */ }
  } else {
    downloadCard();
    copyCaption();
    window.open('https://www.instagram.com/', '_blank', 'noopener');
  }
}

document.querySelectorAll('[data-close]').forEach(function (el) { el.addEventListener('click', closeShare); });
document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeShare(); });
document.getElementById('shareDownload').addEventListener('click', downloadCard);
document.getElementById('shareCopy').addEventListener('click', copyCaption);
document.getElementById('shareNative').addEventListener('click', shareNative);

loadLeaderboard();
