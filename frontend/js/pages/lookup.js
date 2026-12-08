(function () {
  const zone = document.getElementById('drop-zone');
  const input = document.getElementById('file-input');
  const fileInfo = document.getElementById('file-info');
  const fileName = document.getElementById('file-name');
  const fileSize = document.getElementById('file-size');
  const preview = document.getElementById('file-preview');
  const button = document.getElementById('check-button');
  const resetButton = document.getElementById('reset-button');
  const result = document.getElementById('lookup-result');
  let chosen = null;
  let previewUrl = null;

  // Stop the browser from opening a file that is dropped outside the box.
  window.addEventListener('dragover', function (event) {
    event.preventDefault();
  });
  window.addEventListener('drop', function (event) {
    event.preventDefault();
  });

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

  // 1536 becomes "1.5 KB". This only formats text for display.
  function formatSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  }

  function clearPreview() {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      previewUrl = null;
    }
    preview.hidden = true;
    preview.removeAttribute('src');
  }

  function setFile(file) {
    chosen = file || null;
    hideResult();
    clearPreview();
    resetButton.hidden = true;
    if (chosen) {
      fileName.textContent = chosen.name;
      fileSize.textContent = formatSize(chosen.size);
      fileInfo.hidden = false;
      // Only images get a small preview; the browser shows it, nothing is sent yet.
      if (chosen.type.indexOf('image/') === 0) {
        previewUrl = URL.createObjectURL(chosen);
        preview.src = previewUrl;
        preview.hidden = false;
      }
      button.disabled = false;
    } else {
      fileInfo.hidden = true;
      fileName.textContent = '';
      fileSize.textContent = '';
      button.disabled = true;
    }
  }

  resetButton.addEventListener('click', function () {
    input.value = '';
    setFile(null);
  });

  button.addEventListener('click', async function () {
    if (!chosen) {
      return;
    }
    hideResult();
    button.disabled = true;
    button.textContent = 'Checking...';
    document.body.classList.add('lk-checking');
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
    document.body.classList.remove('lk-checking');
    button.disabled = false;
    button.textContent = 'Check this file';
    resetButton.hidden = false;
  });

  function showFound(data) {
    const status = Labels.status[data.status] || data.status;
    result.className = 'lookup-result show found';
    result.innerHTML =
      '<span class="lr-seal"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span><div class="lr-body"><h2>Record found</h2>' +
      '<p>First registered by <strong>' + escapeHtml(data.creatorName) + '</strong> on ' +
      escapeHtml(formatTime(data.timestamp)) + '.</p>' +
      '<p>Record: ' + escapeHtml(data.mediaId) + ' &middot; Status: ' +
      '<span class="' + badgeClass(data.status) + '">' + escapeHtml(status) + '</span></p></div>';
  }

  function showNotFound() {
    result.className = 'lookup-result show notfound';
    result.innerHTML =
      '<span class="lr-seal"><svg viewBox="0 0 24 24"><path d="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4"/></svg></span><div class="lr-body"><h2>No record of this exact file</h2>' +
      '<p>No identical file has been registered on AuthentiArt.</p></div>';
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