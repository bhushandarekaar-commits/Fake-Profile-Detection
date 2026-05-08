/**
 * ATRONZ Dashboard Logic
 */

document.addEventListener('DOMContentLoaded', () => {
  if (document.querySelector('.dashboard-page')) {
    initDashboard();
  }
});

async function initDashboard() {
  try {
    const res = await fetch('/api/stats');
    const stats = await res.json();
    
    const histRes = await fetch('/api/history?limit=50');
    const history = await histRes.json();

    updateKPIs(stats);
    initTrendChart(stats.trend);
    initDistChart(stats);
    renderPlatformBars(stats.platforms);
    renderHistoryTable(history.history);

  } catch (e) {
    console.error('Dashboard init failed', e);
  }
}

function updateKPIs(s) {
  document.getElementById('kpi-total').textContent = s.total;
  document.getElementById('kpi-fake').textContent = s.fake;
  document.getElementById('kpi-susp').textContent = s.suspicious;
  document.getElementById('kpi-legit').textContent = s.legitimate;
}

function initTrendChart(data) {
  const ctx = document.getElementById('trend-chart').getContext('2d');
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  
  new Chart(ctx, {
    type: 'line',
    data: {
      labels: data.map(d => d.day),
      datasets: [{
        label: 'Avg Risk Score',
        data: data.map(d => d.avg_score),
        borderColor: '#3b82f6',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        fill: true,
        tension: 0.4
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        y: { beginAtZero: true, max: 100, grid: { color: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)' } },
        x: { grid: { display: false } }
      }
    }
  });
}

function initDistChart(s) {
  const ctx = document.getElementById('dist-chart').getContext('2d');
  new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['Legitimate', 'Suspicious', 'Fake'],
      datasets: [{
        data: [s.legitimate, s.suspicious, s.fake],
        backgroundColor: ['#10b981', '#f59e0b', '#ef4444'],
        borderWidth: 0,
        hoverOffset: 10
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: 'bottom', labels: { boxWidth: 12, padding: 20, color: '#94a3b8' } }
      },
      cutout: '70%'
    }
  });
}

function renderPlatformBars(platforms) {
  const container = document.getElementById('platform-bars');
  container.innerHTML = '';
  
  const max = platforms.length > 0 ? platforms[0].cnt : 1;
  
  platforms.forEach(p => {
    const pct = (p.cnt / max) * 100;
    const div = document.createElement('div');
    div.className = 'platform-bar-row';
    div.innerHTML = `
      <div class="plat-info">
        <span>${p.platform.toUpperCase()}</span>
        <span>${p.cnt}</span>
      </div>
      <div class="plat-progress-bg">
        <div class="plat-progress-fill" style="width: ${pct}%"></div>
      </div>
    `;
    container.appendChild(div);
  });
}

function renderHistoryTable(rows) {
  const tbody = document.getElementById('history-tbody');
  tbody.innerHTML = '';
  
  rows.forEach((r, idx) => {
    const tr = document.createElement('tr');
    const status = r.score >= 70 ? 'danger' : r.score >= 40 ? 'warning' : 'success';
    const verdict = r.score >= 70 ? 'Fake' : r.score >= 40 ? 'Suspicious' : 'Legit';
    
    tr.innerHTML = `
      <td>${idx + 1}</td>
      <td class="fw-700">@${r.username}</td>
      <td>${r.platform.toUpperCase()}</td>
      <td class="fw-800 text-${status}">${r.score}%</td>
      <td><span class="badge-${status}">${verdict}</span></td>
      <td class="text-dim">${new Date(r.created_at).toLocaleDateString()}</td>
      <td class="text-right">
        <button class="icon-btn sm btn-delete" data-id="${r.id}"><i class="fa-solid fa-trash"></i></button>
      </td>
    `;
    tbody.appendChild(tr);
  });

  // Attach delete handlers
  document.querySelectorAll('.btn-delete').forEach(btn => {
    btn.addEventListener('click', async () => {
      if (!confirm('Delete this scan result?')) return;
      const id = btn.dataset.id;
      await fetch(`/api/delete/${id}`, { method: 'DELETE' });
      initDashboard(); // refresh
    });
  });
}
