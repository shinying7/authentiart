// Gallery page. OWNER: D.
// Loads all VERIFIED works from /api/gallery and shows them as cards.

let allItems = [];
let typeFilter = 'ALL';    // ALL, PHOTO or VIDEO
let labelFilter = 'ALL';   // ALL, HUMAN, AI or AI_ASSISTED

async function loadGallery() {
  const box = document.getElementById('gallery');
  try {
    const data = await apiGet('/api/gallery');
    allItems = data.items;
    showGallery();
    setupCarousel();
  } catch (e) {
    box.innerHTML = '<div class="empty"><h3>Could not load the gallery</h3><p>Check that the server is running, then reload.</p></div>';
  }
}

function showGallery() {
  const box = document.getElementById('gallery');
  let html = '';
  let count = 0;

  for (let i = 0; i < allItems.length; i++) {
    const item = allItems[i];
    if (typeFilter !== 'ALL' && item.mediaType !== typeFilter) {
      continue;
    }
    if (labelFilter !== 'ALL' && item.finalLabel !== labelFilter) {
      continue;
    }
    html = html + cardHtml(item);
    count = count + 1;
  }

  if (count === 0) {
    box.innerHTML = '<div class="empty"><h3>No works here yet</h3><p>Try another filter, or come back after more works are verified.</p></div>';
  } else {
    box.innerHTML = html;
  }
  document.getElementById('count').textContent = count + ' of ' + allItems.length + ' works';
}

function cardHtml(item) {
  // picture or video cover
  let thumb = '';
  if (item.mediaType === 'VIDEO') {
    thumb = '<video src="' + mediaUrl(item.id) + '" muted preload="metadata"></video>';
  } else {
    thumb = '<img src="' + mediaUrl(item.id) + '" alt="' + escapeHtml(item.originalName) + '" loading="lazy">';
  }

  // creator name, with the badge when the creator has it
  let creator = escapeHtml(item.creatorName);
  if (item.creatorHasBadge) {
    creator = creator + ' <span class="creator-badge">Verified Human Creator</span>';
  }

  // the label is hidden for Challenge questions the user has not answered yet
  let label = '';
  if (item.labelsHidden) {
    label = '<span class="badge">Hidden - guess it in the Challenge</span>';
  } else {
    label = '<span class="' + badgeClass(item.finalLabel) + '">' + escapeHtml(Labels.final[item.finalLabel]) + '</span>'
      + ' <span class="muted">' + item.confidence + '% confidence</span>';
  }

  let type = 'Photo';
  if (item.mediaType === 'VIDEO') {
    type = 'Video';
  }

  return '<a class="tag" style="display:block; text-decoration:none" href="report.html?id=' + encodeURIComponent(item.id) + '">'
    + '<div class="thumb">' + thumb + '</div>'
    + '<h3>' + escapeHtml(item.originalName) + '</h3>'
    + '<p class="muted">by ' + creator + '</p>'
    + '<p class="muted">' + type + ' · ' + escapeHtml(formatTime(item.timestamp)) + '</p>'
    + '<p>' + label + '</p>'
    + '</a>';
}

// filter buttons: Photo / Video
const typeButtons = document.querySelectorAll('[data-type]');
for (let i = 0; i < typeButtons.length; i++) {
  typeButtons[i].addEventListener('click', function () {
    for (let j = 0; j < typeButtons.length; j++) {
      typeButtons[j].classList.remove('btn-primary');
    }
    this.classList.add('btn-primary');
    typeFilter = this.dataset.type;
    showGallery();
  });
}

// filter dropdown: label
document.getElementById('labelFilter').addEventListener('change', function () {
  labelFilter = this.value;
  showGallery();
});

let current = 0;

function setupCarousel() {
  if (allItems.length < 2) {
    return;   // a carousel needs at least 2 works
  }
  let html = '';
  for (let i = 0; i < allItems.length && i < 6; i++) {
    let media = '<img src="' + mediaUrl(allItems[i].id) + '">';
    if (allItems[i].mediaType === 'VIDEO') {
      media = '<video src="' + mediaUrl(allItems[i].id) + '" muted></video>';
    }
    html = html + '<a class="car-card" href="report.html?id=' + allItems[i].id + '">' + media + '</a>';
  }
  document.getElementById('track').innerHTML = html;
  document.getElementById('featured').hidden = false;
  document.getElementById('prevBtn').onclick = function () { showCard(current - 1); };
  document.getElementById('nextBtn').onclick = function () { showCard(current + 1); };
  setInterval(function () { showCard(current + 1); }, 4000);   // auto play
  showCard(0);
}


function showCard(index) {
  const cards = document.querySelectorAll('.car-card');
  const n = cards.length;
  current = (index + n) % n;
  for (let i = 0; i < n; i++) {
    const offset = (i - current + n) % n;
    if (offset === 0) {
      cards[i].className = 'car-card is-center';
    } else if (offset === 1) {
      cards[i].className = 'car-card is-right';
    } else if (offset === n - 1) {
      cards[i].className = 'car-card is-left';
    } else {
      cards[i].className = 'car-card is-hidden';
    }
  }
}
loadGallery();
