// ===== popup.js =====

const state = {
  capturedDataURL: null,
  pageTitle: '',
  format: 'png',
  scale: 1,           // unused for captureVisibleTab (native DPR is used)
  cancelled: false,
  capturing: false
};

const $ = id => document.getElementById(id);
const captureFullBtn  = $('captureFullPage');
const captureVisBtn   = $('captureVisible');
const progressSection = $('progressSection');
const progressBar     = $('progressBar');
const progressText    = $('progressText');
const previewSection  = $('previewSection');
const previewImg      = $('previewImg');
const previewOverlay  = $('previewOverlay');
const downloadSection = $('downloadSection');
const downloadBtn     = $('downloadBtn');
const newCaptureBtn   = $('newCaptureBtn');
const cancelBtn       = $('cancelCapture');
const themeToggle     = $('themeToggle');
const notification    = $('notification');

// ── Theme ──────────────────────────────────────────────────────────────────
function initTheme() {
  chrome.storage.local.get('theme', ({ theme }) => {
    const t = theme || 'light';
    document.documentElement.setAttribute('data-theme', t);
    themeToggle.textContent = t === 'dark' ? '☀️' : '🌙';
  });
}
themeToggle.addEventListener('click', () => {
  const cur  = document.documentElement.getAttribute('data-theme') || 'light';
  const next = cur === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  themeToggle.textContent = next === 'dark' ? '☀️' : '🌙';
  chrome.storage.local.set({ theme: next });
});

// ── Format & Quality ───────────────────────────────────────────────────────
document.querySelectorAll('input[name="format"]').forEach(r => {
  r.addEventListener('change', () => {
    state.format = r.value;
    if (state.capturedDataURL) showPreview();
  });
});
document.querySelectorAll('.quality-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.quality-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
  });
});

// ── Progress ───────────────────────────────────────────────────────────────
function setProgress(pct, text) {
  progressBar.style.width  = Math.min(Math.max(pct, 0), 100) + '%';
  progressText.textContent = text;
}
function showProgress() {
  progressSection.style.display = 'flex';
  previewSection.style.display  = 'none';
  downloadSection.style.display = 'none';
  setProgress(0, 'Initializing...');
}
function hideProgress() { progressSection.style.display = 'none'; }

// ── Notification ───────────────────────────────────────────────────────────
let notifTimer;
function showNotification(msg, type = '') {
  clearTimeout(notifTimer);
  notification.textContent = msg;
  notification.className   = `notification show ${type}`;
  notifTimer = setTimeout(() => { notification.className = 'notification'; }, 3500);
}

// ── Load image from dataURL ────────────────────────────────────────────────
function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img   = new Image();
    img.onload  = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load tile.'));
    img.src     = src;
  });
}

// ── Listen for messages from background worker ─────────────────────────────
chrome.runtime.onMessage.addListener((msg) => {
  if (msg.action === 'progress') {
    setProgress(msg.pct, msg.text);
    return;
  }

  if (msg.action === 'captureResult') {
    finishCapture(msg.dataURL);
    return;
  }

  if (msg.action === 'captureError') {
    hideProgress();
    state.capturing = false;
    setButtonsDisabled(false);
    showNotification('❌ ' + msg.error, 'error');
  }
});

function finishCapture(dataURL) {
  state.capturedDataURL = dataURL;
  state.capturing       = false;
  setButtonsDisabled(false);
  setProgress(100, 'Done!');
  setTimeout(() => {
    hideProgress();
    showPreview();
    showNotification('✅ Capture complete!', 'success');
  }, 300);
}

