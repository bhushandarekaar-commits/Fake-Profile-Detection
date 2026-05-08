/**
 * ATRONZ Comparison Logic
 */

document.addEventListener('DOMContentLoaded', () => {
  const btn = document.getElementById('btn-compare');
  if (btn) {
    btn.addEventListener('click', runComparison);
  }
});

async function runComparison() {
  const urlA = document.getElementById('compare-url-a').value.trim();
  const urlB = document.getElementById('compare-url-b').value.trim();
  const resultsArea = document.getElementById('compare-results');

  if (!urlA || !urlB) {
    return alert('Please enter both profile URLs');
  }

  // UI State
  resultsArea.classList.remove('hidden');
  setColLoading('a');
  setColLoading('b');

  try {
    const [resA, resB] = await Promise.all([
      fetchAnalysis(urlA),
      fetchAnalysis(urlB)
    ]);

    renderCompareCol('a', resA);
    renderCompareCol('b', resB);
    
    // Determine winner (more authentic = lower score)
    const winnerBanner = document.getElementById('winner-banner');
    const winnerText = document.getElementById('winner-text');
    winnerBanner.classList.remove('hidden');
    
    if (resA.score < resB.score) {
      winnerText.textContent = `@${resA.username} is more likely to be authentic`;
      winnerBanner.className = 'winner-banner a-wins';
    } else if (resB.score < resA.score) {
      winnerText.textContent = `@${resB.username} is more likely to be authentic`;
      winnerBanner.className = 'winner-banner b-wins';
    } else {
      winnerText.textContent = 'Both profiles have identical risk levels';
      winnerBanner.className = 'winner-banner tie';
    }

  } catch (err) {
    alert('Error comparing profiles: ' + err.message);
  }
}

async function fetchAnalysis(url) {
  const res = await fetch('/api/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url })
  });
  return res.json();
}

function setColLoading(suffix) {
  document.getElementById(`compare-name-${suffix}`).textContent = 'Analyzing...';
}

function renderCompareCol(suffix, data) {
  const status = data.score >= 70 ? 'danger' : data.score >= 40 ? 'warning' : 'success';
  const verdict = data.score >= 70 ? 'Fake' : data.score >= 40 ? 'Suspicious' : 'Safe';
  
  document.getElementById(`compare-name-${suffix}`).textContent = `@${data.username}`;
  document.getElementById(`compare-score-${suffix}`).textContent = `${data.score}%`;
  document.getElementById(`compare-score-${suffix}`).className = `compare-big-score text-${status}`;
  
  const badge = document.getElementById(`compare-verdict-${suffix}`);
  badge.textContent = verdict;
  badge.className = `compare-verdict-badge badge-${status}`;

  // Factors
  const factors = document.getElementById(`compare-factors-${suffix}`);
  factors.innerHTML = '';
  data.factors.slice(0, 3).forEach(f => {
    const li = document.createElement('li');
    li.className = f.type;
    li.innerHTML = `<i class="fa-solid ${f.icon}"></i> <span>${f.text}</span>`;
    factors.appendChild(li);
  });

  // Metrics
  const metrics = document.getElementById(`compare-metrics-${suffix}`);
  const m = data.features;
  metrics.innerHTML = `
    <div class="comp-metric"><span>Followers</span> <strong>${m.followers}</strong></div>
    <div class="comp-metric"><span>Following</span> <strong>${m.following}</strong></div>
    <div class="comp-metric"><span>Posts</span> <strong>${m.posts}</strong></div>
    <div class="comp-metric"><span>Age (days)</span> <strong>${m.age_days}</strong></div>
  `;
}
