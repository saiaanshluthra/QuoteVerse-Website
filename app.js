/* ═══════════════════════════════════════════════════════════
   QUOTEVERSE — MAIN APPLICATION
   Features: Particles, Theme, QOTD, Categories, Search,
   Favorites, Streak, Voice, Canvas, Music, Mood, AI, Share
═══════════════════════════════════════════════════════════ */

'use strict';

// ─── STATE ───────────────────────────────────────────────────
const App = {
  theme: 'dark',
  currentCategory: 'all',
  currentMood: null,
  currentPage: 1,
  pageSize: 9,
  favorites: [],
  user: null,
  streak: 0,
  totalRead: 0,
  isNarrating: false,
  isPlaying: false,
  currentTrackIdx: 0,
  audioCtx: null,
  oscillators: [],
  gainNode: null,
  qotd: null,
  filteredQuotes: [],
  searchQuery: '',
  canvasTheme: 'cosmic',
  activeQuoteForCanvas: null,
};

// ─── DOM CACHE ───────────────────────────────────────────────
const $ = id => document.getElementById(id);
const $$ = sel => document.querySelectorAll(sel);

// ─── INIT ────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  loadPersistedData();
  initParticles();
  initTheme();
  initNavbar();
  renderQOTD();
  renderMoods();
  renderCategoryTabs();
  renderQuoteGrid();
  renderStats();
  renderFavorites();
  initSearch();
  initMusicPlayer();
  initModals();
  initScrollReveal();
  updateStreakDisplay();
  initNarrationBtn();
  checkDailyVisit();
});

// ─── PERSIST ────────────────────────────────────────────────
function loadPersistedData() {
  try {
    App.theme      = localStorage.getItem('qv_theme') || 'dark';
    App.favorites  = JSON.parse(localStorage.getItem('qv_favorites') || '[]');
    App.streak     = parseInt(localStorage.getItem('qv_streak') || '0');
    App.totalRead  = parseInt(localStorage.getItem('qv_total_read') || '0');
    App.user       = JSON.parse(localStorage.getItem('qv_user') || 'null');
    const lastVisit = localStorage.getItem('qv_last_visit');
    const today = todayKey();
    if (lastVisit !== today) {
      App.streak++;
      localStorage.setItem('qv_streak', App.streak);
      localStorage.setItem('qv_last_visit', today);
    }
  } catch (e) { /* ignore */ }
}
function persist(key, val) {
  try { localStorage.setItem(key, typeof val === 'string' ? val : JSON.stringify(val)); } catch (e) {}
}
function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

// ─── DAILY VISIT / STREAK ────────────────────────────────────
function checkDailyVisit() {
  App.totalRead++;
  persist('qv_total_read', App.totalRead);
  renderStats();
}
function updateStreakDisplay() {
  const el = $('nav-streak');
  if (el) el.textContent = `🔥 ${App.streak}`;
}

// ─── THEME ───────────────────────────────────────────────────
function initTheme() {
  document.documentElement.setAttribute('data-theme', App.theme);
  updateThemeIcon();
}
function toggleTheme() {
  App.theme = App.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', App.theme);
  persist('qv_theme', App.theme);
  updateThemeIcon();
  showToast(App.theme === 'dark' ? '🌙 Dark mode on' : '☀️ Light mode on', 'info');
}
function updateThemeIcon() {
  const btn = $('theme-toggle');
  if (btn) btn.textContent = App.theme === 'dark' ? '☀️' : '🌙';
}

// ─── NAVBAR ──────────────────────────────────────────────────
function initNavbar() {
  window.addEventListener('scroll', () => {
    const nav = $('navbar');
    nav.classList.toggle('scrolled', window.scrollY > 20);
  });
  // Active nav link on scroll
  const sections = ['hero','explore','ai-section','favorites-section','stats-section'];
  const observer = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        $$('.nav-link').forEach(l => l.classList.remove('active'));
        const link = document.querySelector(`.nav-link[href="#${e.target.id}"]`);
        if (link) link.classList.add('active');
      }
    });
  }, { threshold: 0.3 });
  sections.forEach(id => { const s = $(id); if (s) observer.observe(s); });
}

