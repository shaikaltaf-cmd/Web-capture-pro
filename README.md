# 📷 Web Capture Pro

A production-ready Chrome Extension (Manifest V3) that captures entire webpages — including all scrollable content — and exports them as high-quality **PNG**, **JPEG**, or **PDF**.

---

## ✨ Features

| Feature | Details |
|---|---|
| Full Page Capture | Scrolls and stitches the entire page |
| Visible Area Capture | Captures only the current viewport |
| Export Formats | PNG, JPEG, PDF |
| Quality Levels | High (2×), Very High (2.5×), Ultra (3×) |
| Progress Indicator | Live progress bar with cancel option |
| Preview | Inline image preview before download |
| Smart Filename | `WebsiteName_YYYY-MM-DD_HH-MM-SS` |
| Light / Dark Mode | Persisted via chrome.storage |
| Long Page Support | Tile-based scroll-and-stitch algorithm |

---

## 📁 Folder Structure

```
web-capture-pro/
├── manifest.json          # Manifest V3 config
├── popup.html             # Extension popup UI
├── popup.css              # Popup styles (light + dark)
├── popup.js               # Popup controller logic
├── background.js          # Service worker
├── content.js             # Page-level capture logic
├── utils.js               # Shared utilities
├── icons/
│   ├── icon16.png
│   ├── icon32.png
│   ├── icon48.png
│   ├── icon128.png
│   └── generate_icons.ps1 # Icon generator script
├── lib/
│   ├── html2canvas.min.js # v1.4.1
│   └── jspdf.min.js       # v2.5.1
└── README.md
```

---

## 🚀 Installation

### Load Unpacked (Development)

1. Open Chrome and navigate to `chrome://extensions/`
2. Enable **Developer mode** (toggle in the top-right corner)
3. Click **Load unpacked**
4. Select the `web-capture-pro/` folder
5. The 📷 icon will appear in your Chrome toolbar

### Pin the Extension

- Click the puzzle piece icon in the toolbar
- Find **Web Capture Pro** and click the pin icon

---

## 🎯 Usage Guide

### Capture Full Page
1. Navigate to any webpage
2. Click the 📷 Web Capture Pro icon
3. Select your **Export Format** (PNG / JPEG / PDF)
4. Select **Quality** (High / Very High / Ultra)
5. Click **Capture Full Page**
6. Wait for the progress bar to complete
7. Preview the result in the popup
8. Click **Download** to save

### Capture Visible Area
- Same steps as above but click **Capture Visible Area** instead
- Only the currently visible portion of the page is captured

### Cancel a Capture
- Click the **✕ Cancel** button during capture

### Toggle Dark Mode
- Click the 🌙 / ☀️ button in the top-right of the popup

---

## ⚙️ Technical Details

### Architecture

```
popup.js
  └── chrome.scripting.executeScript → injects html2canvas + content.js
  └── chrome.tabs.sendMessage → triggers captureFullPage / captureVisible
        └── content.js
              └── html2canvas (tile-based scroll & stitch)
              └── returns base64 PNG dataURL
  └── popup.js processes dataURL → PNG / JPEG / PDF download
```

### Capture Algorithm (Full Page)

1. Measure total page dimensions (`scrollWidth` × `scrollHeight`)
2. Hide all `position: fixed` and `position: sticky` elements
3. Scroll in viewport-sized tiles (X and Y)
4. Capture each tile with html2canvas at the selected DPR scale
5. Stitch tiles onto a single output canvas
6. Restore fixed/sticky elements and original scroll position
7. Return the final canvas as a base64 PNG

### Quality Levels

| Label | Scale | Effective DPR |
|---|---|---|
| High | 2× | 2× device pixels |
| Very High | 2.5× | 2.5× device pixels |
| Ultra | 3× | 3× device pixels |

---

## 🔒 Permissions

| Permission | Reason |
|---|---|
| `activeTab` | Access the current tab |
| `tabs` | Query active tab info |
| `scripting` | Inject html2canvas into the page |
| `downloads` | Trigger file downloads |
| `storage` | Persist theme preference |

---

## ⚠️ Known Limitations

- **Chrome internal pages** (`chrome://`, `chrome-extension://`) cannot be captured
- Pages with strict **CSP** may block html2canvas from loading cross-origin images
- Very large pages (>20,000px tall) may be slow on Ultra quality
- Some CSS animations or WebGL content may not render correctly

---

## 🛠️ Regenerating Icons

If you need to regenerate the icons:

```powershell
cd icons
powershell -ExecutionPolicy Bypass -File generate_icons.ps1
```

---

## 📦 Dependencies

| Library | Version | CDN |
|---|---|---|
| html2canvas | 1.4.1 | cdnjs.cloudflare.com |
| jsPDF | 2.5.1 | cdnjs.cloudflare.com |

---

## 🚢 Deployment Guide

### Chrome Web Store

1. Zip the `web-capture-pro/` folder (exclude `icons/generate_icons.*`)
2. Go to [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole)
3. Click **New Item** → Upload the ZIP
4. Fill in store listing details, screenshots, and description
5. Submit for review

### Enterprise Distribution

Use Chrome's [ExtensionInstallForcelist](https://chromeenterprise.google/policies/#ExtensionInstallForcelist) policy for managed deployments.

---

## 📄 License

MIT License — free to use, modify, and distribute.
