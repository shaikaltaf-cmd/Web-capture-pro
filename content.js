// ===== content.js =====
// Minimal ISOLATED-world listener.
// Actual capture is done by popup.js via executeScript({ func }) in MAIN world.
// This file only needs to exist so chrome.tabs.sendMessage has a receiver
// for the ping check — capture no longer goes through here.
// (kept for future extensibility / ping health-check)
