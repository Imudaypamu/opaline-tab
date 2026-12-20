/* Opaline - new tab controller: state, theme, background, hero (clock / greeting / date / quote), shortcuts.
 * © 2026 Imudaypamu · https://github.com/Imudaypamu/opaline-tab · MIT licence */
(function () {
  'use strict';
  const { h, clear, icon, rgba, modal, toast } = window.OUI;
  const Sc = window.OpalSchema; const Fo = window.OpalFolders; const Tm = window.OpalTime; const Store = window.OpalStore;
  const EXT = !!(window.chrome && chrome.storage && chrome.storage.local);
  const store = Store.createStore(EXT ? chrome : null);
  const root = document.documentElement;
  const app = document.getElementById('app');
  const darkMq = matchMedia('(prefers-color-scheme: dark)');
  const Tiers = window.OpalTiers;
  const premium = window.Premium.create(Tiers.TIERS);

  const Opal = window.Opal = {
    S: Sc.validate({}), FS: Fo.empty(), W: { todos: [], notes: '', countdowns: [], zones: [], weather: null, recent: [], updatedAt: 0 },
    store, EXT, premium,
    setSetting, setSettings, setFolders, setWidgets, render, applyTheme, openSettings: (key) => window.OpalSettings && window.OpalSettings.open(key), ensurePermission, openUrl
  };

  // ---------------------------------------------------------------- state changes
  let lastSavedFolders = '';
  function setSetting(key, value) { setSettings({ [key]: value }); }
  /** Returns false (and shows the plans) when the change needs Premium. */
  function setSettings(patch, opts = {}) {
    if (!opts.force && !premium.isPro()) {
      const need = Tiers.proFeatureFor(patch, Sc.PRESETS);
      if (need) { premium.open(need); return false; }
    }
    const prevSync = Opal.S.syncEnabled;
    Opal.S = Sc.validate(Object.assign({}, Opal.S, patch, opts.keepPreset ? {} : ('preset' in patch ? {} : presetBreaks(patch) ? { preset: 'custom' } : {})));
    Opal.S.updatedAt = Date.now();
    store.save('settings', Opal.S, Opal.S.syncEnabled).then((r) => { if (r && !r.ok) toast('Sync: ' + r.error); });
    if (!prevSync && Opal.S.syncEnabled) store.pushAll({ settings: Opal.S, folders: Opal.FS, widgets: Opal.W }).then((r) => toast(r.ok ? 'Sync is on: this device is now the source.' : 'Sync failed: ' + r.error));
    applyTheme(); renderBackground();
    if (!opts.noRender) render();
    return true;
  }
  /** Premium off: keep the Premium-only values aside (restored on reactivation) and fall back to Basic. */
  function enforcePlan() {
    if (premium.isPro()) {
      if (Opal.W.proBackup) { const b = Opal.W.proBackup; setWidgets({ proBackup: null }, false); setSettings(b, { force: true, keepPreset: true }); }
      return;
    }
    const basic = Tiers.basicOnly(Opal.S, Sc.DEFAULTS, Sc.PRESETS);
    const changed = Object.keys(basic).filter((k) => JSON.stringify(basic[k]) !== JSON.stringify(Opal.S[k]));
    if (!changed.length) return;
    const backup = {}; changed.forEach((k) => { backup[k] = Opal.S[k]; });
    setWidgets({ proBackup: Object.assign({}, Opal.W.proBackup || {}, backup) }, false);
    setSettings(basic, { force: true, keepPreset: true, noRender: true });
  }
  /** Changing a look-related setting by hand turns the preset into "custom". */
  function presetBreaks(patch) { return Object.keys(patch).some((k) => ['bgType', 'gradient', 'accent', 'glassTint', 'glassOpacity', 'mode', 'font'].includes(k)) && !Object.keys(patch).includes('preset'); }
  function setFolders(state, undo) {
    const prev = Opal.FS;
    Opal.FS = state;
    lastSavedFolders = JSON.stringify(state);
    store.save('folders', state, Opal.S.syncEnabled, 150);
    window.OpalFoldersUI.render();
    if (undo) toast(undo, { label: 'Undo', onClick: () => setFolders(prev) });
  }
  function setWidgets(patch, rerender = true) {
    Opal.W = Object.assign({}, Opal.W, patch, { updatedAt: Date.now() });
    store.save('widgets', Opal.W, Opal.S.syncEnabled, 400);
    if (rerender) window.OpalWidgets.render();
  }

  async function ensurePermission(perm, why) {
    if (!EXT || !chrome.permissions) return false;
    const p = { permissions: [].concat(perm) };
    if (await chrome.permissions.contains(p)) return true;
    try { const ok = await chrome.permissions.request(p); if (!ok && why) toast(why); return ok; } catch (e) { return false; }
  }

  function openUrl(url, how) {
    const mode = how || Opal.S.openIn;
    if (!EXT || mode === 'same') { location.href = url; return; }
    chrome.tabs.create({ url, active: mode !== 'background' });
    if (mode === 'background') toast('Opened in a background tab');
  }

  // ---------------------------------------------------------------- theme
  function isDark() { return Opal.S.mode === 'dark' || (Opal.S.mode === 'auto' && darkMq.matches); }
  function applyTheme() {
    const s = Opal.S; const dark = isDark();
    root.classList.toggle('dark', dark);
    root.classList.toggle('no-anim', !s.animations);
    const tint = s.glassTint;
    const op = s.glassOpacity / 100;
    const vars = {
      '--accent': s.accent,
      '--glass': rgba(tint, op),
      '--glass-strong': rgba(tint, Math.min(0.94, op + (dark ? 0.5 : 0.45))),
      '--blur': s.glassBlur + 'px',
      '--sat': s.glassSaturation + '%',
      '--edge': s.borderGlow ? `rgba(255, 255, 255, ${(s.borderOpacity / 100) * (dark ? 0.45 : 0.9)})` : 'transparent',
      '--radius': s.radius + 'px',
      '--font': Sc.FONTS[s.font].stack,
      '--display-font': (Sc.DISPLAY_FONTS[s.displayFont] || Sc.DISPLAY_FONTS.editorial).stack,
      '--scale': s.fontScale / 100,
      '--shadow': ['none', '0 4px 18px -8px rgba(10,12,30,.25)', '0 10px 40px -12px rgba(10,12,30,.32), 0 2px 8px -2px rgba(10,12,30,.1)', '0 24px 70px -18px rgba(10,12,30,.45), 0 4px 14px -4px rgba(10,12,30,.15)'][+s.shadow],
      '--gap': { compact: '12px', comfortable: '18px', spacious: '26px' }[s.density],
      '--tile': s.tileSize / 100,
      '--clock-size': s.clockSize / 100,
      '--clock-weight': s.clockWeight,
      '--content-w': s.contentWidth + 'px',
      '--search-w': s.searchWidth + 'px'
    };
    if (!s.textShadow) vars['--text-shadow'] = 'none';
    else root.style.removeProperty('--text-shadow');
    Object.entries(vars).forEach(([k, v]) => root.style.setProperty(k, v));
    const b = document.body;
    b.className = '';
    b.classList.add('layout-' + s.layout, 'dock-' + s.widgetDock, 'style-' + s.folderHeader);
    if (s.verticalAlign === 'center') b.classList.add('v-center');
    if (s.focusMode) b.classList.add('focus');
    if (!s.borderGlow) b.classList.add('no-edge');
    if (s.settingsButton === 'hover') b.classList.add('settings-hover');
    if (!s.showLabels) b.classList.add('nolabels');
    if (s.sheen) b.classList.add('sheen');
    if (s.hoverGlow) b.classList.add('glow');
    if (s.grain) b.classList.add('grainy');
    b.classList.add('clock-' + s.clockFont);
    if (s.clockGradient && premium.isPro()) b.classList.add('gilded');
    if (s.showDock) b.classList.add('has-dock');
    if (s.dockHide) b.classList.add('dock-hover');
    document.title = s.tabTitle || 'New Tab';
    setTabIcon(s.tabEmoji);
    let css = document.getElementById('custom-css');
    if (!css) { css = h('style', { id: 'custom-css' }); document.head.appendChild(css); }
    css.textContent = s.customCss || '';
  }
  function setTabIcon(emoji) {
    let link = document.querySelector('link[rel="icon"]');
    if (!emoji) { if (link) link.href = '../icons/icon32.png'; return; }
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    x.font = '52px "Segoe UI Emoji", "Apple Color Emoji", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(emoji, 32, 36);
    if (!link) { link = h('link', { rel: 'icon' }); document.head.appendChild(link); }
    link.href = c.toDataURL();
  }

  // ---------------------------------------------------------------- background
  let wallpaperUrl = null;
  function meshCss(g) {
    return g.blobs.map(([x, y, c]) => `radial-gradient(at ${x}% ${y}%, ${c} 0px, transparent 55%)`).join(', ') + `, ${g.base}`;
  }
  function currentGradient() {
    const s = Opal.S; const keys = Object.keys(Sc.GRADIENTS);
    return Sc.GRADIENTS[s.dailyRotate ? keys[Tm.dayIndex(new Date(), keys.length)] : s.gradient];
  }
  const PATTERN_SVG = {
    dots: '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22"><circle cx="2" cy="2" r="1.2" fill="C"/></svg>',
    grid: '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><path d="M32 0H0v32" fill="none" stroke="C" stroke-width=".7"/></svg>',
    lines: '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14"><path d="M0 14 14 0" stroke="C" stroke-width=".7"/></svg>',
    waves: '<svg xmlns="http://www.w3.org/2000/svg" width="60" height="16"><path d="M0 8q15-8 30 0t30 0" fill="none" stroke="C" stroke-width=".8"/></svg>',
    topo: '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><g fill="none" stroke="C" stroke-width=".7"><ellipse cx="60" cy="60" rx="50" ry="36"/><ellipse cx="60" cy="60" rx="36" ry="24"/><ellipse cx="60" cy="60" rx="20" ry="12"/></g></svg>'
  };
  const GRAIN = 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="3" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 0 0 0 .5 0"/></filter><rect width="100%" height="100%" filter="url(#n)"/></svg>') + '")';

  async function renderBackground() {
    const s = Opal.S;
    let bg = document.getElementById('bg');
    if (!bg) { bg = h('div', { id: 'bg' }); document.body.prepend(h('div', { id: 'overlay' }), h('div', { id: 'dim' }), bg); }
    clear(bg); bg.style.background = '';
    const g = currentGradient();
    if (s.bgType === 'gradient') bg.style.background = s.customGradient ? `linear-gradient(${s.gradAngle}deg, ${s.gradA}, ${s.gradB})` : meshCss(g);
    else if (s.bgType === 'solid') bg.style.background = s.solidColor;
    else if (s.bgType === 'aurora') {
      bg.style.background = g.base;
      root.style.setProperty('--aurora-dur', Math.round(130 - s.auroraSpeed * 1.15) + 's');
      g.blobs.forEach(([x, y, c]) => bg.appendChild(h('div', { class: 'blob', style: { left: `calc(${x}% - 27vmax)`, top: `calc(${y}% - 27vmax)`, background: c } })));
    } else if (s.bgType === 'image') {
      bg.style.background = '#222';
      let src = null;
      if (s.imageSource === 'url' && s.imageUrl) src = s.imageUrl;
      else if (s.imageSource === 'upload' && s.imageUpload) {
        try { const blob = await Store.getImage(s.imageUpload); if (blob) { if (wallpaperUrl) URL.revokeObjectURL(wallpaperUrl); wallpaperUrl = URL.createObjectURL(blob); src = wallpaperUrl; } } catch (e) { src = null; }
      }
      if (src) bg.appendChild(h('div', { class: 'img', style: { backgroundImage: `url("${src.replace(/"/g, '%22')}")`, backgroundSize: s.imageFit === 'center' ? 'auto' : s.imageFit } }));
      else bg.style.background = meshCss(g);
    }
    bg.style.filter = `blur(${s.bgBlur}px) saturate(${s.bgSaturation}%)`;
    document.getElementById('dim').style.background = s.bgDim ? `rgba(0, 0, 0, ${s.bgDim / 100})` : 'none';
    const layers = [];
    if (s.vignette) layers.push('radial-gradient(ellipse at center, transparent 50%, rgba(0, 0, 0, .45) 100%)');
    if (s.pattern !== 'none') layers.push('url("data:image/svg+xml,' + encodeURIComponent(PATTERN_SVG[s.pattern].replace(/C/g, isDark() ? 'rgba(255,255,255,.09)' : 'rgba(0,0,0,.07)')) + '")');
    if (s.grain) layers.push(GRAIN);
    document.getElementById('overlay').style.background = layers.join(', ') || 'none';
    document.getElementById('overlay').style.opacity = s.grain && layers.length === 1 ? '.5' : '1';
  }
  let parX = 0; let parY = 0; let parRaf = 0;
  document.addEventListener('mousemove', (e) => {
    if (!Opal.S.parallax) return;
    parX = (e.clientX / innerWidth - 0.5) * -24; parY = (e.clientY / innerHeight - 0.5) * -24;
    if (!parRaf) parRaf = requestAnimationFrame(() => { parRaf = 0; const bg = document.getElementById('bg'); if (bg) bg.style.transform = `translate(${parX}px, ${parY}px)`; });
  });

  // ---------------------------------------------------------------- hero
  let heroEls = null;
  function renderHero(container) {
    const s = Opal.S; const now = new Date();
    const hero = h('section', { class: 'hero' });
    heroEls = {};
    const left = h('div'); const right = h('div');
    if (s.showGreeting) left.appendChild(heroEls.greeting = h('div', { class: 'greeting' }));
    if (s.showClock) {
      if (s.clockStyle === 'analog') left.appendChild(heroEls.analog = analogClock());
      else left.appendChild(heroEls.clock = h('div', { class: 'clock' + (s.clockStyle === 'words' ? ' words' : ''), title: now.toString() }));
    }
    if (s.showDate) left.appendChild(heroEls.date = h('div', { class: 'date' }));
    if (s.wQuote && s.layout !== 'dashboard') { const q = Tm.quoteOfDay(now); left.appendChild(h('div', { class: 'quote' }, '“' + q.text + '”', h('b', null, '— ' + q.author))); }
    hero.appendChild(left);
    if (s.layout === 'dashboard') { hero.appendChild(right); heroEls.searchSlot = right; }
    container.appendChild(hero);
    tick();
  }
  function analogClock() {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg'); svg.setAttribute('viewBox', '0 0 200 200'); svg.setAttribute('class', 'analog');
    const el = (tag, attrs) => { const e = document.createElementNS(ns, tag); Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v)); svg.appendChild(e); return e; };
    el('circle', { cx: 100, cy: 100, r: 94, class: 'face', 'stroke-width': 1.5 });
    for (let i = 0; i < 60; i++) { const a = (i / 60) * Math.PI * 2; const major = i % 5 === 0; const r1 = major ? 78 : 84; el('line', { x1: 100 + Math.sin(a) * r1, y1: 100 - Math.cos(a) * r1, x2: 100 + Math.sin(a) * 88, y2: 100 - Math.cos(a) * 88, class: 'tick' + (major ? ' major' : ''), 'stroke-width': major ? 2.5 : 1 }); }
    const hh = el('line', { x1: 100, y1: 108, x2: 100, y2: 52, class: 'hand', 'stroke-width': 5 });
    const mm = el('line', { x1: 100, y1: 112, x2: 100, y2: 30, class: 'hand', 'stroke-width': 3 });
    const ss = el('line', { x1: 100, y1: 118, x2: 100, y2: 24, class: 'hand s', 'stroke-width': 1.5 });
    el('circle', { cx: 100, cy: 100, r: 4, fill: 'currentColor' });
    svg._hands = { hh, mm, ss };
    return svg;
  }
  function tick() {
    if (!heroEls) return;
    const s = Opal.S; const d = new Date();
    if (heroEls.greeting) heroEls.greeting.textContent = s.greetingStyle === 'custom' ? s.greetingText : Tm.greeting(d, s.userName.trim());
    if (heroEls.clock) {
      if (s.clockStyle === 'words') heroEls.clock.textContent = Tm.wordsClock(d);
      else {
        const p = Tm.clockParts(d, { hour24: s.hour24 });
        clear(heroEls.clock).append(`${p.h}:${p.m}`);
        if (s.showSeconds) heroEls.clock.appendChild(h('span', { class: 'sec' }, p.s));
        if (p.ampm && s.showAmPm) heroEls.clock.appendChild(h('span', { class: 'ampm' }, p.ampm));
      }
    }
    if (heroEls.analog) {
      const { hh, mm, ss } = heroEls.analog._hands; const sec = d.getSeconds(); const min = d.getMinutes() + sec / 60; const hr = (d.getHours() % 12) + min / 60;
      hh.setAttribute('transform', `rotate(${hr * 30} 100 100)`); mm.setAttribute('transform', `rotate(${min * 6} 100 100)`); ss.setAttribute('transform', `rotate(${sec * 6} 100 100)`);
      ss.style.display = s.showSeconds ? '' : 'none';
    }
    if (heroEls.date) heroEls.date.textContent = Tm.dateText(d, s.dateFormat);
  }
  setInterval(tick, 1000);

  // ---------------------------------------------------------------- layout
  function render() {
    const s = Opal.S;
    clear(app);
    const top = h('header', { class: 'topbar' });
    top.appendChild(h('div', { class: 'bookmarks', id: 'bookmarks' }));
    top.appendChild(h('span', { class: 'grow' }));
    if (!s.showDock) {
      top.appendChild(h('button', { class: 'iconbtn', title: s.focusMode ? 'Leave focus mode (F)' : 'Focus mode (F)', 'aria-label': 'Focus mode', onclick: () => setSetting('focusMode', !s.focusMode) }, icon('focus')));
      if (s.showFolders) top.appendChild(h('button', { class: 'iconbtn', title: 'Add a site (A)', 'aria-label': 'Add a site', onclick: () => window.OpalFoldersUI.addSiteDialog() }, icon('plus')));
      top.appendChild(h('button', { class: 'iconbtn', id: 'settings-btn', title: 'Customise Opaline (,)', 'aria-label': 'Settings', onclick: () => Opal.openSettings() }, icon('settings')));
    }
    app.appendChild(top);
    const main = h('main');
    renderHero(main);
    const searchSlot = heroEls.searchSlot || main;
    if (s.showSearch) window.OpalSearchUI.render(searchSlot);
    const content = h('div', { class: 'content' });
    const foldersEl = h('section', { class: 'folders-section', id: 'folders-section' });
    const widgetsEl = h('aside', { class: 'widgets', id: 'widgets' });
    content.append(foldersEl, widgetsEl);
    main.appendChild(content);
    app.appendChild(main);
    window.OpalFoldersUI.render();
    window.OpalWidgets.render();
    document.body.classList.toggle('no-widgets', !widgetsEl.children.length);
    if (s.bookmarkBar) window.OpalWidgets.bookmarkBar(document.getElementById('bookmarks'));
    window.OpalChrome.closePop();
    const d = window.OpalChrome.dock(); if (d) app.appendChild(d);
  }

  // ---------------------------------------------------------------- idle fade + shortcuts
  let idleTimer = 0;
  function wake() {
    app.classList.remove('idle'); clearTimeout(idleTimer);
    if (Opal.S.autoHide) idleTimer = setTimeout(() => { if (!document.querySelector('.drawer, .modal-wrap, .menu') && !app.contains(document.activeElement)) app.classList.add('idle'); }, Opal.S.autoHideDelay * 1000);
  }
  ['mousemove', 'keydown', 'wheel', 'touchstart'].forEach((ev) => document.addEventListener(ev, wake, { passive: true }));

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && (e.key === 'k' || e.key === 'K') && Opal.S.palette) { e.preventDefault(); window.OpalChrome.palette(); return; }
    if (!Opal.S.shortcuts || e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target; if (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
    if (document.querySelector('.modal-wrap')) return;
    const k = e.key;
    if (k === '/') { const i = document.querySelector('.search input'); if (i) { e.preventDefault(); i.focus(); } }
    else if (k === ',') { e.preventDefault(); Opal.openSettings(); }
    else if (k === 'f' || k === 'F') setSetting('focusMode', !Opal.S.focusMode);
    else if (k === 'a' || k === 'A') { e.preventDefault(); window.OpalFoldersUI.addSiteDialog(); }
    else if (k === 'n' || k === 'N') { const n = document.querySelector('.notes'); if (n) { e.preventDefault(); n.focus(); } }
    else if (k === 't' || k === 'T') { const n = document.querySelector('.todo-add'); if (n) { e.preventDefault(); n.focus(); } }
    else if (k === '?') showShortcuts();
  });
  function showShortcuts() {
    const rows = [[(navigator.platform || '').includes('Mac') ? '⌘ K' : 'Ctrl K', 'Command palette: every option and action'], ['/', 'Search'], [',', 'Open settings'], ['F', 'Focus mode on / off'], ['A', 'Add a site'], ['N', 'Write a note'], ['T', 'Add a to-do'], ['?', 'This help'], ['Esc', 'Close dialogs and menus'], ['!yt …', 'Search shortcuts in the search bar']];
    modal('Keyboard shortcuts', h('div', { class: 'shortcuts' }, rows.map(([k, v]) => [h('span', { class: 'kbd' }, k), h('span', null, v)])), { buttons: [{ label: 'Done', primary: true, onClick: (c) => c() }] });
  }
  Opal.showShortcuts = showShortcuts;

  // ---------------------------------------------------------------- first run
  function welcome() {
    const pick = ['obsidian', 'midnight', 'aurora', 'champagne'];
    let chosen = pick.includes(Opal.S.preset) ? Opal.S.preset : 'obsidian';
    const name = h('input', { class: 'field', placeholder: 'What should we call you?', value: Opal.S.userName, maxLength: 40 });
    const grid = h('div', { class: 'presets' });
    const draw = () => { clear(grid); pick.forEach((id) => { const c = window.OpalChrome.themeCard(id, () => { chosen = id; Opal.S = Sc.applyPreset(Opal.S, id); applyTheme(); renderBackground(); draw(); }); c.classList.toggle('on', chosen === id); grid.appendChild(c); }); };
    draw();
    const count = window.OpalSettings.featureCount(); const cmds = window.OpalChrome.commands().length;
    const tour = [['▣', 'Colourful folders', 'Your sites, beneath each folder'], ['⌘', 'Command palette', `${cmds} commands, Ctrl+K`], ['◐', `${count} options`, 'Glass, type, light and layout'], ['✦', 'Dock & widgets', 'Timer, to-do, calendar and more']];
    grid.classList.add('tgrid');
    modal('Welcome to Opaline', h('div', null,
      h('div', { class: 'tour' }, tour.map(([i, t, d]) => h('div', null, h('b', null, i), h('strong', null, t), h('span', null, d)))),
      h('label', null, 'Your name'), name, h('label', null, 'Choose your look'), grid,
      h('div', { class: 'credit' }, '© 2026 Imudaypamu · ', h('a', { href: Tiers.TIERS.source, target: '_blank', rel: 'noopener' }, 'Source on GitHub'))),
    { class: 'welcome', sub: 'A calm, glass home for every new tab.', onClose: () => { if (!Opal.S.firstRunDone) setSettings({ firstRunDone: true }, { keepPreset: true }); },
      buttons: [{ label: 'Start', primary: true, onClick: (c) => { setSettings(Object.assign(Sc.applyPreset(Opal.S, chosen), { userName: name.value.trim(), firstRunDone: true }), { keepPreset: true }); c(); } }] });
  }

  // ---------------------------------------------------------------- boot
  async function boot() {
    const data = await store.load();
    try { await premium.ready; } catch (e) { /* stays Basic */ }
    Opal.S = Sc.validate(data.settings || {});
    Opal.FS = data.folders && Array.isArray(data.folders.folders) ? data.folders : Fo.starter();
    if (!data.folders) store.save('folders', Opal.FS, false, 0);
    lastSavedFolders = JSON.stringify(Opal.FS);
    Opal.W = Object.assign(Opal.W, data.widgets || {});
    applyTheme();
    enforcePlan();
    await renderBackground();
    render();
    wake();
    premium.onChange(() => { if (window.OpalErasing) return; enforcePlan(); applyTheme(); renderBackground(); render(); if (window.OpalSettings.redraw) window.OpalSettings.redraw(); });
    if (Opal.S.searchAutofocus) { const i = document.querySelector('.search input'); if (i) i.focus(); }
    if (!Opal.S.firstRunDone && !new URLSearchParams(location.search).has('noWelcome')) welcome();
    document.body.classList.add('ready');
  }
  darkMq.addEventListener('change', () => { if (Opal.S.mode === 'auto') { applyTheme(); renderBackground(); } });
  if (EXT) chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    // Erased from another tab: drop this page's copy instead of writing it back.
    if (changes.settings && changes.settings.oldValue && !changes.settings.newValue) { window.OpalErasing = true; location.reload(); return; }
    if (!changes.folders) return;
    const v = changes.folders.newValue; const j = JSON.stringify(v);
    if (v && j !== lastSavedFolders) { Opal.FS = v; lastSavedFolders = j; window.OpalFoldersUI.render(); }
  });
  window.addEventListener('DOMContentLoaded', boot);
})();
