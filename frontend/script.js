/* ============================================
   BannerAI — Frontend Logic
   Flask + Gemini Backend Integration
   ============================================ */

// ── Config ──
const API_BASE = 'http://localhost:5000/api';

// ── DOM refs ──
const form            = document.getElementById('generatorForm');
const campaignNameEl  = document.getElementById('campaignName');
const campaignTypeEl  = document.getElementById('campaignType');
const emotionEl       = document.getElementById('emotion');
const themeDescEl     = document.getElementById('themeDesc');
const generateBtn     = document.getElementById('generateBtn');
const btnText         = document.getElementById('btnText');
const btnContent      = document.getElementById('btnContent');
const aiSuggestionBtn = document.getElementById('aiSuggestionBtn');
const alertBox        = document.getElementById('alertBox');
const bannersSection  = document.getElementById('bannersSection');
const bannersGrid     = document.getElementById('bannersGrid');
const sectionMeta     = document.getElementById('sectionMeta');
const statusDot       = document.querySelector('.status-dot');
const statusText      = document.querySelector('.status-text');

let lastResponseData = null;

// ── Health Check on load ──
(async function checkHealth() {
  try {
    const res = await fetch(`${API_BASE}/health`, { signal: AbortSignal.timeout(4000) });
    if (res.ok) {
      const data = await res.json();
      if (data.gemini_key_configured) {
        setStatus('online', '✦ Gemini Ready');
      } else {
        setStatus('error', 'API Key Missing');
        showAlert('⚠️ Gemini API key not set. Open backend/.env and add your key, then restart Flask.', 'warning');
      }
    } else {
      setStatus('error', 'Backend Error');
    }
  } catch {
    setStatus('offline', 'Flask Offline');
  }
})();

function setStatus(state, label) {
  statusDot.className = `status-dot ${state}`;
  statusText.textContent = label;
}

// ── AI Name Suggestion ──
const SUGGESTIONS = {
  sale:         ['Mega Summer Sale', 'Flash Deals Fest', 'Year-End Clearance', 'Big Billion Blowout'],
  festival:     ['Diwali Bonanza', 'New Year Gala', 'Holi Splash Sale', 'Christmas Extravaganza'],
  event:        ['Tech Summit 2026', 'Product Launch Day', 'Annual Meetup', 'Grand Opening Night'],
  announcement: ['New Arrival Alert', 'Platform Update 2026', 'Service Launched', 'App Goes Live'],
};

aiSuggestionBtn.addEventListener('click', () => {
  const type = campaignTypeEl.value;
  if (!type) {
    showAlert('Select a campaign type first to get name suggestions.', 'info');
    return;
  }
  const picks = SUGGESTIONS[type] || [];
  const pick = picks[Math.floor(Math.random() * picks.length)];
  campaignNameEl.value = pick;
  campaignNameEl.focus();
  showAlert(`💡 How about "${pick}"? Feel free to edit or generate!`, 'info');
});

