// Challenge page. OWNER: D.
// The backend decides right or wrong. This page only shows the work and the result.

let currentId = null;

async function loadScore() {
  try {
    const me = await apiGet('/api/challenge/me');
    document.getElementById('score').textContent = me.totalScore;
    document.getElementById('streak').textContent = me.currentStreak;
    document.getElementById('streakBox').classList.toggle('hot', me.currentStreak >= 2);
    document.getElementById('best').textContent = me.bestStreak;
  } catch (e) {
    // the error toast is already shown by api.js
  }
}

async function loadQuestion() {
  const stage = document.getElementById('stage');
  document.getElementById('result').hidden = true;
  document.getElementById('question').hidden = false;
  stage.innerHTML = '<div class="spinner"></div>';
  setButtons(false);

  try {
    const data = await apiGet('/api/challenge/next');
    if (data.empty) {
      showEmpty();
      return;
    }
    currentId = data.mediaId;
    if (data.mediaType === 'VIDEO') {
      stage.innerHTML = '<video src="' + mediaUrl(currentId) + '" controls playsinline></video>';
    } else {
      stage.innerHTML = '<img src="' + mediaUrl(currentId) + '" alt="Challenge work">';
    }
    setButtons(true);
  } catch (e) {
    stage.innerHTML = '<div class="empty"><h3>Could not load a question</h3><p>Check that the server is running.</p></div>';
  }
}

function showEmpty() {
  document.getElementById('question').hidden = true;
  document.getElementById('result').hidden = false;
  document.getElementById('result').innerHTML =
    '<div class="empty"><h3>You answered everything!</h3>'
    + '<p>There are no new works for you right now. Check the leaderboard, or come back after more works are verified.</p>'
    + '<a class="btn btn-primary" href="leaderboard.html">See the leaderboard</a></div>';
}

function setButtons(enabled) {
  document.getElementById('btnHuman').disabled = !enabled;
  document.getElementById('btnAi').disabled = !enabled;
}

async function answer(guess) {
  setButtons(false);
  try {
    const r = await apiPost('/api/challenge/answer', { mediaId: currentId, guess: guess }, null, { silent: true });
    showResult(guess, r);
  } catch (e) {
    if (e.code === 'AlreadyAnsweredException') {
      showToast('You already answered this one. Here is a new work.', 'error');
      loadQuestion();
    } else {
      showToast(e.message, 'error');
      setButtons(true);   // let the user try again
    }
  }
}

function showResult(guess, r) {
  const youSaid = Labels.declared[guess];
  const answerText = Labels.final[r.finalLabel];
  const aiSaid = Labels.detected[r.detectedLabel];

  let title = '';
  if (r.correct) {
   title = '<h2 class="good">Correct! +' + r.pointsEarned + '</h2>';
  } else {
   title = '<h2 class="bad">Not this time</h2>';
  }

  let streakText = '';
  if (r.streak >= 2) {
    streakText = '<p class="streak-text">' + r.streak + ' in a row!</p>';
  } else if (!r.correct) {
    streakText = '<p class="muted">Your streak was reset.</p>';
  }

  const html = '<div class="card result-card ' + (r.correct ? 'is-good' : 'is-bad') + '">'
    + '<div class="rc-top"><div class="rc-seal">' + (r.correct
        ? '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'
        : '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>') + '</div><div>'
    + title
    + '<p>The answer is <span class="' + badgeClass(r.finalLabel) + '">' + escapeHtml(answerText) + '</span></p>'
    + streakText
    + '</div></div>'
    + '<div class="vs">'
    + '<div class="vs-box"><h3>You</h3><p>' + escapeHtml(youSaid) + '</p><p>' + (r.correct ? 'Right' : 'Wrong') + '</p></div>'
    + '<div class="vs-mid">vs</div>'
    + '<div class="vs-box"><h3>The AI</h3><p>' + escapeHtml(aiSaid) + ', ' + r.confidence + '%</p><p>' + (r.aiCorrect ? 'Right' : 'Wrong') + '</p><div class="conf"><i data-w="' + Number(r.confidence) + '"></i></div></div>'
    + '</div>'
    + '<p class="muted">' + escapeHtml(r.explanation) + '</p>'
    + '<button class="btn btn-primary btn-lg" id="btnNext" type="button">Next work</button>'
    + '</div>';

  document.getElementById('question').hidden = true;
  const box = document.getElementById('result');
  box.innerHTML = html;
  box.hidden = false;
  requestAnimationFrame(function () { requestAnimationFrame(function () {
    box.querySelectorAll('.conf i').forEach(function (i) { i.style.width = i.dataset.w + '%'; });
  }); });
  document.getElementById('btnNext').addEventListener('click', loadQuestion);

  // update the numbers at the top
  document.getElementById('score').textContent = r.totalScore;
  document.getElementById('streak').textContent = r.streak;
  document.getElementById('streakBox').classList.toggle('hot', r.streak >= 2);
  const best = document.getElementById('best');
  if (r.streak > Number(best.textContent)) {
    best.textContent = r.streak;
  }
}

if (Auth.requireLogin()) {
  document.getElementById('btnHuman').addEventListener('click', function () { answer('HUMAN'); });
  document.getElementById('btnAi').addEventListener('click', function () { answer('AI'); });
  loadScore();
  loadQuestion();
}
