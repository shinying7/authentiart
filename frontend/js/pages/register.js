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