// ── Form Submit ──
form.addEventListener('submit', async (e) => {
  e.preventDefault();

  const campaignName = campaignNameEl.value.trim();
  const campaignType = campaignTypeEl.value;
  const emotion      = emotionEl.value;
  const theme        = themeDescEl.value.trim();

  if (!campaignName) { showAlert('Please enter a campaign name.', 'warning'); return; }
  if (!campaignType) { showAlert('Please select a campaign type.', 'warning'); return; }
  if (!emotion)      { showAlert('Please select an emotion / tone.', 'warning'); return; }

  // Show skeletons
  setLoading(true);
  showSkeletons();
  clearAlert();

  try {
    const res = await fetch(`${API_BASE}/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ campaign_name: campaignName, type: campaignType, emotion, theme }),
      signal: AbortSignal.timeout(30000),
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.error || `Server responded with ${res.status}`);
    }

    lastResponseData = data;
    renderBanners(data);
    showAlert(`✦ 3 banners generated for "${campaignName}" — Gemini magic!`, 'success');

  } catch (err) {
    console.error('Generate error:', err);
    // Try local fallback
    const fallbackData = generateLocalFallback(campaignName, campaignType, emotion);
    lastResponseData = fallbackData;
    renderBanners(fallbackData);
    showAlert(`⚠️ Flask offline — showing local preview. Start Flask for Gemini-powered banners.`, 'warning');
  } finally {
    setLoading(false);
  }
});

// ── Skeleton Loaders ──
function showSkeletons() {
  bannersSection.classList.remove('hidden');
  bannersGrid.innerHTML = `
    ${[0,1,2].map(() => `
      <div class="skeleton-card">
        <div class="skeleton-visual"></div>
        <div class="skeleton-meta">
          <div class="skeleton-line"></div>
          <div class="skeleton-line"></div>
          <div class="skeleton-line short"></div>
        </div>
      </div>
    `).join('')}
  `;
}

// ── Render Banners ──
function renderBanners(data) {
  const { campaign_name, type, emotion, banners } = data;

  sectionMeta.textContent =
    `"${campaign_name}" · ${capitalise(type)} · ${capitalise(emotion)} · ${banners.length} variations`;

  bannersGrid.innerHTML = banners.map((b, i) => createBannerCardHTML(b, i, campaign_name)).join('');

  bannersSection.classList.remove('hidden');
  bannersSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function createBannerCardHTML(banner, idx, campaignName) {
  const { headline, subtext, cta, gradient, icon } = banner;
  const safeHeadline = escHtml(headline);
  const safeSubtext  = escHtml(subtext);
  const safeCta      = escHtml(cta);
  const safeName     = escHtml(campaignName);

  return `
    <div class="banner-card" data-index="${idx}">
      <div class="banner-visual" style="background: ${gradient};" data-gradient="${gradient}">
        <div class="banner-inner">
          <span class="banner-type-icon">${icon || '✦'}</span>
          <div class="banner-headline">${safeHeadline}</div>
          <div class="banner-subtext">${safeSubtext}</div>
          <div class="banner-cta">${safeCta}</div>
        </div>
      </div>
      <div class="banner-meta">
        <div class="banner-number">Variation ${idx + 1} · ${safeName}</div>
        <div class="banner-copy-preview">${safeHeadline} — ${safeSubtext}</div>
        <div class="banner-actions">
          <button class="btn-download" onclick="downloadBanner(${idx})" id="download-btn-${idx}">
            ⬇ Download PNG
          </button>
          <button class="btn-copy" onclick="copyBannerText(${idx})" id="copy-btn-${idx}">
            📋 Copy
          </button>
        </div>
      </div>
    </div>
  `;
}

// ── Download Banner ──
async function downloadBanner(idx) {
  const card = document.querySelector(`.banner-card[data-index="${idx}"]`);
  if (!card) return;

  const visual = card.querySelector('.banner-visual');
  const dlBtn  = document.getElementById(`download-btn-${idx}`);

  dlBtn.textContent = '⏳ Preparing…';
  dlBtn.disabled = true;

  try {
    // Clone and render at 1080x1080
    const stage = document.getElementById('downloadStage');
    const clone  = visual.cloneNode(true);
    clone.style.cssText = `
      width: 1080px; height: 1080px;
      display: flex; align-items: center; justify-content: center;
      text-align: center; padding: 60px;
      background: ${visual.style.background};
    `;
    // Scale up font sizes
    const headline = clone.querySelector('.banner-headline');
    const sub      = clone.querySelector('.banner-subtext');
    const cta      = clone.querySelector('.banner-cta');
    if (headline) headline.style.fontSize = '72px';
    if (sub)      sub.style.fontSize = '32px';
    if (cta)      { cta.style.fontSize = '26px'; cta.style.padding = '16px 40px'; }

    stage.innerHTML = '';
    stage.appendChild(clone);

    const canvas = await html2canvas(clone, {
      scale: 1,
      useCORS: true,
      logging: false,
      backgroundColor: null,
      width: 1080,
      height: 1080,
    });

    const link = document.createElement('a');
    link.href = canvas.toDataURL('image/png');
    link.download = `banner-${lastResponseData?.type || 'ai'}-v${idx + 1}-${Date.now()}.png`;
    link.click();

    showAlert('✦ Banner downloaded at 1080×1080px!', 'success');
  } catch (err) {
    console.error('Download error:', err);
    showAlert('Download failed: ' + err.message, 'danger');
  } finally {
    dlBtn.textContent = '⬇ Download PNG';
    dlBtn.disabled = false;
  }
}

// ── Copy Banner Text ──
function copyBannerText(idx) {
  if (!lastResponseData?.banners?.[idx]) return;
  const b = lastResponseData.banners[idx];
  const text = `${b.headline}\n${b.subtext}\n${b.cta}`;
  navigator.clipboard.writeText(text)
    .then(() => showAlert('📋 Banner text copied to clipboard!', 'success'))
    .catch(() => showAlert('Copy failed — try again.', 'danger'));
}

// ── Local Fallback (no Flask) ──
const LOCAL_TEMPLATES = {
  sale: [
    { headline: '🔥 MEGA DEALS AWAIT', subtext: 'Unbeatable prices for a limited time', cta: 'Shop Now' },
    { headline: '💥 BIG SALE IS LIVE', subtext: 'Don\'t miss out — stock flying fast', cta: 'Grab Deals' },
    { headline: '⚡ SAVE BIG TODAY', subtext: 'Exclusive discounts just for you',      cta: 'See Offers' },
  ],
  festival: [
    { headline: '🎉 CELEBRATE WITH US', subtext: 'Special festive offers everywhere', cta: 'Join The Fest' },
    { headline: '✨ FESTIVE MAGIC', subtext: 'Joy, gifts and incredible savings',       cta: 'Explore Now' },
    { headline: '🎊 BONANZA TIME', subtext: 'Biggest festival sale of the year',        cta: 'Shop Fest' },
  ],
  event: [
    { headline: '🚀 JOIN THE EVENT', subtext: 'An experience you won\'t forget',        cta: 'Register Now' },
    { headline: '📅 DON\'T MISS OUT', subtext: 'Limited seats — reserve yours today',   cta: 'Book Seat' },
    { headline: '⭐ EXCLUSIVE EVENT', subtext: 'Be part of something extraordinary',    cta: 'Get Access' },
  ],
  announcement: [
    { headline: '📢 BIG NEWS IS HERE', subtext: 'Something exciting is happening',       cta: 'Learn More' },
    { headline: '🔔 NEW UPDATE LIVE', subtext: 'We\'ve been working hard for you',       cta: 'See What\'s New' },
    { headline: '⚡ JUST ANNOUNCED', subtext: 'Read the full details right now',          cta: 'Read More' },
  ],
};

const LOCAL_GRADIENTS = {
  sale:         ['linear-gradient(135deg,#f97316,#fbbf24)', 'linear-gradient(135deg,#ef4444,#f97316)', 'linear-gradient(135deg,#ec4899,#f43f5e)'],
  festival:     ['linear-gradient(135deg,#8b5cf6,#ec4899)', 'linear-gradient(135deg,#f59e0b,#ef4444)', 'linear-gradient(135deg,#06b6d4,#8b5cf6)'],
  event:        ['linear-gradient(135deg,#0ea5e9,#6366f1)', 'linear-gradient(135deg,#10b981,#0ea5e9)', 'linear-gradient(135deg,#6366f1,#8b5cf6)'],
  announcement: ['linear-gradient(135deg,#1e40af,#0ea5e9)', 'linear-gradient(135deg,#374151,#6b7280)', 'linear-gradient(135deg,#0f172a,#1e40af)'],
};
const ICONS = { sale:'🛍️', festival:'🎉', event:'📅', announcement:'📢' };

function generateLocalFallback(name, type, emotion) {
  const templates = LOCAL_TEMPLATES[type] || LOCAL_TEMPLATES.sale;
  const gradients = LOCAL_GRADIENTS[type] || LOCAL_GRADIENTS.sale;
  const banners = templates.slice(0,3).map((t, i) => ({
    ...t,
    gradient: gradients[i],
    accent: '#6366f1',
    icon: ICONS[type] || '✦',
  }));
  return { campaign_name: name, type, emotion, banners };
}

// ── UI Helpers ──
function setLoading(on) {
  generateBtn.disabled = on;
  generateBtn.classList.toggle('loading', on);
  btnText.textContent = on ? 'Asking Gemini…' : 'Generate with Gemini';
}

function showAlert(msg, type = 'info') {
  alertBox.className = `alert-box ${type}`;
  alertBox.textContent = msg;
  clearTimeout(alertBox._timer);
  if (type !== 'danger') {
    alertBox._timer = setTimeout(() => clearAlert(), 5000);
  }
}
function clearAlert() {
  alertBox.className = 'alert-box hidden';
  alertBox.textContent = '';
}

function escHtml(str = '') {
  const d = document.createElement('div');
  d.textContent = str;
  return d.innerHTML;
}

function capitalise(s = '') {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// ── Init ──
console.log('🎨 BannerAI loaded — Flask:', API_BASE);
