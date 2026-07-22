// ===== utils.js — Shared Utilities =====

/**
 * Generate a filename based on page title and current timestamp.
 * Format: WebsiteName_YYYY-MM-DD_HH-MM-SS
 */
function generateFilename(title, ext) {
  const name = (title || 'capture')
    .replace(/[^a-zA-Z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '_')
    .substring(0, 40) || 'WebCapture';

  const now = new Date();
  const date = now.toISOString().slice(0, 10);
  const time = now.toTimeString().slice(0, 8).replace(/:/g, '-');
  return `${name}_${date}_${time}.${ext}`;
}

/**
 * Convert a dataURL to a Blob object.
 */
function dataURLtoBlob(dataURL) {
  const [header, data] = dataURL.split(',');
  const mime = header.match(/:(.*?);/)[1];
  const binary = atob(data);
  const arr = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) arr[i] = binary.charCodeAt(i);
  return new Blob([arr], { type: mime });
}

/**
 * Create an object URL from a dataURL and trigger download.
 */
function downloadDataURL(dataURL, filename) {
  const blob = dataURLtoBlob(dataURL);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/**
 * Clamp a number between min and max.
 */
function clamp(val, min, max) {
  return Math.min(Math.max(val, min), max);
}
