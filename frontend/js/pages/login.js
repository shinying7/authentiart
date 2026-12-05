(function () {
  const form = document.getElementById('login-form');
  const message = document.getElementById('auth-message');
  const button = document.getElementById('login-button');
  const toggle = document.getElementById('toggle-password');
  const passwordInput = document.getElementById('password');

  // Already logged in: go straight to the home page.
  // The token is checked with the server first, so an old token cannot trap the user here.
  if (Auth.isLoggedIn()) {
    apiGet('/api/me', {}, { silent: true, noRedirect: true })
      .then(function () {
        location.href = destinationFor(Auth.role());
      })
      .catch(function () {
        Auth.clear();
      });
  }

  // Put the cursor in the username box.
  document.getElementById('username').focus();
  // Show a small notice if the user just registered.
  if (new URLSearchParams(location.search).get('registered') === '1') {
    showMessage('Account created. Please log in.', 'success');
  }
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

    if (username === '' || password === '') {
      showMessage('Please enter your username and password.', 'error');
      return;
    }

    button.disabled = true;
    button.textContent = 'Logging in...';
    try {
      const data = await apiPost('/api/login', { username: username, password: password }, undefined, { silent: true });
      Auth.save(data);
      location.href = destinationFor(data.role);
    } catch (e) {
      showMessage(e.message, 'error');
      button.disabled = false;
      button.textContent = 'Log in';
    }
  });

  function destinationFor(role) {
    // If the user was sent here from another page, go back to that page.
    const next = new URLSearchParams(location.search).get('next');
    if (next && /^[A-Za-z0-9_-]+\.html$/.test(next)) {
      return next;
    }
    if (role === 'ADMIN') return 'admin.html';
    if (role === 'CREATOR') return 'upload.html';
    return 'gallery.html';
  }

  function showMessage(text, type) {
    message.textContent = text;
    message.className = 'auth-message show ' + type;
  }

  function hideMessage() {
    message.className = 'auth-message';
    message.textContent = '';
  }
})();