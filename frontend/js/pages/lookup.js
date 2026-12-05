(function () {
  const zone = document.getElementById('drop-zone');
  const input = document.getElementById('file-input');
  const fileName = document.getElementById('file-name');
  const button = document.getElementById('check-button');
  const result = document.getElementById('lookup-result');
  let chosen = null;

  // Open the file chooser when the drop zone is clicked.
  zone.addEventListener('click', function () {
    input.click();
  });
  zone.addEventListener('keydown', function (event) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      input.click();
    }
  });

  input.addEventListener('change', function () {
    setFile(input.files[0]);
  });

  // Drag and drop.
  zone.addEventListener('dragover', function (event) {
    event.preventDefault();
    zone.classList.add('dragover');
  });
  zone.addEventListener('dragleave', function () {
    zone.classList.remove('dragover');
  });
  zone.addEventListener('drop', function (event) {
    event.preventDefault();
    zone.classList.remove('dragover');
    if (event.dataTransfer.files.length > 0) {
      setFile(event.dataTransfer.files[0]);
    }
  });

  function setFile(file) {
    chosen = file || null;
    hideResult();
    if (chosen) {
      fileName.textContent = chosen.name;
      button.disabled = false;
    } else {
      fileName.textContent = '';
      button.disabled = true;
    }
  }

  button.addEventListener('click', async function () {
    if (!chosen) {
      return;
    }
    hideResult();
    button.disabled = true;
    button.textContent = 'Checking...';
    try {
      // The file itself is the request body. No login is needed.
      const data = await apiPost('/api/lookup', {}, chosen, { silent: true, noRedirect: true });
      if (data.found) {
        showFound(data);
      } else {
        showNotFound();
      }
    } catch (e) {
      showProblem(e.message);
    }
    button.disabled = false;
    button.textContent = 'Check this file';
  });

  function showFound(data) {
    const status = Labels.status[data.status] || data.status;
    result.className = 'lookup-result show found';
    result.innerHTML =
      '<h2>Record found</h2>' +
      '<p>First registered by <strong>' + escapeHtml(data.creatorName) + '</strong> on ' +
      escapeHtml(formatTime(data.timestamp)) + '.</p>' +
      '<p>Record: ' + escapeHtml(data.mediaId) + ' &middot; Status: ' +
      '<span class="' + badgeClass(data.status) + '">' + escapeHtml(status) + '</span></p>';
  }

  function showNotFound() {
    result.className = 'lookup-result show notfound';
    result.innerHTML =
      '<h2>No record of this exact file</h2>' +
      '<p>No identical file has been registered on AuthentiArt.</p>';
  }

  function showProblem(text) {
    result.className = 'lookup-result show problem';
    result.textContent = text;
  }

  function hideResult() {
    result.className = 'lookup-result';
    result.innerHTML = '';
  }
})();