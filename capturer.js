// ===== capturer.js =====
// This file is NOT injected as a script file.
// Its functions are serialised and sent via chrome.scripting.executeScript({ func })
// so they run directly in the MAIN world and return values back to popup.js.
// Nothing in this file is executed on load — it is only read by popup.js.

async function wcpCaptureFullPage(scale) {
  const dpr    = scale || 2;
  const origX  = window.scrollX;
  const origY  = window.scrollY;
  const totalW = Math.max(document.body.scrollWidth,  document.documentElement.scrollWidth);
  const totalH = Math.max(document.body.scrollHeight, document.documentElement.scrollHeight);
  const viewW  = window.innerWidth;
  const viewH  = window.innerHeight;

  const out  = document.createElement('canvas');
  out.width  = totalW * dpr;
  out.height = totalH * dpr;
  const ctx  = out.getContext('2d');

  // Hide fixed/sticky so they don't repeat on every tile
  const hidden = [];
  document.querySelectorAll('*').forEach(el => {
    const pos = getComputedStyle(el).position;
    if (pos === 'fixed' || pos === 'sticky') {
      hidden.push({ el, vis: el.style.visibility });
      el.style.visibility = 'hidden';
    }
  });

  let tileY = 0;
  while (tileY < totalH) {
    let tileX = 0;
    while (tileX < totalW) {
      const tileW = Math.min(viewW, totalW - tileX);
      const tileH = Math.min(viewH, totalH - tileY);

      window.scrollTo(tileX, tileY);
      await new Promise(r => setTimeout(r, 150));

      const tile = await window.html2canvas(document.body, {
        scale,
        useCORS: true,
        allowTaint: true,
        logging: false,
        x: tileX,
        y: tileY,
        width:  tileW,
        height: tileH,
        windowWidth:  totalW,
        windowHeight: totalH,
        scrollX: 0,
        scrollY: 0
      });

      ctx.drawImage(tile, tileX * dpr, tileY * dpr);
      tileX += viewW;
    }
    tileY += viewH;
  }

  hidden.forEach(({ el, vis }) => { el.style.visibility = vis; });
  window.scrollTo(origX, origY);
  return out.toDataURL('image/png');
}

async function wcpCaptureVisible(scale) {
  return (await window.html2canvas(document.body, {
    scale,
    useCORS: true,
    allowTaint: true,
    logging: false,
    x: window.scrollX,
    y: window.scrollY,
    width:  window.innerWidth,
    height: window.innerHeight,
    windowWidth:  document.documentElement.scrollWidth,
    windowHeight: document.documentElement.scrollHeight,
    scrollX: 0,
    scrollY: 0
  })).toDataURL('image/png');
}