// ─── PARTICLES ───────────────────────────────────────────────
function initParticles() {
  const canvas = $('particles-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let W, H, particles = [];

  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  const COLORS = ['rgba(139,92,246,', 'rgba(236,72,153,', 'rgba(6,182,212,', 'rgba(249,115,22,'];

  class Particle {
    constructor() { this.reset(); this.y = Math.random() * H; }
    reset() {
      this.x = Math.random() * W;
      this.y = H + 10;
      this.r = Math.random() * 2.5 + 0.5;
      this.speed = Math.random() * 0.6 + 0.2;
      this.color = COLORS[Math.floor(Math.random() * COLORS.length)];
      this.alpha = Math.random() * 0.6 + 0.1;
      this.dx = (Math.random() - 0.5) * 0.3;
    }
    update() {
      this.y -= this.speed;
      this.x += this.dx;
      if (this.y < -10) this.reset();
    }
    draw() {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
      ctx.fillStyle = this.color + this.alpha + ')';
      ctx.fill();
    }
  }

  for (let i = 0; i < 80; i++) particles.push(new Particle());

  function animate() {
    ctx.clearRect(0, 0, W, H);
    particles.forEach(p => { p.update(); p.draw(); });
    requestAnimationFrame(animate);
  }
  animate();
}

// ─── QUOTE OF THE DAY ────────────────────────────────────────
function renderQOTD() {
  const dayIndex = Math.floor(Date.now() / 86400000);
  App.qotd = QUOTES_DB[dayIndex % QUOTES_DB.length];
  App.activeQuoteForCanvas = App.qotd;

  const textEl   = $('qotd-text');
  const authorEl = $('qotd-author');
  const catEl    = $('qotd-category');

  if (textEl)   textEl.textContent   = `"${App.qotd.text}"`;
  if (authorEl) authorEl.textContent = `— ${App.qotd.author}`;
  if (catEl) {
    catEl.innerHTML = `<span>${getCatEmoji(App.qotd.category)}</span> ${App.qotd.category}`;
  }
  updateFavBtnState(App.qotd.id);
}

function getCatEmoji(cat) {
  const map = { motivational:'💫', love:'❤️', success:'🏆', study:'📚', wellness:'🌿' };
  return map[cat] || '🌟';
}

function updateFavBtnState(id) {
  const btn = $('btn-favorite');
  if (!btn) return;
  const isFav = App.favorites.includes(id);
  btn.innerHTML = isFav ? '❤️ Favorited' : '♡ Favorite';
  btn.classList.toggle('active', isFav);
}

// ─── MOOD PICKER ────────────────────────────────────────────
function renderMoods() {
  const container = $('mood-grid');
  if (!container) return;
  container.innerHTML = MOODS.map(m => `
    <button class="mood-btn" data-mood="${m.id}" style="--mood-color:${m.color}"
            onclick="selectMood('${m.id}')" title="${m.desc}">
      <span class="mood-emoji">${m.emoji}</span>
      <span class="mood-label">${m.label}</span>
      <span class="mood-desc">${m.desc}</span>
    </button>
  `).join('');
}

function selectMood(moodId) {
  if (App.currentMood === moodId) {
    App.currentMood = null;
    $$('.mood-btn').forEach(b => b.classList.remove('active'));
    showToast('Mood filter cleared', 'info');
  } else {
    App.currentMood = moodId;
    $$('.mood-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.mood === moodId);
    });
    const mood = MOODS.find(m => m.id === moodId);
    showToast(`${mood.emoji} Showing ${mood.label} quotes`, 'success');
    document.getElementById('explore').scrollIntoView({ behavior: 'smooth' });
  }
  App.currentPage = 1;
  renderQuoteGrid();
}

// ─── CATEGORY TABS ──────────────────────────────────────────
function renderCategoryTabs() {
  const container = $('category-tabs');
  if (!container) return;
  container.innerHTML = CATEGORIES.map(c => {
    const count = c.id === 'all' ? QUOTES_DB.length : QUOTES_DB.filter(q => q.category === c.id).length;
    return `
      <button class="cat-tab ${c.id === 'all' ? 'active' : ''}" data-cat="${c.id}"
              onclick="selectCategory('${c.id}')">
        ${c.emoji} ${c.label}
        <span class="cat-count">${count}</span>
      </button>
    `;
  }).join('');
}

function selectCategory(catId) {
  App.currentCategory = catId;
  App.currentMood = null;
  App.currentPage = 1;
  $$('.cat-tab').forEach(t => t.classList.toggle('active', t.dataset.cat === catId));
  $$('.mood-btn').forEach(b => b.classList.remove('active'));
  renderQuoteGrid();
}

// ─── QUOTE GRID ─────────────────────────────────────────────
function getFilteredQuotes() {
  let quotes = [...QUOTES_DB];
  if (App.currentCategory !== 'all') {
    quotes = quotes.filter(q => q.category === App.currentCategory);
  }
  if (App.currentMood) {
    quotes = quotes.filter(q => q.moods.includes(App.currentMood));
  }
  if (App.searchQuery) {
    const q = App.searchQuery.toLowerCase();
    quotes = quotes.filter(q2 =>
      q2.text.toLowerCase().includes(q) ||
      q2.author.toLowerCase().includes(q) ||
      q2.category.toLowerCase().includes(q)
    );
  }
  return quotes;
}

function renderQuoteGrid(append = false) {
  const container = $('quote-grid');
  if (!container) return;
  App.filteredQuotes = getFilteredQuotes();
  const total = App.filteredQuotes.length;
  const start = (App.currentPage - 1) * App.pageSize;
  const slice = App.filteredQuotes.slice(start, start + App.pageSize);

  if (!append) container.innerHTML = '';
  if (slice.length === 0 && !append) {
    container.innerHTML = `
      <div style="grid-column:1/-1;text-align:center;padding:80px 24px;color:var(--text-muted)">
        <div style="font-size:3rem;margin-bottom:16px">🔍</div>
        <div style="font-size:1.1rem;margin-bottom:8px">No quotes found</div>
        <div style="font-size:0.875rem">Try a different category or mood</div>
      </div>`;
    return;
  }

  slice.forEach((q, i) => {
    const card = createQuoteCard(q, i * 80);
    container.appendChild(card);
  });

  const loadMoreBtn = $('load-more-btn');
  if (loadMoreBtn) {
    const shown = Math.min(App.currentPage * App.pageSize, total);
    loadMoreBtn.style.display = shown >= total ? 'none' : 'flex';
    loadMoreBtn.querySelector('.lm-count').textContent = `${shown} / ${total}`;
  }
}

