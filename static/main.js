/**
 * ATRONZ Forensics Core Logic
 */

document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initParticles();
  initNavigation();
  initForms();
  loadGlobalStats();
  loadRecentHistory();
});

// ── Theme Management ─────────────────────────────────────────────────────────
function initTheme() {
  const toggle = document.getElementById('theme-toggle');
  const stored = localStorage.getItem('atronz-theme') || 'dark';
  
  document.documentElement.setAttribute('data-theme', stored);
  updateThemeIcon(stored);

  toggle.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('atronz-theme', next);
    updateThemeIcon(next);
  });
}

function updateThemeIcon(theme) {
  const icon = document.querySelector('#theme-toggle i');
  if (!icon) return;
  icon.className = theme === 'dark' ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
}

// ── Particle Background ──────────────────────────────────────────────────────
function initParticles() {
  const canvas = document.getElementById('particles-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  
  let particles = [];
  const count = 60;

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  class Particle {
    constructor() {
      this.reset();
    }
    reset() {
      this.x = Math.random() * canvas.width;
      this.y = Math.random() * canvas.height;
      this.vx = (Math.random() - 0.5) * 0.5;
      this.vy = (Math.random() - 0.5) * 0.5;
      this.size = Math.random() * 2 + 1;
    }
    update() {
      this.x += this.vx;
      this.y += this.vy;
      if (this.x < 0 || this.x > canvas.width) this.vx *= -1;
      if (this.y < 0 || this.y > canvas.height) this.vy *= -1;
    }
    draw() {
      ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--accent');
      ctx.globalAlpha = 0.2;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function init() {
    resize();
    particles = [];
    for (let i = 0; i < count; i++) particles.push(new Particle());
  }

  function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach(p => {
      p.update();
      p.draw();
    });
    requestAnimationFrame(animate);
  }

  window.addEventListener('resize', init);
  init();
  animate();
}

// ── Navigation ───────────────────────────────────────────────────────────────
function initNavigation() {
  const hamburger = document.getElementById('hamburger');
  const drawer = document.getElementById('mobile-drawer');
  const overlay = document.getElementById('drawer-overlay');

  if (hamburger) {
    hamburger.addEventListener('click', () => {
      drawer.classList.toggle('active');
      overlay.classList.toggle('active');
      hamburger.classList.toggle('active');
    });
  }

  if (overlay) {
    overlay.addEventListener('click', () => {
      drawer.classList.remove('active');
      overlay.classList.remove('active');
      hamburger.classList.remove('active');
    });
  }
}

// ── Forms & Analysis ─────────────────────────────────────────────────────────
function initForms() {
  const urlForm = document.getElementById('url-form');
  const manualForm = document.getElementById('manual-form');
  const tabs = document.querySelectorAll('.tab-btn');

  // Tab switching
  tabs.forEach(btn => {
    btn.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
      
      btn.classList.add('active');
      document.getElementById(`panel-${btn.dataset.tab}`).classList.add('active');
    });
  });

  // URL Form Submission
  if (urlForm) {
    urlForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const url = document.getElementById('profile-url').value.trim();
      if (!url) return showToast('Please enter a valid URL', 'warning');
      
      runAnalysis({ url });
    });
  }

  // Manual Form Submission
  if (manualForm) {
    manualForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const formData = new FormData(manualForm);
      const data = Object.fromEntries(formData.entries());
      
      // Convert numeric fields
      const numericFields = ['followers', 'following', 'posts', 'age_days', 'avg_likes', 'avg_comments', 'name_digits', 'tagged_photos'];
      numericFields.forEach(f => data[f] = parseInt(data[f] || 0));
      
      // Handle checkboxes
      const boolFields = ['has_pic', 'has_bio', 'verified', 'location_set'];
      boolFields.forEach(f => data[f] = manualForm.querySelector(`[name="${f}"]`).checked);

      runAnalysis({ manual: data });
    });
  }

  // Quick Chips
  document.querySelectorAll('.chip').forEach(chip => {
    chip.addEventListener('click', () => {
      document.getElementById('profile-url').value = chip.dataset.url;
      document.getElementById('profile-url').focus();
    });
  });
}

async function runAnalysis(payload) {
  const terminal = document.getElementById('terminal-body');
  const resultCard = document.getElementById('results-card');
  const inputCard = document.getElementById('input-card');

  // UI Reset
  resultCard.classList.add('hidden');
  logTerminal('Initializing connection to forensic node...');
  
  try {
    logTerminal(`Scanning target: ${payload.url || payload.manual.username}...`);
    logTerminal('Extracting behavioral telemetry...');
    
    const response = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const data = await response.json();
    if (data.error) throw new Error(data.error);

    logTerminal('Signals acquired. Running ensemble classification...');
    await sleep(800);
    logTerminal(`[RF Component] Score: ${data.rf_score}`);
    logTerminal(`[SVM Component] Correction: ${data.svm_score}`);
    logTerminal('Analysis complete. Generating verdict...');
    
    await sleep(500);
    showResults(data);
    loadGlobalStats();
    loadRecentHistory();
    
    // Scroll to results
    resultCard.scrollIntoView({ behavior: 'smooth' });

  } catch (err) {
    logTerminal(`ERROR: ${err.message}`, 'danger');
    showToast(err.message, 'danger');
  }
}

