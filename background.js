// ===== background.js — Service Worker =====

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

// ── Message listener ───────────────────────────────────────────────────────
chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg.action !== 'startCapture') return;
  sendResponse({ ack: true });
  runCapture(msg.tabId, msg.captureType).catch(err => {
    chrome.runtime.sendMessage({ action: 'captureError', error: err.message }).catch(() => {});
  });
  return true;
});

// ── Push progress to popup ─────────────────────────────────────────────────
function push(pct, text) {
  chrome.runtime.sendMessage({ action: 'progress', pct, text }).catch(() => {});
}

// ── Get page scroll dimensions ─────────────────────────────────────────────
async function getPageInfo(tabId) {
  const [res] = await chrome.scripting.executeScript({
    target: { tabId },
    world: 'MAIN',
    func: () => ({
      scrollW:  Math.max(document.body.scrollWidth,  document.documentElement.scrollWidth),
      scrollH:  Math.max(document.body.scrollHeight, document.documentElement.scrollHeight),
      viewW:    window.innerWidth,
      viewH:    window.innerHeight,
      devicePR: window.devicePixelRatio || 1
    })
  });
  return res.result;
}

// ── Attach debugger, run fn, detach ───────────────────────────────────────
async function withDebugger(tabId, fn) {
  const target = { tabId };
  await chrome.debugger.attach(target, '1.3');
  try {
    return await fn(target);
  } finally {
    await chrome.debugger.detach(target).catch(() => {});
  }
}

// ── Full-page capture via debugger (single call, no tiling) ───────────────
async function captureFullPageDebugger(tabId) {
  push(20, 'Reading page dimensions...');
  const { scrollW, scrollH, viewW, viewH, devicePR } = await getPageInfo(tabId);

  push(35, 'Attaching capture engine...');

  const dataURL = await withDebugger(tabId, async (target) => {
    // Override device metrics so the browser lays out the full page width
    await chrome.debugger.sendCommand(target, 'Emulation.setDeviceMetricsOverride', {
      width:             scrollW,
      height:            scrollH,
      deviceScaleFactor: devicePR,
      mobile:            false
    });

    await sleep(300); // let layout settle

    push(55, 'Capturing full page...');

    const result = await chrome.debugger.sendCommand(target, 'Page.captureScreenshot', {
      format:               'png',
      captureBeyondViewport: true,
      clip: {
        x:      0,
        y:      0,
        width:  scrollW,
        height: scrollH,
        scale:  1
      }
    });

    // Restore original viewport
    await chrome.debugger.sendCommand(target, 'Emulation.clearDeviceMetricsOverride');

    return 'data:image/png;base64,' + result.data;
  });

  push(95, 'Processing...');
  return dataURL;
}

// ── Visible-area capture (single captureVisibleTab call) ──────────────────
async function captureVisibleArea(tabId) {
  const tab = await chrome.tabs.get(tabId);
  return chrome.tabs.captureVisibleTab(tab.windowId, { format: 'png' });
}

// ── Main capture orchestrator ──────────────────────────────────────────────
async function runCapture(tabId, captureType) {
  try {
    push(10, 'Starting capture...');

    let dataURL;
    if (captureType === 'captureVisible') {
      push(40, 'Capturing visible area...');
      dataURL = await captureVisibleArea(tabId);
    } else {
      dataURL = await captureFullPageDebugger(tabId);
    }

    push(100, 'Done!');
    chrome.runtime.sendMessage({ action: 'captureResult', dataURL }).catch(() => {});

  } catch (err) {
    // Detach debugger if still attached
    chrome.debugger.detach({ tabId }).catch(() => {});
    throw err;
  }
}