function createQuoteCard(q, delay = 0) {
  const isFav = App.favorites.includes(q.id);
  const catGradients = {
    motivational: 'linear-gradient(135deg,rgba(245,87,108,0.08),rgba(240,147,251,0.04))',
    love:         'linear-gradient(135deg,rgba(253,160,133,0.08),rgba(246,211,101,0.04))',
    success:      'linear-gradient(135deg,rgba(79,172,254,0.08),rgba(0,242,254,0.04))',
    study:        'linear-gradient(135deg,rgba(67,233,123,0.08),rgba(56,249,215,0.04))',
    wellness:     'linear-gradient(135deg,rgba(161,140,209,0.08),rgba(251,194,235,0.04))',
  };
  const initials = q.author.split(' ').map(w => w[0]).join('').slice(0,2).toUpperCase();

  const card = document.createElement('div');
  card.className = 'quote-card';
  card.style.cssText = `animation-delay:${delay}ms;--card-gradient:${catGradients[q.category]||''}`;
  card.innerHTML = `
    <div class="quote-card-top">
      <span class="quote-mark">"</span>
      <span class="card-cat-pill cat-${q.category}">${getCatEmoji(q.category)} ${q.category}</span>
    </div>
    <div class="card-body">
      <p class="card-text">${q.text}</p>
      <div class="card-author">
        <div class="card-author-avatar">${initials}</div>
        ${q.author}
      </div>
    </div>
    <div class="card-footer">
      <div class="card-actions">
        <button class="card-btn ${isFav?'liked':''}" title="${isFav?'Unfavorite':'Favorite'}"
                onclick="toggleFavorite(${q.id},this)">
          ${isFav ? '❤️' : '♡'}
        </button>
        <button class="card-btn" title="Read aloud" onclick="narrateQuote('${escapeHtml(q.text)}','${escapeHtml(q.author)}',this)">🔊</button>
        <button class="card-btn" title="Create image" onclick="openImageModal(${q.id})">🖼️</button>
        <button class="card-btn" title="Share" onclick="shareQuote(${q.id})">↗️</button>
        <button class="card-btn" title="Copy" onclick="copyQuote(${q.id},this)">📋</button>
      </div>
      <span class="card-likes">♥ ${q.likes.toLocaleString()}</span>
    </div>
  `;
  return card;
}

function loadMore() {
  App.currentPage++;
  renderQuoteGrid(true);
  App.totalRead += App.pageSize;
  persist('qv_total_read', App.totalRead);
  renderStats();
}

// ─── FAVORITES ──────────────────────────────────────────────
function toggleFavorite(id, btn) {
  const idx = App.favorites.indexOf(id);
  if (idx > -1) {
    App.favorites.splice(idx, 1);
    showToast('Removed from favorites', 'info');
    if (btn) { btn.classList.remove('liked'); btn.textContent = '♡'; }
  } else {
    App.favorites.push(id);
    showToast('❤️ Added to favorites!', 'success');
    if (btn) { btn.classList.add('liked'); btn.textContent = '❤️'; }
  }
  persist('qv_favorites', App.favorites);
  updateFavBtnState(App.qotd?.id);
  renderFavorites();
  renderStats();
}

function toggleQOTDFav() {
  if (!App.qotd) return;
  toggleFavorite(App.qotd.id, null);
  updateFavBtnState(App.qotd.id);
}

function renderFavorites() {
  const container = $('favorites-grid');
  if (!container) return;
  const favQuotes = QUOTES_DB.filter(q => App.favorites.includes(q.id));
  if (favQuotes.length === 0) {
    container.innerHTML = `
      <div class="favorites-empty">
        <div class="favorites-empty-icon">💫</div>
        <p class="favorites-empty-text">No favorites yet</p>
        <p style="color:var(--text-muted);font-size:0.875rem">Heart quotes you love to save them here</p>
      </div>`;
    return;
  }
  container.innerHTML = '';
  favQuotes.forEach((q, i) => {
    const card = createQuoteCard(q, i * 60);
    container.appendChild(card);
  });
}

// ─── STATS ──────────────────────────────────────────────────
function renderStats() {
  const stats = [
    { id: 'stat-streak',    value: App.streak,             label: 'Day Streak',    icon: '🔥', gradient: 'linear-gradient(90deg,#f59e0b,#ef4444)' },
    { id: 'stat-favorites', value: App.favorites.length,   label: 'Favorites',     icon: '❤️', gradient: 'linear-gradient(90deg,#ec4899,#f43f5e)' },
    { id: 'stat-read',      value: App.totalRead,          label: 'Quotes Read',   icon: '📖', gradient: 'linear-gradient(90deg,#8b5cf6,#a78bfa)' },
    { id: 'stat-total',     value: QUOTES_DB.length,       label: 'Total Quotes',  icon: '🌟', gradient: 'linear-gradient(90deg,#06b6d4,#10b981)' },
  ];
  stats.forEach(s => {
    const card = $(s.id);
    if (!card) return;
    card.querySelector('.stat-value').textContent = s.value.toLocaleString();
    card.style.setProperty('--stat-gradient', s.gradient);
  });
}

// ─── VOICE NARRATION ────────────────────────────────────────
function initNarrationBtn() {}