function showResults(data) {
  const card = document.getElementById('results-card');
  const strip = document.getElementById('verdict-strip');
  const icon = document.getElementById('verdict-icon');
  const title = document.getElementById('verdict-title');
  const badge = document.getElementById('verdict-badge');
  const desc = document.getElementById('verdict-desc');
  
  card.classList.remove('hidden');
  
  // Set Status Class
  card.className = 'results-card';
  if (data.score >= 70) {
    card.classList.add('status-danger');
    title.textContent = 'Highly Suspicious';
    badge.textContent = 'HIGH RISK';
    icon.className = 'fa-solid fa-triangle-exclamation';
    desc.textContent = 'Strong indicators of automated or synthetic behavior detected.';
  } else if (data.score >= 40) {
    card.classList.add('status-warning');
    title.textContent = 'Needs Verification';
    badge.textContent = 'CAUTION';
    icon.className = 'fa-solid fa-circle-exclamation';
    desc.textContent = 'Some unusual patterns detected. Behavior is not fully characteristic of a typical user.';
  } else {
    card.classList.add('status-safe');
    title.textContent = 'Likely Genuine';
    badge.textContent = 'SAFE';
    icon.className = 'fa-solid fa-check';
    desc.textContent = 'Behavioral patterns align with human operators. No major bot signatures found.';
  }

  // Update Metadata
  document.getElementById('verdict-platform').textContent = data.platform_display;
  document.getElementById('verdict-username').textContent = `@${data.username}`;
  
  // Update Score
  animateNumber('score-value', 0, data.score, 1500);
  const ring = document.getElementById('score-ring');
  const offset = 515 - (data.score / 100) * 515;
  ring.style.strokeDashoffset = offset;

  // Confidence & Breakdown
  document.getElementById('conf-val').textContent = `${data.confidence}%`;
  document.getElementById('conf-bar').style.width = `${data.confidence}%`;
  document.getElementById('rf-val').textContent = data.rf_score;
  document.getElementById('svm-val').textContent = data.svm_score > 0 ? `+${data.svm_score}` : data.svm_score;

  // Factors
  const factorsList = document.getElementById('factors-list');
  factorsList.innerHTML = '';
  data.factors.forEach(f => {
    const li = document.createElement('li');
    li.className = f.type;
    li.innerHTML = `<i class="fa-solid ${f.icon}"></i> <div><strong>${f.text}</strong></div>`;
    factorsList.appendChild(li);
  });

  // Metrics Grid
  const metricsGrid = document.getElementById('metrics-grid');
  metricsGrid.innerHTML = '';
  const m = data.features;
  const metrics = [
    { label: 'Followers', val: formatNum(m.followers), icon: 'fa-users' },
    { label: 'Following', val: formatNum(m.following), icon: 'fa-user-plus' },
    { label: 'Posts', val: formatNum(m.posts), icon: 'fa-image' },
    { label: 'Age (days)', val: m.age_days, icon: 'fa-calendar' },
    { label: 'Daily Rate', val: m.posting_freq, icon: 'fa-bolt' },
    { label: 'Likes/Post', val: formatNum(m.avg_likes), icon: 'fa-heart' }
  ];

  metrics.forEach(item => {
    const div = document.createElement('div');
    div.className = 'metric-box';
    div.innerHTML = `<i class="fa-solid ${item.icon}"></i> <span>${item.label}</span> <strong>${item.val}</strong>`;
    metricsGrid.appendChild(div);
  });
}

// ── Data Fetching ────────────────────────────────────────────────────────────
async function loadGlobalStats() {
  try {
    const res = await fetch('/api/stats');
    const data = await res.json();
    
    document.getElementById('s-total').textContent = data.total;
    document.getElementById('s-fake').textContent = data.fake;
    document.getElementById('s-susp').textContent = data.suspicious;
    document.getElementById('s-legit').textContent = data.legitimate;
    document.getElementById('s-avg').textContent = `${data.avg_score}%`;
  } catch (e) { console.error('Stats load failed', e); }
}

async function loadRecentHistory() {
  const list = document.getElementById('history-list');
  if (!list) return;

  try {
    const res = await fetch('/api/history?limit=5');
    const data = await res.json();
    
    if (data.history.length === 0) return;

    list.innerHTML = '';
    data.history.forEach(item => {
      const div = document.createElement('div');
      div.className = 'history-item';
      const status = item.score >= 70 ? 'danger' : item.score >= 40 ? 'warning' : 'success';
      
      div.innerHTML = `
        <div class="h-icon status-${status}"><i class="fa-solid fa-fingerprint"></i></div>
        <div>
          <div class="h-name">@${item.username}</div>
          <div class="h-meta">${item.platform.toUpperCase()} · ${timeAgo(item.created_at)}</div>
        </div>
        <div class="h-score status-${status}">${item.score}%</div>
        <a href="/dashboard" class="icon-btn"><i class="fa-solid fa-chevron-right"></i></a>
      `;
      list.appendChild(div);
    });
  } catch (e) { console.error('History load failed', e); }
}

// ── Helpers ──────────────────────────────────────────────────────────────────
function logTerminal(text, type = '') {
  const body = document.getElementById('terminal-body');
  if (!body) return;
  const p = document.createElement('p');
  p.innerHTML = `<span class="t-dim">$</span> <span class="${type}">${text}</span>`;
  body.appendChild(p);
  body.scrollTop = body.scrollHeight;
}

function showToast(msg, type = 'info') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${msg}</span>`;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 4000);
}

function animateNumber(id, start, end, duration) {
  const obj = document.getElementById(id);
  if (!obj) return;
  let startTimestamp = null;
  const step = (timestamp) => {
    if (!startTimestamp) startTimestamp = timestamp;
    const progress = Math.min((timestamp - startTimestamp) / duration, 1);
    obj.innerHTML = Math.floor(progress * (end - start) + start);
    if (progress < 1) window.requestAnimationFrame(step);
  };
  window.requestAnimationFrame(step);
}

function formatNum(n) { return n >= 1000 ? (n/1000).toFixed(1) + 'k' : n; }
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
function timeAgo(date) {
  const seconds = Math.floor((new Date() - new Date(date)) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}
