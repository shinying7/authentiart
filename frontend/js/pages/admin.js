(function (){

    // only allow administrators to access this page
    if (!Auth.requireLogin(['ADMIN'])){
        return;
    }

    // store references to the three main sections of the admin page
    const panels = {
        review: document.getElementById('panel-review'),
        pool: document.getElementById('panel-pool'),
        stats: document.getElementById('panel-stats')
    };

    // element that displays the number of disputed works
    const count = document.getElementById("queueCount");

    // handle clicks on the navigation tabs
    document.querySelectorAll('.tabs button').forEach((tab) =>{
        tab.addEventListener('click', () =>{ // detect when a button is clicked
            
            // update which tab is selected
            document.querySelectorAll('.tabs button').forEach((t) => {
                t.setAttribute('aria-selected', String(t === tab));
            });

            // display only the panel belonging to the selected tab
            Object.keys(panels).forEach((key) => {
                if (panels[key]){
                    panels[key].hidden = key !== tab.dataset.tab;
                }
            });

            // load the relevent information when a tab is selected
            switch (tab.dataset.tab){
                case 'review':
                    loadQueue();
                    break;

                case 'pool':
                    loadCounts();
                    break;

                case 'stats':
                    loadStats();
                    break;
            }
        });

    });

    function reviewCard(item){
        // create media preview 
        const fileUrl = mediaUrl(item.id);

        const media = item.mediaType === 'VIDEO' 
        ? `<video src="${fileUrl}" controls playsinline></video>`
        : `<img src ="${fileUrl}" alt ="Disputed work ${escapeHtml(item.id)}">`;

        // get readable labels for the declared and detected results
        const declaredLabel = Labels.declared[item.declared] || 'Unknown';
        const detectedLabel = Labels.detected[item.detectedLabel] || 'Unknown';

        // Prepare the information displayed on the card
        const filename = escapeHtml(item.originalName || 'Untitled Work');
        const mediaId = escapeHtml(item.id);
        const creator = escapeHtml(item.creatorName || 'Unknown creator');
        const timestamp = escapeHtml(formatTime(item.timestamp));
        const explanation = escapeHtml(item.explanation || 'No explanation provided');

        // display a warning if enough players have answered this work wrongly
        const challangeWarning = item.timesShown >= 5
          ? `<div class = "notice notice-warn">
               <p> Returned from the Challenge: ${item.timesWrong} of ${item.timesShown}
            players answered it wrongly </p>
                    </div>`
         : '';

        // display a message if the AI detection service was unavailable

         const fallbackMessage = item.usedFallback
         ? ' (AI service was unavailable)'
         : '';

         // build and return the complete review card
         return `
         <article class = "tag review-card" data-id="${mediaId}">

            <div class = "preview">
                ${media}
            </div>

            <div class = "stack">

            <div>
               <h3 style = "margin:0; overflow-wrap:anywhere">${filename}</h3>

               <span class="muted mono">${mediaId}</span>
               &middot; ${creator}
               &middot; ${timestamp}
            </div>

            <div class="compare" style="margin:0">

            <div>
            <small>Declared</small>
            <span class="${badgeClass(item.declared)}">
              ${escapeHtml(declaredLabel)}
            </span>
            </div>
            
            <div>
            <small>Detected, ${item.confidence}%</small>
            <span class="${badgeClass(item.detectedLabel)}">
            ${escapeHtml(detectedLabel)}
            </span>
            </div>

            </div>

            ${challangeWarning}

            <p style= "margin:0" class="muted">
            ${explanation}${fallbackMessage}
            </p>

            <div class ="row">

            <button class= "btn btn-human" type="button" data-decision="HUMAN">
            Human-made
            </button>

            <button class="btn btn-ai" type="button" data-decision="AI">
            AI-generated
            </button>

            <button class="btn btn-danger" type="button" data-decision="REJECT">
            Reject
            </button>

            <a class= "btn btn-quiet btn-sm"
            href="report.html?id=${encodeURIComponent(item.id)}">
            Full report 
            </a>

            </div>

        </div>
        </article>
         `;
    }


async function loadQueue() {
    try{
        
        // request the list of disputed artworks from the backend
        const data = await apiGet('/api/admin/disputed', null, {silent:true});

        // safely get the list of disputed items
        const items = Array.isArray(data.items) ? data.items :[];

        // updated the number displayed beside the review queue tab
        count.textContent = items.length;
        count.hidden = items.length === 0;

        // display a message if there are no disputed artworks
        if (items.length === 0){
            panels.review.innerHTML = `
            <div class = "empty">
                <h3>The queue is empty</h3>
                <p>
                    Works whose declaration conflicts with the detection result, or whose result is uncertain, appear here.
                </p>
            </div>
            `;

            return;
        }

        // generate a review card of disputed artwork
        panels.review.innerHTML = `
        <div class="stack">
            ${items.map(reviewCard).join('')}
        </div>
        `;

        // find all decisions button inside the review cards
        panels.review.querySelectorAll('[data-decision]').forEach((button) => {

            button.addEventListener('click', async() =>{
                
                // find the review card containing the clicked button
                const card = button.closest('.review-card');

                // stop if the card cannot be found
                if (!card) return;

                // prevent repeated clicks while the request is processing
                await withLoading(button, async () => {

                    try{

                        // send the administrator's decision to the java backend
                        await apiPost(
                            '/api/admin/review',
                            {
                                mediaId: card.dataset.id,
                                decision: button.dataset.decision
                            },
                            null,
                            {silent: true}
                        );

                        // mark the card as leaving the review queue
                        card.classList.add('is-leaving');

                        // display a message based on the selected decision
                        const decision = button.dataset.decision;

                        const message = decision === 'REJECT'
                        ?'Work rejected'
                        : `Work verified as ${decision === 'HUMAN' ? 'human-made' : 'AI-generated'}`;

                        showToast(message, 'success');

                        // Refresh the queue after the card animation
                        setTimeout(loadQueue, 320);

                    } catch (e){
                        // display an error if the backend rejects the request
                        showToast(e.message, 'error');
                    }
                });
            });
        });
    } catch (e) {

        // display an error message if the queue cannot be loaded
        panels.review.innerHTML = `
        <div class="empty">
        <h3>Could not load the queue</h3>
        <p>${escapeHtml(e.message)}</p>
        </div>
        `;
    }
}

// ----- challenge pool -----

// get the HTML elements needed for the file uploads
const zone = document.getElementById('drop');
const input = document.getElementById('file');
const form = document.getElementById('poolForm');
const submit = document.getElementById('poolSubmit');
const err = document.getElementById('poolError');

// stores the file selected by the administrator
let chosen = null;

// set up the drag and drop tfile selection area
setupDropzone (zone, input, (file) => {
    chosen = file;

    // enable the upload button once a file is selected
    submit.disabled = false;

    // Display the selected file's name and size
    document.getElementById('dropTitle').textContent = file.name;
    document.getElementById('dropHint').textContent = formatBytes(file.size);

});

// handle the upload form submission
form.addEventListener('submit', async (e) => {
    e.preventDefault();

    // clear any previous error message 
    err.hidden = true;
    err.textContent = '';

    // make sure a file and its source label have been selected
    if (!chosen || !form.label.value){

        err.textContent = 'Choose a file and its real source';
        err.hidden = false;

        return;
    }

    // show a loading state while uploading
    await withLoading(submit, async() =>{
        try {

            // send the file and its information to java backend
            await apiPost(
                '/api/admin/addknown',
                {
                    filename: chosen.name,
                    label: form.label.value
                },
                chosen,
                {silent: true}
            );

            // inform the administrator that the upload is successful
            showToast('Added to the challenge pool', 'success');

            // reset the form after a successful upload
            form.reset();
            chosen = null ;

            document.getElementById('dropTitle').textContent = 'Drop a file here';
            document.getElementById('dropHint').textContent = 'or click to choose one';

            // refresh the challenge pool counts
            loadCounts();
        }catch (ex) {
            
            // display an error if the upload fails
            err.textContent = ex.message;
            err.hidden = false;
        }
    });

    // keep the upload button disable until another file is selected
    submit.disabled = !chosen;

});

// retrieve tand display the challange pool counts
async function loadCounts(){

    try{
        const s= await apiGet('/api/admin/stats', null, {silent: true});

        // display the number of human made and ai generated works
        document.getElementById('poolCounts').innerHTML = `
        <h3> Challenge Pool</h3>

        <div class="stat-row">
            <div class="stat">
                <b>${s.poolHuman}</b>
                <span>human-made</span>
            </div>

            <div class="stat">
                <b>${s.poolAi}</b>
                <span>AI-generated</span>
            </div>
        </div>
        
        <p class="muted progress-note">
        A balanced pool makes a better game. 
        Works answered wrongly by 70% or more of at least 5 players return to the review queue
        </p>
        `;
    } catch (e) {
        // show an error if the challenge pool counts cannot be retrieved
        document.getElementById('poolCounts').textContent = 
        'Could not load Challenge Pool counts';
    }
}


// -------- Statistics -------
async function loadStats(){

    try{
        // request platform statistics from the java backend
        const s = await apiGet('/api/admin/stats', null, {silent: true});

        // update the dashboard overview cards
        document.getElementById('overviewUsers').textContent = s.users ?? 0;
        document.getElementById('overviewWorks').textContent = s.media ?? 0;
        document.getElementById('overviewDisputed').textContent = s.disputed ?? 0;
        document.getElementById('overviewVerified').textContent = s.verified ?? 0;

        // define the statistics to display
        const cards = [
            ['users','Users'],
            ['creators', 'Creators'],
            ['viewers', 'Viewers'],
            ['media','Works'],
            ['verified', 'Verified'],
            ['disputed','Disputed'],
            ['rejected', 'Rejected'],
            ['challengeAnswers', 'Challenge answers']
        ];

        // generate the chart and statistics cards
        panels.stats.innerHTML = `
        <section class="admin-chart-section">
            <div class="admin-chart-heading">
                <div>
                    <span class="admin-eyebrow">ARTWORK INSIGHTS</span>
                    <h2>Platform Activity</h2>
                    <p>A visual breakdown of artwork review statuses.</p>
                </div>
            </div>

            <div class="admin-chart-card">

                <div class="admin-chart-legend">
                    <span><i class="legend-dot verified-dot"></i> Verified</span>
                    <span><i class="legend-dot disputed-dot"></i> Disputed</span>
                    <span><i class="legend-dot rejected-dot"></i> Rejected</span>
                </div>

                <div class="admin-chart">
                    <div class="chart-bar-group">
                        <div class="chart-bar-track">
                            <div class="chart-bar verified-bar" id="chartVerified"></div>
                        </div>
                        <strong id="chartVerifiedValue">0</strong>
                        <span>Verified</span>
                    </div>

                    <div class="chart-bar-group">
                        <div class="chart-bar-track">
                            <div class="chart-bar disputed-bar" id="chartDisputed"></div>
                        </div>
                        <strong id="chartDisputedValue">0</strong>
                        <span>Disputed</span>
                    </div>

                    <div class="chart-bar-group">
                        <div class="chart-bar-track">
                            <div class="chart-bar rejected-bar" id="chartRejected"></div>
                        </div>
                        <strong id="chartRejectedValue">0</strong>
                        <span>Rejected</span>
                    </div>
                </div>
            </div>
        </section>

        <div class="stat-cards">
            ${cards.map(([key, label]) => `
                <div class="stat-card">
                    <b>${Number(s[key]) || 0}</b>
                    <span>${escapeHtml(label)}</span>
                </div>
            `).join('')}
        </div>
        `;

        // update the visual statistics chart
        const chartValues = [
            {
                id: 'chartVerified',
                valueId: 'chartVerifiedValue',
                value: s.verified ?? 0
            },
            {
                id: 'chartDisputed',
                valueId: 'chartDisputedValue',
                value: s.disputed ?? 0
            },
            {
                id: 'chartRejected',
                valueId: 'chartRejectedValue',
                value: s.rejected ?? 0
            }
        ];

        // find the largest value to calculate relative bar heights
        const maxValue = Math.max(
            ...chartValues.map(item => Number(item.value) || 0),
            1
        );

        // update each chart bar and its displayed number
        chartValues.forEach(item => {
            const bar = document.getElementById(item.id);
            const value = document.getElementById(item.valueId);

            if (bar && value) {
                const number = Number(item.value) || 0;

                bar.style.height = `${(number / maxValue) * 100}%`;
                value.textContent = number;
            }
        });

    } catch (e){

        // display an error if the statistics cannot be retrieved
        panels.stats.innerHTML = `
            <div class="empty">
                <h3>Could not load statistics</h3>
                <p>${escapeHtml(e.message)}</p>
            </div>
        `;

    }
}

loadQueue ();
loadStats();
})();