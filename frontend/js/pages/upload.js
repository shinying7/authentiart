(function () {
  if (!Auth.requireLogin(['CREATOR'])) return;

  const FRAME_COUNT = 5;
  const form = document.getElementById('uploadForm');
  const zone = document.getElementById('drop');
  const input = document.getElementById('file');
  const submit = document.getElementById('submit');
  const error = document.getElementById('formError');
  const preview = document.getElementById('preview');
  const stepsList = document.getElementById('steps');
  const outcome = document.getElementById('outcome');
  const plate = preview.closest('.up-plate');
  const caption = document.getElementById('plateCaption');
  let chosen = null;
  let previewUrl = null;

  function extensionOf(name) {
    const dot = name.lastIndexOf('.');
    return dot < 0 ? '' : name.slice(dot + 1).toLowerCase();
  }

  setupDropzone(zone, input, (file) => {
    error.hidden = true;
    outcome.innerHTML = '';
    stepsList.hidden = true;
    const ext = extensionOf(file.name);
    const isVideo = ext === 'mp4';
    const isImage = ext === 'jpg' || ext === 'jpeg' || ext === 'png';
    if (!isImage && !isVideo) {
      chosen = null;
      zone.classList.remove('has-file');
      submit.disabled = true;
      error.textContent = 'Only JPG, JPEG, PNG and MP4 files are accepted.';
      error.hidden = false;
      return;
    }
    const limit = isVideo ? 50 * 1024 * 1024 : 10 * 1024 * 1024;
    if (file.size > limit) {
      chosen = null;
      submit.disabled = true;
      error.textContent = (isVideo ? 'Videos can be at most 50 MB.' : 'Images can be at most 10 MB.') + ' This file is ' + formatBytes(file.size) + '.';
      error.hidden = false;
      return;
    }
    chosen = file;
    submit.disabled = false;
    zone.classList.add('has-file');
    if (plate) plate.classList.add('has-file');
    if (caption) caption.textContent = file.name + '  ·  ' + formatBytes(file.size);
    document.getElementById('dropTitle').textContent = file.name;
    document.getElementById('dropHint').textContent = formatBytes(file.size) + '. Click to choose another file.';
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = URL.createObjectURL(file);
    preview.innerHTML = isVideo
      ? '<video src="' + previewUrl + '" controls muted playsinline></video>'
      : '<img src="' + previewUrl + '" alt="Preview of the chosen file">';
  });

  // ---------- progress list ----------
  function showSteps(names) {
    stepsList.innerHTML = names.map((n, i) => '<li data-step="' + i + '">' + escapeHtml(n) + '</li>').join('');
    stepsList.hidden = false;
  }
  function setStep(i, state) {
    const item = stepsList.querySelector('[data-step="' + i + '"]');
    if (item) item.className = state;
  }

  // ---------- video frames (the browser only captures images; Java does everything else) ----------
  function loadVideo(file) {
    return new Promise((resolve, reject) => {
      const video = document.createElement('video');
      video.muted = true;
      video.playsInline = true;
      video.preload = 'auto';
      video.src = URL.createObjectURL(file);
      video.onloadeddata = () => resolve(video);
      video.onerror = () => reject(new Error('This browser could not read the video. Try Chrome, or re-save the video as H.264 MP4.'));
    });
  }
  function seek(video, time) {
    return new Promise((resolve, reject) => {
      video.onseeked = () => resolve();
      video.onerror = () => reject(new Error('The video could not be read at ' + time.toFixed(1) + ' seconds.'));
      video.currentTime = time;
    });
  }
  async function captureFrames(file) {
    const video = await loadVideo(file);
    if (!isFinite(video.duration) || video.duration <= 0) throw new Error('The video has no readable length.');
    const scale = Math.min(1, 1024 / Math.max(video.videoWidth, video.videoHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
    canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
    const context = canvas.getContext('2d');
    const frames = [];
    for (let i = 0; i < FRAME_COUNT; i++) {
      await seek(video, video.duration * (i + 0.5) / FRAME_COUNT);   // five evenly spaced moments
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.88));
      if (!blob) throw new Error('A video frame could not be captured.');
      frames.push(blob);
    }
    URL.revokeObjectURL(video.src);
    return frames;
  }

  // ---------- result ----------
  function showOutcome(mediaId, data) {
    let kind = 'notice-ok';
    let title = 'Registered and verified';
    let seal = '<span class="seal seal-stamp">Verified</span>';
    if (data.status === 'DISPUTED') {
      kind = 'notice-warn';
      title = 'Sent for administrator review';
      seal = '<span class="seal seal-warn seal-stamp">In<br>review</span>';
    }
    outcome.innerHTML =
      '<article class="tag reveal"><div class="row row-between" style="flex-wrap:nowrap;align-items:flex-start">'
      + '<div><h2 style="font-size:var(--step-2)">' + title + '</h2><p class="muted">Record <span class="mono">' + escapeHtml(mediaId) + '</span></p></div>' + seal + '</div>'
      + '<div class="notice ' + kind + '"><p>' + escapeHtml(data.message) + '</p></div>'
      + '<div class="row" style="margin-top:1rem"><a class="btn btn-primary" href="report.html?id=' + encodeURIComponent(mediaId) + '">Open the detection report</a>'
      + '<a class="btn" href="my-works.html">My works</a></div></article>';
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    error.hidden = true;
    outcome.innerHTML = '';
    const declared = form.declared.value;
    if (!chosen) { error.textContent = 'Choose a file first.'; error.hidden = false; return; }
    if (!declared) { error.textContent = 'Say how the work was made before you register it.'; error.hidden = false; return; }

    const isVideo = extensionOf(chosen.name) === 'mp4';
    showSteps(isVideo
      ? ['Uploading the file', 'Capturing ' + FRAME_COUNT + ' frames', 'Sending the frames', 'Analysing the work']
      : ['Uploading and analysing the image']);
    let step = 0;
    preview.classList.add('is-scanning');
    await withLoading(submit, async () => {
      try {
        setStep(0, 'is-active');
        const up = await apiPost('/api/upload', { filename: chosen.name, declared }, chosen, { silent: true });
        let last = up;
        if (up.needsFrames) {
          setStep(0, 'is-done'); step = 1; setStep(1, 'is-active');
          const frames = await captureFrames(chosen);
          setStep(1, 'is-done'); step = 2; setStep(2, 'is-active');
          for (let i = 0; i < frames.length; i++) {
            await apiPost('/api/upload/frame', { mediaId: up.mediaId, index: i }, frames[i], { silent: true });
          }
          setStep(2, 'is-done'); step = 3; setStep(3, 'is-active');
          last = await apiPost('/api/analyze', { mediaId: up.mediaId }, null, { silent: true });
        }
        setStep(step, 'is-done');
        showOutcome(up.mediaId, last);
        showToast('Work registered.', 'success');
        form.reset();
        chosen = null;
        zone.classList.remove('has-file');
        submit.disabled = true;
        document.getElementById('dropTitle').textContent = 'Drop an image or video here';
        document.getElementById('dropHint').textContent = 'or click to choose one. JPG, JPEG or PNG up to 10 MB, MP4 up to 50 MB.';
      } catch (err) {
        setStep(step, 'is-failed');
        error.textContent = err.message;
        error.hidden = false;
        if (err.code === 'DuplicateUploadException') {
          error.textContent += ' You can look the file up on the Lookup page.';
        }
      }
    });
    preview.classList.remove('is-scanning');
    submit.disabled = !chosen;
  });
})();