function narrateQuote(text, author, btn) {
  if (!('speechSynthesis' in window)) {
    showToast('Voice narration not supported in this browser', 'error');
    return;
  }
  if (App.isNarrating) {
    speechSynthesis.cancel();
    App.isNarrating = false;
    $$('.narrating').forEach(b => b.classList.remove('narrating'));
    return;
  }
  const utterance = new SpeechSynthesisUtterance(`${text} — ${author}`);
  utterance.rate = 0.88;
  utterance.pitch = 1.1;
  utterance.volume = 1;
  const voices = speechSynthesis.getVoices();
  const preferred = voices.find(v => v.lang.startsWith('en') && v.name.includes('Female'))
                 || voices.find(v => v.lang.startsWith('en'))
                 || voices[0];
  if (preferred) utterance.voice = preferred;

  utterance.onstart = () => {
    App.isNarrating = true;
    if (btn) btn.classList.add('narrating');
    showToast('🔊 Reading quote aloud…', 'info');
  };
  utterance.onend = utterance.onerror = () => {
    App.isNarrating = false;
    $$('.narrating').forEach(b => b.classList.remove('narrating'));
  };
  speechSynthesis.speak(utterance);
}

function narrateQOTD() {
  if (!App.qotd) return;
  const btn = $('btn-narrate');
  narrateQuote(App.qotd.text, App.qotd.author, btn);
}

// ─── COPY ───────────────────────────────────────────────────
function copyQuote(id, btn) {
  const q = QUOTES_DB.find(q => q.id === id);
  if (!q) return;
  const text = `"${q.text}" — ${q.author}\n\n📱 QuoteVerse | quoteverse.app`;
  navigator.clipboard.writeText(text).then(() => {
    showToast('📋 Copied to clipboard!', 'success');
    if (btn) { const orig = btn.textContent; btn.textContent = '✓'; setTimeout(() => btn.textContent = orig, 1500); }
  }).catch(() => showToast('Could not copy text', 'error'));
}

function copyQOTD() {
  if (!App.qotd) return;
  copyQuote(App.qotd.id, null);
}

// ─── SHARE ──────────────────────────────────────────────────
function shareQuote(id) {
  const q = QUOTES_DB.find(q => q.id === id);
  if (!q) return;
  const text = `"${q.text}" — ${q.author}`;
  if (navigator.share) {
    navigator.share({ title: 'QuoteVerse', text, url: window.location.href }).catch(() => {});
  } else {
    openShareMenu(q);
  }
}

function shareQOTD() {
  if (!App.qotd) return;
  shareQuote(App.qotd.id);
}

function openShareMenu(q) {
  const text = encodeURIComponent(`"${q.text}" — ${q.author}`);
  const url  = encodeURIComponent(window.location.href);
  const opts = [
    { label: '🐦 Twitter', url: `https://twitter.com/intent/tweet?text=${text}&url=${url}&hashtags=QuoteVerse,Inspiration` },
    { label: '💼 LinkedIn', url: `https://www.linkedin.com/shareArticle?mini=true&url=${url}&title=QuoteVerse&summary=${text}` },
    { label: '💬 WhatsApp', url: `https://wa.me/?text=${text}%20${url}` },
    { label: '📘 Facebook', url: `https://www.facebook.com/sharer/sharer.php?u=${url}&quote=${text}` },
  ];
  const menu = document.createElement('div');
  menu.className = 'modal-overlay open';
  menu.id = 'share-temp-modal';
  menu.innerHTML = `
    <div class="modal" style="max-width:360px">
      <button class="modal-close" onclick="document.getElementById('share-temp-modal').remove()">✕</button>
      <h3 class="modal-title">Share Quote</h3>
      <p class="modal-sub">Choose a platform to share on</p>
      <div style="display:flex;flex-direction:column;gap:10px">
        ${opts.map(o => `<a href="${o.url}" target="_blank" rel="noopener"
          onclick="document.getElementById('share-temp-modal').remove()"
          style="display:flex;align-items:center;gap:12px;padding:14px 18px;border-radius:var(--r-md);border:1px solid var(--border);background:var(--surface);color:var(--text-primary);text-decoration:none;font-weight:500;font-size:0.9rem;transition:all var(--t-base)">
          ${o.label}
        </a>`).join('')}
      </div>
    </div>`;
  document.body.appendChild(menu);
  menu.addEventListener('click', e => { if (e.target === menu) menu.remove(); });
}

// ─── SEARCH ─────────────────────────────────────────────────
function initSearch() {
  const overlay  = $('search-overlay');
  const input    = $('search-input');
  const results  = $('search-results');
  let debounceT;

  $('search-toggle').addEventListener('click', () => {
    overlay.classList.add('open');
    setTimeout(() => input.focus(), 100);
  });
  $('search-close').addEventListener('click', closeSearch);
  overlay.addEventListener('click', e => { if (e.target === overlay) closeSearch(); });

  document.addEventListener('keydown', e => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); overlay.classList.add('open'); setTimeout(() => input.focus(), 100); }
    if (e.key === 'Escape') closeSearch();
  });

  input.addEventListener('input', () => {
    clearTimeout(debounceT);
    debounceT = setTimeout(() => {
      const q = input.value.trim().toLowerCase();
      App.searchQuery = q;
      if (!q) { results.innerHTML = ''; return; }
      const matches = QUOTES_DB.filter(quote =>
        quote.text.toLowerCase().includes(q) ||
        quote.author.toLowerCase().includes(q) ||
        quote.category.toLowerCase().includes(q)
      ).slice(0, 8);
      results.innerHTML = matches.length
        ? matches.map((m, i) => `
          <div class="search-result-item" style="animation-delay:${i*50}ms"
               onclick="openQuoteFromSearch(${m.id})">
            <p class="search-result-text">"${highlight(m.text, q)}"</p>
            <div class="search-result-meta">
              <span>— ${m.author}</span>
              <span class="cat-pill">${getCatEmoji(m.category)} ${m.category}</span>
            </div>
          </div>`).join('')
        : `<div style="text-align:center;padding:32px;color:var(--text-muted)">No quotes found for "${q}"</div>`;
    }, 250);
  });
}