// ── Start capture ──────────────────────────────────────────────────────────
async function startCapture(captureType) {
  if (state.capturing) return;
  state.capturing       = true;
  state.cancelled       = false;
  state.capturedDataURL = null;

  setButtonsDisabled(true);
  showProgress();
  setProgress(5, 'Getting active tab...');

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    if (!tab) throw new Error('No active tab found.');
    if (!tab.url ||
        tab.url.startsWith('chrome://') ||
        tab.url.startsWith('chrome-extension://') ||
        tab.url.startsWith('edge://') ||
        tab.url.startsWith('about:')) {
      throw new Error('Cannot capture browser internal pages.');
    }

    state.pageTitle = tab.title || 'WebCapture';

    // Delegate to background service worker
    chrome.runtime.sendMessage({
      action:      'startCapture',
      tabId:       tab.id,
      captureType
    });

    // Progress + result come back via onMessage listener above

  } catch (err) {
    hideProgress();
    state.capturing = false;
    setButtonsDisabled(false);
    showNotification('❌ ' + err.message, 'error');
  }
}

// ── Preview ────────────────────────────────────────────────────────────────
function showPreview() {
  previewSection.style.display  = 'flex';
  downloadSection.style.display = 'flex';
  if (state.format === 'pdf') {
    previewImg.style.display     = 'none';
    previewOverlay.style.display = 'flex';
  } else {
    previewImg.style.display     = 'block';
    previewOverlay.style.display = 'none';
    previewImg.src = state.capturedDataURL;
  }
}

// ── Download ───────────────────────────────────────────────────────────────
downloadBtn.addEventListener('click', async () => {
  if (!state.capturedDataURL) return;
  downloadBtn.disabled  = true;
  downloadBtn.innerHTML = '⏳ Preparing...';
  try {
    if      (state.format === 'pdf')  await downloadAsPDF();
    else if (state.format === 'jpeg') await downloadAsJPEG();
    else                               downloadAsPNG();
    showNotification('✅ Download started!', 'success');
  } catch (err) {
    showNotification('❌ Download failed: ' + err.message, 'error');
  } finally {
    downloadBtn.disabled  = false;
    downloadBtn.innerHTML = '<span class="btn-icon">⬇️</span> Download';
  }
});

function downloadAsPNG() {
  downloadDataURL(state.capturedDataURL, generateFilename(state.pageTitle, 'png'));
}

async function downloadAsJPEG() {
  const img = await loadImage(state.capturedDataURL);
  const c   = document.createElement('canvas');
  c.width   = img.naturalWidth;
  c.height  = img.naturalHeight;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(img, 0, 0);
  downloadDataURL(c.toDataURL('image/jpeg', 0.92), generateFilename(state.pageTitle, 'jpg'));
}

async function downloadAsPDF() {
  const img       = await loadImage(state.capturedDataURL);
  const { jsPDF } = window.jspdf;
  const pdfW      = 595.28;
  const pdfH      = (img.naturalHeight / img.naturalWidth) * pdfW;
  const pdf       = new jsPDF({
    orientation: pdfH > pdfW ? 'portrait' : 'landscape',
    unit: 'pt', format: [pdfW, pdfH]
  });
  pdf.addImage(state.capturedDataURL, 'PNG', 0, 0, pdfW, pdfH, '', 'FAST');
  pdf.save(generateFilename(state.pageTitle, 'pdf'));
}

// ── Cancel ─────────────────────────────────────────────────────────────────
cancelBtn.addEventListener('click', () => {
  state.cancelled = true;
  state.capturing = false;
  hideProgress();
  setButtonsDisabled(false);
  showNotification('Capture cancelled.');
});

// ── New Capture ────────────────────────────────────────────────────────────
newCaptureBtn.addEventListener('click', () => {
  state.capturedDataURL = null;
  previewSection.style.display  = 'none';
  downloadSection.style.display = 'none';
  previewImg.src = '';
});

// ── Wire buttons ───────────────────────────────────────────────────────────
captureFullBtn.addEventListener('click', () => startCapture('captureFullPage'));
captureVisBtn.addEventListener('click',  () => startCapture('captureVisible'));

function setButtonsDisabled(v) {
  captureFullBtn.disabled = v;
  captureVisBtn.disabled  = v;
}

initTheme();
