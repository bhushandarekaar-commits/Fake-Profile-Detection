/**
 * ATRONZ Batch Processing Logic
 */

document.addEventListener('DOMContentLoaded', () => {
  const area = document.getElementById('batch-textarea');
  if (area) {
    area.addEventListener('input', updateBatchCount);
    document.getElementById('batch-clear').addEventListener('click', () => {
      area.value = '';
      updateBatchCount();
    });
    document.getElementById('btn-batch').addEventListener('click', runBatch);
  }
});

function updateBatchCount() {
  const text = document.getElementById('batch-textarea').value;
  const urls = text.split('\n').filter(u => u.trim() !== '');
  const count = urls.length;
  const el = document.getElementById('batch-count');
  el.textContent = `${count} / 10 URLs`;
  el.className = count > 10 ? 'batch-count error' : 'batch-count';
}

async function runBatch() {
  const text = document.getElementById('batch-textarea').value;
  const urls = text.split('\n').filter(u => u.trim() !== '');
  
  if (urls.length === 0) return alert('Enter at least one URL');
  if (urls.length > 10) return alert('Max 10 URLs allowed per batch');

  const progress = document.getElementById('batch-progress');
  const results = document.getElementById('batch-results');
  const bar = document.getElementById('progress-bar-fill');
  const num = document.getElementById('progress-num');
  
  progress.classList.remove('hidden');
  results.classList.add('hidden');
  bar.style.width = '0%';
  num.textContent = urls.length;

  try {
    const res = await fetch('/api/analyze-batch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ urls })
    });
    
    const data = await res.json();
    if (data.error) throw new Error(data.error);

    bar.style.width = '100%';
    setTimeout(() => {
      progress.classList.add('hidden');
      renderBatchResults(data.results);
    }, 500);

  } catch (err) {
    alert('Batch error: ' + err.message);
    progress.classList.add('hidden');
  }
}

function renderBatchResults(items) {
  const container = document.getElementById('batch-cards');
  const summary = document.getElementById('batch-summary');
  const results = document.getElementById('batch-results');
  
  results.classList.remove('hidden');
  container.innerHTML = '';
  
  const fakeCount = items.filter(i => i.score >= 70).length;
  summary.innerHTML = `
    <div class="batch-summary-box">
      <div class="summary-val">${items.length}</div>
      <div class="summary-lbl">Analyzed</div>
    </div>
    <div class="batch-summary-box danger">
      <div class="summary-val">${fakeCount}</div>
      <div class="summary-lbl">Fakes Found</div>
    </div>
  `;

  items.forEach(item => {
    const card = document.createElement('div');
    const status = item.score >= 70 ? 'danger' : item.score >= 40 ? 'warning' : 'success';
    card.className = `batch-mini-card status-${status}`;
    card.innerHTML = `
      <div class="mini-score">${item.score}%</div>
      <div class="mini-info">
        <div class="mini-name">@${item.username}</div>
        <div class="mini-platform">${item.platform.toUpperCase()}</div>
      </div>
      <div class="mini-badge">${status === 'danger' ? 'FAKE' : status === 'warning' ? 'SUSP' : 'SAFE'}</div>
    `;
    container.appendChild(card);
  });
}