function highlight(text, query) {
  const re = new RegExp(`(${escapeRegex(query)})`, 'gi');
  return escapeHtml(text).replace(re, '<mark style="background:rgba(139,92,246,0.3);color:inherit;border-radius:3px;padding:0 2px">$1</mark>');
}

function closeSearch() {
  const overlay = $('search-overlay');
  overlay.classList.remove('open');
  $('search-input').value = '';
  $('search-results').innerHTML = '';
  App.searchQuery = '';
}

function openQuoteFromSearch(id) {
  closeSearch();
  App.currentCategory = 'all';
  App.currentMood = null;
  App.currentPage = 1;
  renderCategoryTabs();
  renderQuoteGrid();
  setTimeout(() => {
    const el = document.querySelector(`[data-quote-id="${id}"]`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    document.getElementById('explore').scrollIntoView({ behavior: 'smooth' });
  }, 300);
}

// ─── AMBIENT MUSIC (Web Audio API) ──────────────────────────
function initMusicPlayer() {
  const player = $('music-player');
  if (player) {
    setTimeout(() => player.classList.add('visible'), 1500);
  }
  updateTrackDisplay();
}

function initAudioContext() {
  if (!App.audioCtx) {
    App.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    App.gainNode = App.audioCtx.createGain();
    App.gainNode.gain.setValueAtTime(0.06, App.audioCtx.currentTime);
    App.gainNode.connect(App.audioCtx.destination);
  }
}

function startMusic() {
  initAudioContext();
  stopOscillators();
  const track = MUSIC_TRACKS[App.currentTrackIdx];

  // Create layered ambient sound
  const freqs = [track.freq, track.freq * 1.5, track.freq * 2, track.freq * 0.5];
  freqs.forEach((freq, i) => {
    const osc = App.audioCtx.createOscillator();
    const oscGain = App.audioCtx.createGain();
    osc.type = i === 0 ? track.type : 'sine';
    osc.frequency.setValueAtTime(freq, App.audioCtx.currentTime);
    oscGain.gain.setValueAtTime(i === 0 ? 0.4 : 0.15 / (i + 1), App.audioCtx.currentTime);
    osc.connect(oscGain);
    oscGain.connect(App.gainNode);
    osc.start();
    App.oscillators.push({ osc, gain: oscGain });
  });

  // Add subtle LFO modulation
  const lfo = App.audioCtx.createOscillator();
  const lfoGain = App.audioCtx.createGain();
  lfo.frequency.setValueAtTime(0.08, App.audioCtx.currentTime);
  lfoGain.gain.setValueAtTime(4, App.audioCtx.currentTime);
  lfo.connect(lfoGain);
  lfoGain.connect(App.oscillators[0]?.osc?.frequency || App.gainNode);
  lfo.start();
  App.oscillators.push({ osc: lfo, gain: lfoGain });

  App.isPlaying = true;
  updatePlayerUI();
}

function stopOscillators() {
  App.oscillators.forEach(({ osc }) => { try { osc.stop(); } catch(e){} });
  App.oscillators = [];
}

function toggleMusic() {
  if (App.isPlaying) {
    if (App.gainNode) {
      App.gainNode.gain.setTargetAtTime(0, App.audioCtx.currentTime, 0.5);
      setTimeout(stopOscillators, 600);
    }
    App.isPlaying = false;
    updatePlayerUI();
    showToast('🎵 Music paused', 'info');
  } else {
    startMusic();
    showToast(`🎵 Playing: ${MUSIC_TRACKS[App.currentTrackIdx].name}`, 'success');
  }
}

function nextTrack() {
  App.currentTrackIdx = (App.currentTrackIdx + 1) % MUSIC_TRACKS.length;
  if (App.isPlaying) startMusic();
  updateTrackDisplay();
  showToast(`🎵 ${MUSIC_TRACKS[App.currentTrackIdx].name}`, 'info');
}
function prevTrack() {
  App.currentTrackIdx = (App.currentTrackIdx - 1 + MUSIC_TRACKS.length) % MUSIC_TRACKS.length;
  if (App.isPlaying) startMusic();
  updateTrackDisplay();
  showToast(`🎵 ${MUSIC_TRACKS[App.currentTrackIdx].name}`, 'info');
}

function updateTrackDisplay() {
  const nameEl = $('track-name');
  const statusEl = $('track-status');
  const track = MUSIC_TRACKS[App.currentTrackIdx];
  if (nameEl) nameEl.textContent = track.name;
  if (statusEl) statusEl.textContent = App.isPlaying ? '▶ Playing' : '⏸ Paused';
}

function updatePlayerUI() {
  const playBtn = $('play-pause-btn');
  const player = $('music-player');
  if (playBtn) playBtn.textContent = App.isPlaying ? '⏸' : '▶';
  if (player) player.classList.toggle('paused', !App.isPlaying);
  updateTrackDisplay();
}

// ─── AI QUOTE GENERATOR ─────────────────────────────────────
function generateAIQuote() {
  const category = $('ai-category').value;
  const topic    = $('ai-topic').value.trim();
  const style    = $('ai-style').value;
  const resultEl = $('ai-result');
  const textEl   = $('ai-result-text');
  const genBtn   = $('generate-btn');

  resultEl.classList.remove('visible');
  resultEl.innerHTML = `<div class="ai-generating"><div class="ai-spinner"></div> Generating your personalized quote…</div>`;
  resultEl.classList.add('visible');
  genBtn.disabled = true;
  genBtn.textContent = '⏳ Generating…';

  setTimeout(() => {
    const quote = buildAIQuote(category, topic, style);
    textEl && (textEl.textContent = '');
    resultEl.innerHTML = `
      <p id="ai-result-text" style="font-family:var(--font-display);font-style:italic;font-size:1.25rem;font-weight:700;line-height:1.55;color:var(--text-primary);margin-bottom:12px">"${quote}"</p>
      <div style="font-size:0.85rem;color:var(--text-secondary);margin-bottom:20px">— QuoteVerse AI · ${capitalize(style)} style</div>
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        <button class="action-btn" onclick="copyAIQuote('${escapeForAttr(quote)}')">📋 Copy</button>
        <button class="action-btn" onclick="narrateQuote('${escapeForAttr(quote)}','QuoteVerse AI',this)">🔊 Listen</button>
        <button class="action-btn" onclick="openImageModalWithText('${escapeForAttr(quote)}','QuoteVerse AI')">🖼️ Create Image</button>
      </div>`;
    typewriterEffect($('ai-result-text') || resultEl.querySelector('p'), quote);
    genBtn.disabled = false;
    genBtn.textContent = '✨ Generate Quote';
  }, 1600 + Math.random() * 800);
}

function typewriterEffect(el, text) {
  if (!el) return;
  const full = `"${text}"`;
  el.textContent = '';
  let i = 0;
  const interval = setInterval(() => {
    el.textContent += full[i++];
    if (i >= full.length) clearInterval(interval);
  }, 18);
}

function buildAIQuote(category, topic, style) {
  const templates = AI_TEMPLATES[category] || AI_TEMPLATES.motivational;
  let tmpl = templates[Math.floor(Math.random() * templates.length)];
  Object.entries(AI_WORDS).forEach(([key, words]) => {
    const re = new RegExp(`{${key}}`, 'g');
    tmpl = tmpl.replace(re, () => words[Math.floor(Math.random() * words.length)]);
  });
  if (topic) {
    const topicInsert = ` — especially when it comes to ${topic}`;
    const halfway = Math.floor(tmpl.length / 2);
    const insertPoint = tmpl.indexOf('.', halfway) + 1 || tmpl.length;
    tmpl = tmpl.slice(0, insertPoint) + topicInsert + tmpl.slice(insertPoint);
  }
  const styleMap = {
    inspirational: tmpl,
    philosophical: tmpl.replace(/\./g, ';').replace(/,/g, '—'),
    poetic: tmpl.split('. ').join('.\nFor in the quiet spaces,\n'),
    humorous: tmpl + ' (And yes, you needed to hear that today.)',
  };
  return styleMap[style] || tmpl;
}

function copyAIQuote(text) {
  navigator.clipboard.writeText(`"${text}" — QuoteVerse AI`).then(() => showToast('📋 Copied!', 'success'));
}

// ─── QUOTE IMAGE GENERATOR (Canvas) ─────────────────────────
const CANVAS_THEMES = {
  cosmic:   { bg: ['#0f0c29','#302b63','#24243e'], text: '#ffffff', accent: '#a78bfa' },
  sunset:   { bg: ['#f83600','#f9d423'],           text: '#ffffff', accent: '#fff9c4' },
  ocean:    { bg: ['#1a1a2e','#16213e','#0f3460'], text: '#e0e0e0', accent: '#64ffda' },
  rose:     { bg: ['#fc5c7d','#6a3093'],           text: '#ffffff', accent: '#fce4ec' },
  forest:   { bg: ['#134e5e','#71b280'],           text: '#ffffff', accent: '#c8e6c9' },
  minimal:  { bg: ['#ffffff','#f5f5f5'],           text: '#1a1a2a', accent: '#8b5cf6' },
};

let canvasQuoteText = '', canvasAuthorText = '';

function openImageModal(id) {
  const q = QUOTES_DB.find(q => q.id === id);
  if (!q) return;
  openImageModalWithText(q.text, q.author);
}

function openImageModalWithText(text, author) {
  canvasQuoteText = text;
  canvasAuthorText = author;
  $('image-modal-overlay').classList.add('open');
  drawQuoteCanvas(App.canvasTheme);
}

function closeImageModal() {
  $('image-modal-overlay').classList.remove('open');
}

function setCanvasTheme(theme) {
  App.canvasTheme = theme;
  $$('.canvas-theme-btn').forEach(b => b.classList.toggle('active', b.dataset.theme === theme));
  drawQuoteCanvas(theme);
}

function drawQuoteCanvas(themeName) {
  const canvas = $('quote-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width  = 1200;
  const H = canvas.height = 630;
  const theme = CANVAS_THEMES[themeName] || CANVAS_THEMES.cosmic;

  // Background gradient
  const grd = ctx.createLinearGradient(0, 0, W, H);
  theme.bg.forEach((color, i) => grd.addColorStop(i / (theme.bg.length - 1), color));
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, W, H);

  // Decorative circles
  ctx.save();
  ctx.globalAlpha = 0.1;
  ctx.beginPath();
  ctx.arc(W * 0.9, H * 0.1, 200, 0, Math.PI * 2);
  ctx.fillStyle = theme.accent; ctx.fill();
  ctx.beginPath();
  ctx.arc(W * 0.1, H * 0.9, 150, 0, Math.PI * 2);
  ctx.fillStyle = theme.accent; ctx.fill();
  ctx.restore();

  // Top accent bar
  ctx.save();
  const barGrd = ctx.createLinearGradient(80, 0, W - 80, 0);
  barGrd.addColorStop(0, 'transparent');
  barGrd.addColorStop(0.3, theme.accent);
  barGrd.addColorStop(0.7, theme.accent);
  barGrd.addColorStop(1, 'transparent');
  ctx.fillStyle = barGrd;
  ctx.fillRect(80, 60, W - 160, 3);
  ctx.restore();

  // Big quote mark
  ctx.save();
  ctx.font = 'bold 220px Georgia, serif';
  ctx.fillStyle = theme.accent;
  ctx.globalAlpha = 0.12;
  ctx.fillText('"', 60, 260);
  ctx.restore();

  // Quote text (word-wrapped)
  ctx.fillStyle = theme.text;
  ctx.textAlign = 'center';
  const maxW = W - 200;
  const words = canvasQuoteText.split(' ');
  const fontSizes = [52, 44, 38, 32, 28];
  let fontSize = 52;
  for (let fs of fontSizes) {
    ctx.font = `italic bold ${fs}px 'Georgia', serif`;
    const lines = wrapText(ctx, canvasQuoteText, maxW);
    if (lines.length <= 5 && fs <= 52) { fontSize = fs; break; }
  }
  ctx.font = `italic bold ${fontSize}px 'Georgia', serif`;
  const lines = wrapText(ctx, canvasQuoteText, maxW);
  const lineH = fontSize * 1.45;
  const totalH = lines.length * lineH;
  let y = (H - totalH) / 2 - 20;
  lines.forEach(line => {
    ctx.globalAlpha = 1;
    ctx.shadowColor = 'rgba(0,0,0,0.3)';
    ctx.shadowBlur = 20;
    ctx.fillText(line, W / 2, y);
    y += lineH;
  });
  ctx.shadowBlur = 0;

  // Author
  ctx.font = `600 26px 'Arial', sans-serif`;
  ctx.fillStyle = theme.accent;
  ctx.globalAlpha = 0.9;
  ctx.fillText(`— ${canvasAuthorText}`, W / 2, y + 30);

  // Divider
  ctx.globalAlpha = 0.3;
  ctx.beginPath();
  ctx.moveTo(W/2 - 60, y + 55); ctx.lineTo(W/2 + 60, y + 55);
  ctx.strokeStyle = theme.accent; ctx.lineWidth = 1; ctx.stroke();

  // Branding
  ctx.font = `500 20px 'Arial', sans-serif`;
  ctx.fillStyle = theme.accent;
  ctx.globalAlpha = 0.6;
  ctx.fillText('✦ QuoteVerse', W / 2, H - 50);

  // Bottom bar
  const botGrd = ctx.createLinearGradient(80, 0, W - 80, 0);
  botGrd.addColorStop(0, 'transparent');
  botGrd.addColorStop(0.5, theme.accent);
  botGrd.addColorStop(1, 'transparent');
  ctx.fillStyle = botGrd;
  ctx.globalAlpha = 0.4;
  ctx.fillRect(80, H - 70, W - 160, 2);
  ctx.globalAlpha = 1;
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else { line = test; }
  }
  if (line) lines.push(line);
  return lines;
}

