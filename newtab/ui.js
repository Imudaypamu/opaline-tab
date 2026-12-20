/* Opaline - tiny UI toolkit: element builder, icons, modal, menu, toast, favicons. */
(function () {
  'use strict';

  function h(tag, props, ...kids) {
    const el = document.createElement(tag);
    if (props) for (const [k, v] of Object.entries(props)) {
      if (v === null || v === undefined || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'style' && typeof v === 'object') Object.entries(v).forEach(([p, x]) => { if (x !== null && x !== undefined) { if (p.startsWith('--')) el.style.setProperty(p, x); else el.style[p] = x; } });
      else if (k === 'dataset') Object.assign(el.dataset, v);
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (k === 'html') el.innerHTML = v; // only used with trusted, static SVG markup
      else if (v === true) el.setAttribute(k, '');
      else if (k in el && k !== 'list' && k !== 'form') { try { el[k] = v; } catch (e) { el.setAttribute(k, v); } }
      else el.setAttribute(k, v);
    }
    add(el, kids);
    return el;
  }
  function add(el, kids) { kids.flat(Infinity).forEach((c) => { if (c === null || c === undefined || c === false) return; el.appendChild(c instanceof Node ? c : document.createTextNode(String(c))); }); }
  function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); return el; }

  // Feather-style line icons (MIT-like simple paths drawn for Opaline)
  const PATHS = {
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    palette: '<path d="M12 22a10 10 0 1 1 10-10c0 2.8-2.2 4-4 4h-1.6a1.6 1.6 0 0 0-1.2 2.7A1.6 1.6 0 0 1 14 21.6 10 10 0 0 1 12 22z"/><circle cx="7.5" cy="10.5" r="1.2"/><circle cx="12" cy="7" r="1.2"/><circle cx="16.5" cy="10.5" r="1.2"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
    command: '<path d="M9 6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3z"/>',
    folderPlus: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/><path d="M12 11v6M9 14h6"/>',
    more: '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
    chevron: '<path d="m6 9 6 6 6-6"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    focus: '<path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2"/><circle cx="12" cy="12" r="3"/>',
    external: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3"/>',
    window: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18"/>',
    layers: '<path d="m12 2 10 5-10 5L2 7z"/><path d="m2 17 10 5 10-5M2 12l10 5 10-5"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    trash: '<path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    pin: '<path d="M12 17v5M9 10.76V6h6v4.76a2 2 0 0 0 1.11 1.79l1.78.9A2 2 0 0 1 19 15.24V17H5v-1.76a2 2 0 0 1 1.11-1.79l1.78-.9A2 2 0 0 0 9 10.76z"/>',
    eyeOff: '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19M1 1l22 22"/>',
    sort: '<path d="M3 6h18M6 12h12M10 18h4"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
    move: '<path d="M5 12h14M12 5l7 7-7 7"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
    play: '<path d="m6 4 14 8-14 8z"/>',
    pause: '<path d="M6 4h4v16H6zM14 4h4v16h-4z"/>',
    reset: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
    left: '<path d="m15 18-6-6 6-6"/>',
    right: '<path d="m9 18 6-6-6-6"/>',
    star: '<path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"/>',
    keyboard: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>',
    sparkle: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8"/>'
  };
  function icon(name, cls) {
    const span = document.createElement('span');
    span.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PATHS[name] || ''}</svg>`;
    const svg = span.firstChild; if (cls) svg.setAttribute('class', cls);
    return svg;
  }

  // ---------------------------------------------------------------- colour helpers
  function hexToRgb(hex) { const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return { r: 124, g: 108, b: 240 }; const n = parseInt(m[1], 16); return { r: n >> 16, g: (n >> 8) & 255, b: n & 255 }; }
  function rgba(hex, a) { const c = hexToRgb(hex); return `rgba(${c.r}, ${c.g}, ${c.b}, ${a})`; }
  /** Second gradient stop for a folder colour: rotate hue and lift lightness a little. */
  function companion(hex) {
    const { r, g, b } = hexToRgb(hex);
    const max = Math.max(r, g, b) / 255; const min = Math.min(r, g, b) / 255; const l = (max + min) / 2; const d = max - min;
    let hh = 0; let s = 0;
    if (d) { s = l > 0.5 ? d / (2 - max - min) : d / (max + min); const R = r / 255; const G = g / 255; const B = b / 255; hh = max === R ? (G - B) / d + (G < B ? 6 : 0) : max === G ? (B - R) / d + 2 : (R - G) / d + 4; hh *= 60; }
    return `hsl(${Math.round((hh + 32) % 360)} ${Math.round(Math.min(100, s * 100 + 6))}% ${Math.round(Math.min(78, l * 100 + 10))}%)`;
  }
  function luminance(hex) { const c = hexToRgb(hex); const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); }

  // ---------------------------------------------------------------- favicons
  const HAS_FAVICON_API = !!(window.chrome && chrome.runtime && chrome.runtime.id);
  function faviconUrl(url, size = 64) {
    if (!HAS_FAVICON_API) return null;
    return chrome.runtime.getURL(`/_favicon/?pageUrl=${encodeURIComponent(url)}&size=${size}`);
  }
  /** Pixel signature of an image, used to recognise the browser's default "no favicon" icon. */
  function signature(img) {
    try {
      const c = document.createElement('canvas'); c.width = c.height = 16; const x = c.getContext('2d'); x.drawImage(img, 0, 0, 16, 16);
      const d = x.getImageData(0, 0, 16, 16).data; let hsh = 0;
      for (let i = 0; i < d.length; i += 4) hsh = (hsh * 31 + (d[i] >> 4) * 7 + (d[i + 1] >> 4) * 3 + (d[i + 2] >> 4) + (d[i + 3] >> 4) * 11) >>> 0;
      return hsh + ':' + img.naturalWidth;
    } catch (e) { return null; }
  }
  let defaultSig = null;
  function defaultSignature() {
    if (!defaultSig) defaultSig = new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(signature(img)); img.onerror = () => resolve(null);
      img.src = faviconUrl('https://opaline-no-favicon.invalid/', 64);
    });
    return defaultSig;
  }
  /** Website icon, or a coloured monogram when the site has no icon yet (or the user picked a colour). */
  function siteIcon(site, mode) {
    const Fo = window.OpalFolders;
    const color = site.color || Fo.colorFor(Fo.hostOf(site.url) || site.title);
    const monoEl = () => h('div', { class: 'ico mono', style: { '--mc': color } }, Fo.initials(site.title));
    if (mode === 'letter' || site.color || !HAS_FAVICON_API) return monoEl();
    const box = h('div', { class: 'ico' });
    const img = h('img', { alt: '', decoding: 'async', src: faviconUrl(site.url, 64) });
    box.style.visibility = 'hidden';
    img.addEventListener('load', async () => {
      const def = await defaultSignature();
      if (def && signature(img) === def) box.replaceWith(monoEl()); else box.style.visibility = '';
    });
    img.addEventListener('error', () => box.replaceWith(monoEl()));
    box.appendChild(img);
    return box;
  }

  // ---------------------------------------------------------------- overlays
  let openMenu = null;
  function closeMenu() { if (openMenu) { openMenu.remove(); openMenu = null; } }
  /** items: [{ label, icon, onClick, danger, right, sub: [items], header, sep }] */
  function menu(x, y, items) {
    closeMenu();
    const el = h('div', { class: 'menu glass', role: 'menu' });
    const build = (list) => list.forEach((it) => {
      if (it.sep) { el.appendChild(h('hr')); return; }
      if (it.header) { el.appendChild(h('div', { class: 'mh' }, it.header)); return; }
      el.appendChild(h('button', { role: 'menuitem', class: (it.danger ? 'danger ' : '') + (it.on ? 'on' : ''), onclick: (e) => { e.stopPropagation(); closeMenu(); it.onClick && it.onClick(); } },
        it.icon ? icon(it.icon) : null, it.label, it.right ? h('span', { class: 'r' }, it.right) : null));
    });
    build(items);
    document.body.appendChild(el);
    const r = el.getBoundingClientRect();
    el.style.left = Math.max(8, Math.min(x, innerWidth - r.width - 8)) + 'px';
    el.style.top = Math.max(8, Math.min(y, innerHeight - r.height - 8)) + 'px';
    openMenu = el;
    const first = el.querySelector('button'); if (first) first.focus({ preventScroll: true });
    el.addEventListener('keydown', (e) => {
      const btns = [...el.querySelectorAll('button')]; const i = btns.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); btns[(i + 1) % btns.length].focus(); }
      if (e.key === 'ArrowUp') { e.preventDefault(); btns[(i - 1 + btns.length) % btns.length].focus(); }
      if (e.key === 'Escape') closeMenu();
    });
    return el;
  }
  document.addEventListener('mousedown', (e) => { if (openMenu && !openMenu.contains(e.target)) closeMenu(); }, true);
  window.addEventListener('blur', closeMenu);
  window.addEventListener('resize', closeMenu);

  function modal(title, body, opts = {}) {
    const wrap = h('div', { class: 'modal-wrap' });
    const box = h('div', { class: 'modal glass ' + (opts.class || ''), role: 'dialog', 'aria-modal': 'true', 'aria-label': title });
    const close = () => { wrap.remove(); document.removeEventListener('keydown', onKey, true); if (opts.onClose) opts.onClose(); };
    const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } if (e.key === 'Enter' && opts.onEnter && !(e.target.tagName === 'TEXTAREA')) { e.preventDefault(); opts.onEnter(); } };
    box.append(h('h2', null, title), opts.sub ? h('div', { class: 'sub' }, opts.sub) : null, body);
    if (opts.buttons) box.appendChild(h('div', { class: 'foot' }, opts.buttons.map((b) => h('button', { class: 'pillbtn' + (b.primary ? ' primary' : ''), onclick: () => b.onClick(close) }, b.label))));
    wrap.appendChild(box);
    wrap.addEventListener('mousedown', (e) => { if (e.target === wrap) close(); });
    document.addEventListener('keydown', onKey, true);
    document.body.appendChild(wrap);
    const f = box.querySelector('input, textarea, select'); if (f) setTimeout(() => f.focus(), 30);
    return { close, box };
  }
  function confirmBox(title, text, okLabel = 'Delete') {
    return new Promise((resolve) => {
      let done = false;
      modal(title, h('div', { class: 'sub' }, text), { onClose: () => { if (!done) resolve(false); }, buttons: [{ label: 'Cancel', onClick: (c) => c() }, { label: okLabel, primary: true, onClick: (c) => { done = true; resolve(true); c(); } }] });
    });
  }

  let toastEl = null; let toastTimer = null;
  function toast(text, action) {
    if (toastEl) toastEl.remove();
    clearTimeout(toastTimer);
    toastEl = h('div', { class: 'toast', role: 'status' }, text, action ? h('button', { onclick: () => { action.onClick(); toastEl.remove(); toastEl = null; } }, action.label) : null);
    document.body.appendChild(toastEl);
    toastTimer = setTimeout(() => { if (toastEl) { toastEl.remove(); toastEl = null; } }, action ? 6000 : 2400);
  }
  function download(name, text, type = 'application/json') {
    const a = h('a', { href: URL.createObjectURL(new Blob([text], { type })), download: name });
    document.body.appendChild(a); a.click(); a.remove();
  }
  function pickFile(accept) {
    return new Promise((resolve) => {
      const inp = h('input', { type: 'file', accept, style: { display: 'none' } });
      inp.addEventListener('change', () => { resolve(inp.files[0] || null); inp.remove(); });
      document.body.appendChild(inp); inp.click();
    });
  }

  window.OUI = { h, add, clear, icon, rgba, hexToRgb, companion, luminance, faviconUrl, siteIcon, menu, closeMenu, modal, confirmBox, toast, download, pickFile };
})();
