// Leaderboard page. OWNER: D.
// The list is already sorted by the backend (hand-written sort in ChallengeManager).

async function loadLeaderboard() {
  const box = document.getElementById('board');
  try {
    const data = await apiGet('/api/leaderboard');

    // Humans vs AI bars
    document.getElementById('humanText').textContent = data.humanAccuracy + '%';
    document.getElementById('aiText').textContent = data.aiAccuracy + '%';
    document.getElementById('humanBar').style.setProperty('--value', data.humanAccuracy + '%');
    document.getElementById('aiBar').style.setProperty('--value', data.aiAccuracy + '%');

    if (data.top.length === 0) {
      box.innerHTML = '<div class="empty"><h3>No players yet</h3><p>Be the first one on the board.</p>'
        + '<a class="btn btn-primary" href="challenge.html">Try the challenge</a></div>';
      return;
    }
    // podium for the top 3, in the order 2nd, 1st, 3rd
    const order = [1, 0, 2];
    const medals = ['🥇', '🥈', '🥉'];
    let podium = '';
    for (let k = 0; k < order.length; k++) {
      const p = data.top[order[k]];
      if (p) {
        podium = podium + '<div class="step step-' + (order[k] + 1) + '">'
          + '<div class="medal">' + medals[order[k]] + '</div>'
          + '<b>' + escapeHtml(p.username) + '</b>'
          + '<span>' + p.totalScore + ' pts</span>'
          + '<div class="block">' + (order[k] + 1) + '</div></div>';
      }
    }
    document.getElementById('podium').innerHTML = podium;
    let rows = '';
    for (let i = 0; i < data.top.length; i++) {
      const p = data.top[i];
      let isMe = p.username === Auth.username();
      let rowStyle = '';
      let you = '';
      if (isMe) {
        rowStyle = ' style="background:#fdecd0; font-weight:600"';   // highlight my own row
        you = ' <span class="badge badge-human">You</span>';
      }
      let rank = String(p.rank);
      if (p.rank === 1) {
        rank = '🥇';
      } else if (p.rank === 2) {
        rank = '🥈';
      } else if (p.rank === 3) {
        rank = '🥉';
      }
      rows = rows + '<tr' + rowStyle + '>'
        + '<td>' + rank + '</td>'
        + '<td>' + escapeHtml(p.username) + you + '</td>'
        + '<td><b>' + p.totalScore + '</b></td>'
        + '<td>' + p.bestStreak + '</td>'
        + '<td>' + p.accuracy + '%</td>'
        + '</tr>';
    }

    box.innerHTML = '<table class="table">'
      + '<thead><tr><th>Rank</th><th>Player</th><th>Score</th><th>Best streak</th><th>Accuracy</th></tr></thead>'
      + '<tbody>' + rows + '</tbody></table>';
  } catch (e) {
    box.innerHTML = '<div class="empty"><h3>Could not load the leaderboard</h3><p>Check that the server is running.</p></div>';
  }
}

loadLeaderboard();