function downloadCanvasImage() {
  const canvas = $('quote-canvas');
  if (!canvas) return;
  const link = document.createElement('a');
  link.download = `quoteverse-${Date.now()}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
  showToast('🖼️ Image downloaded!', 'success');
}

function openQOTDImageModal() {
  if (!App.qotd) return;
  openImageModalWithText(App.qotd.text, App.qotd.author);
}

// ─── MODALS ─────────────────────────────────────────────────
function initModals() {
  $$('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', e => {
      if (e.target === overlay) overlay.classList.remove('open');
    });
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') $$('.modal-overlay.open').forEach(o => o.classList.remove('open'));
  });
}

function openAuthModal() {
  if (App.user) {
    openUserMenu();
    return;
  }
  $('auth-modal-overlay').classList.add('open');
}

function closeAuthModal() { $('auth-modal-overlay').classList.remove('open'); }

function switchAuthTab(tab) {
  $$('.auth-tab').forEach(t => t.classList.toggle('active', t.dataset.tab === tab));
  $('login-form').style.display = tab === 'login' ? '' : 'none';
  $('register-form').style.display = tab === 'register' ? '' : 'none';
}

function handleLogin(e) {
  e.preventDefault();
  const email = $('login-email').value.trim();
  const pass  = $('login-pass').value.trim();
  if (!email || !pass) { showToast('Please fill all fields', 'error'); return; }
  App.user = { name: email.split('@')[0], email, avatar: email[0].toUpperCase() };
  persist('qv_user', App.user);
  closeAuthModal();
  updateAuthBtn();
  showToast(`👋 Welcome back, ${App.user.name}!`, 'success');
}

function handleRegister(e) {
  e.preventDefault();
  const name  = $('reg-name').value.trim();
  const email = $('reg-email').value.trim();
  const pass  = $('reg-pass').value.trim();
  if (!name || !email || !pass) { showToast('Please fill all fields', 'error'); return; }
  App.user = { name, email, avatar: name[0].toUpperCase() };
  persist('qv_user', App.user);
  closeAuthModal();
  updateAuthBtn();
  showToast(`🎉 Welcome to QuoteVerse, ${name}!`, 'success');
}

function updateAuthBtn() {
  const btn = $('auth-btn');
  if (!btn) return;
  if (App.user) {
    btn.innerHTML = `<span style="width:32px;height:32px;border-radius:50%;background:linear-gradient(135deg,var(--primary),var(--secondary));display:flex;align-items:center;justify-content:center;font-weight:700;font-size:0.8rem;color:#fff">${App.user.avatar}</span>`;
    btn.title = App.user.name;
  } else {
    btn.innerHTML = 'Sign In';
  }
}

function openUserMenu() {
  const menu = document.createElement('div');
  menu.className = 'modal-overlay open';
  menu.id = 'user-menu-temp';
  menu.innerHTML = `
    <div class="modal" style="max-width:340px">
      <button class="modal-close" onclick="document.getElementById('user-menu-temp').remove()">✕</button>
      <div style="text-align:center;margin-bottom:24px">
        <div style="width:72px;height:72px;border-radius:50%;background:linear-gradient(135deg,var(--primary),var(--secondary));display:flex;align-items:center;justify-content:center;font-size:1.8rem;font-weight:700;color:#fff;margin:0 auto 12px">${App.user.avatar}</div>
        <div style="font-size:1.1rem;font-weight:700">${App.user.name}</div>
        <div style="font-size:0.85rem;color:var(--text-muted)">${App.user.email}</div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;margin-bottom:24px">
        <div style="text-align:center;padding:16px;background:var(--surface);border-radius:var(--r-md);border:1px solid var(--border)">
          <div style="font-size:1.5rem;font-weight:800;color:var(--primary)">${App.streak}</div>
          <div style="font-size:0.7rem;color:var(--text-muted)">🔥 Streak</div>
        </div>
        <div style="text-align:center;padding:16px;background:var(--surface);border-radius:var(--r-md);border:1px solid var(--border)">
          <div style="font-size:1.5rem;font-weight:800;color:var(--secondary)">${App.favorites.length}</div>
          <div style="font-size:0.7rem;color:var(--text-muted)">❤️ Saved</div>
        </div>
        <div style="text-align:center;padding:16px;background:var(--surface);border-radius:var(--r-md);border:1px solid var(--border)">
          <div style="font-size:1.5rem;font-weight:800;color:var(--accent)">${App.totalRead}</div>
          <div style="font-size:0.7rem;color:var(--text-muted)">📖 Read</div>
        </div>
      </div>
      <button onclick="logout();document.getElementById('user-menu-temp').remove()" class="btn-ghost" style="width:100%">Sign Out</button>
    </div>`;
  document.body.appendChild(menu);
  menu.addEventListener('click', e => { if (e.target === menu) menu.remove(); });
}

function logout() {
  App.user = null;
  persist('qv_user', null);
  updateAuthBtn();
  showToast('Signed out. See you tomorrow! 👋', 'info');
}

// ─── SCROLL REVEAL ──────────────────────────────────────────
function initScrollReveal() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('visible');
        observer.unobserve(e.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
  $$('.reveal').forEach(el => observer.observe(el));
}

// ─── TOAST NOTIFICATIONS ────────────────────────────────────
function showToast(message, type = 'info') {
  const icons = { success: '✅', error: '❌', info: 'ℹ️' };
  const container = $('toast-container');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span class="toast-icon">${icons[type]}</span><span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('out');
    setTimeout(() => toast.remove(), 350);
  }, 3000);
}

// ─── UTILITIES ──────────────────────────────────────────────
function escapeHtml(str) {
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}
function escapeForAttr(str) {
  return String(str).replace(/'/g,"\\'").replace(/"/g,'&quot;').replace(/\n/g,' ');
}
function escapeRegex(str) { return str.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'); }
function capitalize(str) { return str ? str[0].toUpperCase() + str.slice(1) : str; }

// ─── GLOBAL CLICK HANDLERS ──────────────────────────────────
window.toggleTheme        = toggleTheme;
window.selectMood         = selectMood;
window.selectCategory     = selectCategory;
window.loadMore           = loadMore;
window.toggleFavorite     = toggleFavorite;
window.toggleQOTDFav      = toggleQOTDFav;
window.narrateQuote       = narrateQuote;
window.narrateQOTD        = narrateQOTD;
window.copyQuote          = copyQuote;
window.copyQOTD           = copyQOTD;
window.shareQuote         = shareQuote;
window.shareQOTD          = shareQOTD;
window.generateAIQuote    = generateAIQuote;
window.copyAIQuote        = copyAIQuote;
window.openImageModal     = openImageModal;
window.openImageModalWithText = openImageModalWithText;
window.openQOTDImageModal = openQOTDImageModal;
window.closeImageModal    = closeImageModal;
window.setCanvasTheme     = setCanvasTheme;
window.downloadCanvasImage = downloadCanvasImage;
window.toggleMusic        = toggleMusic;
window.nextTrack          = nextTrack;
window.prevTrack          = prevTrack;
window.openAuthModal      = openAuthModal;
window.closeAuthModal     = closeAuthModal;
window.switchAuthTab      = switchAuthTab;
window.handleLogin        = handleLogin;
window.handleRegister     = handleRegister;
window.openShareMenu      = openShareMenu;
window.logout             = logout;
