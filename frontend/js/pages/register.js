(function () {
  const form = document.getElementById('register-form');
  const message = document.getElementById('auth-message');
  const button = document.getElementById('register-button');
  const toggle = document.getElementById('toggle-password');
  const passwordInput = document.getElementById('password');
  const cards = document.querySelectorAll('.role-card');

  // Highlight the chosen role card.
  function updateCards() {
    for (let i = 0; i < cards.length; i++) {
      const radio = cards[i].querySelector('input');
      cards[i].classList.toggle('selected', radio.checked);
    }
  }
  for (let i = 0; i < cards.length; i++) {
    cards[i].querySelector('input').addEventListener('change', updateCards);
  }
  updateCards();
  
  // Live hints: the server still checks every rule; these only help the user.
  const usernameInput = document.getElementById('username');
  const usernameHint = document.getElementById('username-hint');
  const passwordHint = document.getElementById('password-hint');
  const strengthBar = document.getElementById('strength-bar');
  const levels = [
    { label: 'Too short', color: '#d9534f' },
    { label: 'Weak', color: '#e0793a' },
    { label: 'Fair', color: '#d9a62e' },
    { label: 'Good', color: '#7aa63c' },
    { label: 'Strong', color: '#3c9d5d' }
  ];

  usernameInput.addEventListener('input', function () {
    const ok = /^[A-Za-z0-9_]{3,20}$/.test(usernameInput.value);
    usernameHint.textContent = ok
      ? 'Username looks good.'
      : '3 to 20 characters: letters, numbers and underscore.';
    usernameHint.classList.toggle('hint-ok', ok);
  });

  passwordInput.addEventListener('input', function () {
    const p = passwordInput.value;
    if (p.length === 0) {
      passwordHint.textContent = 'At least 6 characters.';
      strengthBar.style.width = '0';
      return;
    }
    let level = 0;
    if (p.length >= 6) {
      level = 1;
      if (p.length >= 10) level++;
      if (/[A-Z]/.test(p) && /[a-z]/.test(p)) level++;
      if (/[0-9]/.test(p) && /[^A-Za-z0-9]/.test(p)) level++;
    }
    const info = levels[level];
    passwordHint.textContent = 'Password strength: ' + info.label;
    strengthBar.style.width = (level === 0 ? 15 : level * 25) + '%';
    strengthBar.style.background = info.color;
  });
  // Warn when Caps Lock is on while typing the password.
  const capsWarning = document.getElementById('caps-warning');
  passwordInput.addEventListener('keyup', function (event) {
    capsWarning.hidden = !event.getModifierState('CapsLock');
  });
  passwordInput.addEventListener('blur', function () {
    capsWarning.hidden = true;
  });
  toggle.addEventListener('click', function () {
    const hidden = passwordInput.type === 'password';
    passwordInput.type = hidden ? 'text' : 'password';
    toggle.textContent = hidden ? 'Hide' : 'Show';
  });

  form.addEventListener('submit', async function (event) {
    event.preventDefault();
    hideMessage();

    const username = document.getElementById('username').value.trim();
    const password = passwordInput.value;
    const chosen = document.querySelector('input[name="role"]:checked');
    const role = chosen ? chosen.value : '';

    if (username === '' || password === '') {
      showMessage('Please fill in your username and password.', 'error');
      return;
    }
    if (role === '') {
      showMessage('Please choose Creator or Viewer.', 'error');
      return;
    }

    button.disabled = true;
    button.textContent = 'Creating account...';
    try {
      await apiPost('/api/register', { username: username, password: password, role: role }, undefined, { silent: true });
      location.href = 'login.html?registered=1';
    } catch (e) {
      // The server's own message is shown, for example "That username is already taken."
      showMessage(e.message, 'error');
      button.disabled = false;
      button.textContent = 'Create account';
    }
  });

  function showMessage(text, type) {
    message.textContent = text;
    message.className = 'auth-message show ' + type;
  }

  function hideMessage() {
    message.className = 'auth-message';
    message.textContent = '';
  }
})();