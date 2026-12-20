/* Opaline - settings drawer, generated from the schema, with search, live preview and data tools.
 * © 2026 Imudaypamu · https://github.com/Imudaypamu/opaline-tab */
(function () {
  'use strict';
  const { h, clear, icon, toast, confirmBox, download, pickFile, modal } = window.OUI;
  const Sc = window.OpalSchema; const Fo = window.OpalFolders; const Store = window.OpalStore;
  const O = () => window.Opal;
  let drawer = null; let section = 'appearance'; let query = '';

  /** Things you can do that are not a single setting (counted in "What's inside"). */
  const EXTRA_FEATURES = [
    'Colourful favourite folders with the sites shown below', 'Emoji or custom icon per folder', '16 curated folder colours plus any custom colour', 'Website icons or coloured monograms per site',
    'Drag and drop to reorder sites', 'Drag sites between folders', 'Drag to reorder folders', 'Open a whole folder in tabs', 'Open a folder in a new window', 'Open a folder as a coloured tab group',
    'Pin folders to the top', 'Blur a private folder until you hover', 'Collapse folders', 'Sort a folder A–Z or by website', 'Copy all links in a folder', 'Export a single folder',
    'Undo after deleting', 'Duplicate detection when adding sites', 'Right-click menus for sites and folders', 'Move sites to another folder from the menu',
    'Add the current page from the toolbar popup', 'Add any page from the right-click menu', 'Save every open tab as a new folder', 'Import folders from your bookmarks', 'Import your most visited sites',
    'Export and import folders (JSON)', 'Search shortcuts: 25 !bangs', 'Answers inline: calculator and unit conversions', 'Your saved sites suggested as you type', 'Keyboard navigation in search results',
    'Theme presets with live preview', 'Settings search', 'Reset a single section', 'Export and import every setting', 'Welcome tour', 'Keyboard shortcut help (?)',
    'Analog, digital and words clocks', 'Quote of the day', 'Inline editing of to-dos (double-click)', 'Focus-timer chime and session count', 'City search for weather (no API key)', '5-day forecast',
    'Restore recently closed tabs and windows', 'Previous and next month in the calendar', 'Light, dark and automatic colour mode',
    'Floating glass dock', 'Command palette (Ctrl+K) with every option', 'Theme gallery with live miniatures', 'One-click widget switcher', 'Signature theme collection',
    'Editorial display typography', 'Basic folder limit with unlimited Premium', 'Licence works offline for 30 days'
  ];
  function featureCount() { return Sc.SCHEMA.filter((f) => f.type !== 'hidden').length + EXTRA_FEATURES.length; }

  const PERMS = { wTopSites: 'topSites', wRecent: 'sessions', bookmarkBar: 'bookmarks' };
  const isPro = () => !!(O().premium && O().premium.isPro());
  const proMark = (on) => (on && !isPro() ? h('em', { class: 'pro', title: 'Premium' }, '✦') : null);
  const SRC = window.OpalTiers.TIERS.source;

  function open(focusKey) {
    if (drawer) { if (focusKey) jumpTo(focusKey); return; }
    const scrim = h('div', { class: 'scrim', onclick: close });
    drawer = h('aside', { class: 'drawer glass', role: 'dialog', 'aria-label': 'Customise Opaline' });
    const search = h('input', { type: 'search', placeholder: `Search ${featureCount()} options…`, value: query, 'aria-label': 'Search settings', oninput: (e) => { query = e.target.value; draw(); } });
    drawer.append(
      h('header', null, h('h2', null, 'Customise', h('small', null, 'changes apply instantly')), h('button', { class: 'iconbtn', title: 'Close (Esc)', onclick: close }, icon('x'))),
      h('div', { class: 'sbox' }, icon('search'), search),
      h('div', { class: 'dbody' }, h('nav', { class: 'dnav' }), h('div', { class: 'dpane' })),
      h('footer', { class: 'dfoot' }, h('span', null, 'Opaline ', O().EXT && chrome.runtime.getManifest ? chrome.runtime.getManifest().version : ''), h('span', { class: 'grow' }),
        h('span', null, '© 2026 Imudaypamu · ', h('a', { href: SRC, target: '_blank', rel: 'noopener' }, 'Source on GitHub'))));
    document.body.append(scrim, drawer);
    drawer._scrim = scrim;
    document.addEventListener('keydown', onKey, true);
    draw();
    if (focusKey) jumpTo(focusKey); else setTimeout(() => search.focus(), 50);
  }
  function onKey(e) { if (e.key === 'Escape' && drawer && !document.querySelector('.modal-wrap, .menu')) { e.stopPropagation(); close(); } }
  function close() { if (!drawer) return; drawer._scrim.remove(); drawer.remove(); drawer = null; document.removeEventListener('keydown', onKey, true); }
  function jumpTo(key) { if (key === '__about') { section = 'about'; query = ''; draw(); return; } const f = Sc.BY_KEY[key]; if (!f) return; section = f.section; query = ''; draw(); const row = drawer.querySelector(`[data-key="${key}"]`); if (row) { row.classList.add('hit'); row.scrollIntoView({ block: 'center' }); } }

  function draw() {
    if (!drawer) return;
    const nav = drawer.querySelector('.dnav'); const pane = drawer.querySelector('.dpane');
    const top = pane.scrollTop;
    clear(nav); clear(pane);
    const sections = [...Sc.SECTIONS, { id: 'about', label: 'What’s inside', icon: '✧' }];
    sections.forEach((sec) => nav.appendChild(h('button', { class: !query && section === sec.id ? 'on' : '', onclick: () => { section = sec.id; query = ''; drawer.querySelector('.sbox input').value = ''; draw(); drawer.querySelector('.dpane').scrollTop = 0; } }, h('span', { class: 'ic' }, sec.icon), sec.label)));
    const s = O().S;
    if (query.trim()) {
      const hits = Sc.findSettings(query);
      pane.appendChild(h('h3', null, `${hits.length} result${hits.length === 1 ? '' : 's'}`));
      hits.forEach((f) => { const row = optionRow(f, s, true); if (row) pane.appendChild(row); });
      if (!hits.length) pane.appendChild(h('div', { class: 'muted', style: { padding: '20px 0' } }, 'No option matches. Try “blur”, “clock”, “folder” or “search”.'));
      return;
    }
    if (section === 'about') { about(pane); return; }
    const sec = Sc.SECTIONS.find((x) => x.id === section);
    pane.appendChild(h('h3', null, sec.label, h('button', { title: 'Reset this section', onclick: () => resetSection(section) }, '↺ Reset')));
    Sc.SCHEMA.filter((f) => f.section === section && Sc.visible(f, s)).forEach((f) => { const row = optionRow(f, s); if (row) pane.appendChild(row); });
    extras(section, pane);
    pane.scrollTop = top;
  }

  function set(key, value) {
    O().setSetting(key, value);
    draw();
  }

  function optionRow(f, s, showSection) {
    if (f.type === 'hidden') return null;
    const v = s[f.key];
    const row = h('div', { class: 'opt', dataset: { key: f.key } });
    const label = h('div', { class: 'lab' }, f.label, proMark(f.pro), showSection ? h('span', { class: 'muted', style: { fontWeight: 400, marginLeft: '6px', fontSize: '.85em' } }, '· ' + Sc.SECTIONS.find((x) => x.id === f.section).label) : null);
    let ctl;
    switch (f.type) {
      case 'toggle':
        ctl = h('button', { class: 'switch' + (v ? ' on' : ''), role: 'switch', 'aria-checked': String(!!v), 'aria-label': f.label, onclick: async () => {
          if (!v && PERMS[f.key] && !(await O().ensurePermission(PERMS[f.key], 'Permission was not granted.'))) return;
          set(f.key, !v);
        } });
        break;
      case 'segmented':
        ctl = h('div', { class: 'seg', role: 'radiogroup', 'aria-label': f.label }, f.options.map((o) => h('button', { class: o.value === String(v) ? 'on' : '', role: 'radio', 'aria-checked': String(o.value === String(v)), onclick: () => set(f.key, o.value) }, o.label)));
        break;
      case 'select':
        ctl = h('select', { class: 'field', 'aria-label': f.label, onchange: (e) => set(f.key, e.target.value) }, f.options.map((o) => h('option', { value: o.value, selected: o.value === String(v) }, o.label)));
        break;
      case 'range': {
        const out = h('output', null, v + (f.unit || ''));
        const inp = h('input', { type: 'range', min: f.min, max: f.max, step: f.step, value: v, 'aria-label': f.label });
        inp.addEventListener('input', () => { out.textContent = inp.value + (f.unit || ''); O().setSettings({ [f.key]: Number(inp.value) }, { noRender: true }); });
        inp.addEventListener('change', () => O().render());
        ctl = h('div', { class: 'range' }, inp, out);
        break;
      }
      case 'color': {
        const pick = h('input', { type: 'color', value: v, 'aria-label': f.label });
        const txt = h('input', { class: 'field', value: v, maxLength: 7, 'aria-label': f.label + ' hex' });
        pick.addEventListener('input', () => { txt.value = pick.value; O().setSettings({ [f.key]: pick.value }, { noRender: true }); });
        pick.addEventListener('change', () => { O().render(); draw(); });
        txt.addEventListener('change', () => { if (/^#[0-9a-f]{6}$/i.test(txt.value)) set(f.key, txt.value); else txt.value = v; });
        ctl = h('div', { class: 'colorctl' }, pick, txt);
        break;
      }
      case 'text': {
        const inp = h('input', { class: 'field', value: v, placeholder: f.placeholder || '', maxLength: f.maxLength || 200, 'aria-label': f.label, style: { width: '220px' } });
        let t = 0; inp.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => O().setSettings({ [f.key]: inp.value }), 350); });
        inp.addEventListener('change', () => { if (f.key === 'imageUrl' && inp.value && !/^https:\/\//i.test(inp.value)) toast('Use an https:// image link'); });
        ctl = inp; break;
      }
      case 'code': {
        const ta = h('textarea', { class: 'field', value: v, placeholder: '.clock { letter-spacing: 6px; }', spellcheck: false, 'aria-label': f.label });
        let t = 0; ta.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => O().setSettings({ [f.key]: ta.value }, { noRender: true }), 300); });
        row.classList.add('block'); ctl = ta; break;
      }
      case 'preset': {
        row.classList.add('block');
        ctl = h('div', { class: 'presets' }, Object.keys(Sc.PRESETS).map((id) => presetCard(id, s.preset === id, () => { O().setSettings(Sc.applyPreset(s, id), { keepPreset: true }); draw(); })));
        break;
      }
      case 'gradient': {
        row.classList.add('block');
        ctl = h('div', { class: 'swatches' }, Object.entries(Sc.GRADIENTS).map(([id, g]) => h('button', { class: 'gradsw' + (s.gradient === id ? ' on' : '') + (window.OpalTiers.PRO_GRADIENTS.includes(id) && !isPro() ? ' locked' : ''), title: g.label + (window.OpalTiers.PRO_GRADIENTS.includes(id) ? ' (Premium)' : ''), 'aria-label': g.label, style: { background: mesh(g) }, onclick: () => set('gradient', id) })));
        break;
      }
      case 'image': {
        row.classList.add('block');
        ctl = h('div', { class: 'actions' },
          h('button', { class: 'pillbtn primary', onclick: uploadImage }, icon('upload'), v ? 'Replace photo' : 'Upload photo'),
          v ? h('button', { class: 'pillbtn', onclick: async () => { await Store.deleteImage(v).catch(() => {}); set('imageUpload', null); } }, 'Remove') : null);
        break;
      }
      default: return null;
    }
    row.append(label, h('div', { class: 'ctl' }, ctl));
    if (f.help) row.appendChild(h('div', { class: 'help' }, f.help));
    return row;
  }
  function mesh(g) { return g.blobs.map(([x, y, c]) => `radial-gradient(at ${x}% ${y}%, ${c} 0px, transparent 60%)`).join(', ') + ', ' + g.base; }
  function presetCard(id, on, onClick) {
    const p = Sc.PRESETS[id]; const g = Sc.GRADIENTS[p.gradient];
    return h('button', { class: 'preset' + (on ? ' on' : ''), onclick: onClick, 'aria-pressed': String(on) }, h('div', { class: 'sw', style: { background: mesh(g) } }, h('i', { style: { background: window.OUI.rgba(p.glassTint, Math.max(0.25, p.glassOpacity / 100)) } }), h('b', { style: { background: p.accent } }), p.pro && !isPro() ? h('span', { class: 'tlock' }, '✦') : null), p.label);
  }

  async function uploadImage() {
    if (!O().premium.gate('wallpaper')) return;
    const file = await pickFile('image/*'); if (!file) return;
    if (file.size > 25 * 1024 * 1024) { toast('That image is over 25 MB'); return; }
    try {
      const blob = await downscale(file, Math.max(screen.width, screen.height) * (devicePixelRatio || 1));
      const id = 'wallpaper';
      await Store.putImage(id, blob);
      O().setSettings({ bgType: 'image', imageSource: 'upload', imageUpload: id });
      draw(); toast('Wallpaper updated');
    } catch (e) { toast('Could not read that image'); }
  }
  function downscale(file, max) {
    return new Promise((resolve, reject) => {
      const img = new Image(); const url = URL.createObjectURL(file);
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        c.toBlob((b) => (b ? resolve(b) : reject(new Error('encode'))), 'image/jpeg', 0.88);
      };
      img.onerror = reject; img.src = url;
    });
  }

  async function resetSection(id) {
    if (!(await confirmBox('Reset this section?', 'Every option in this section goes back to its default.', 'Reset'))) return;
    const patch = {}; Sc.SCHEMA.filter((f) => f.section === id && f.type !== 'hidden').forEach((f) => { patch[f.key] = f.def; });
    O().setSettings(patch); draw(); toast('Section reset');
  }

  // ---------------------------------------------------------------- section extras
  function extras(id, pane) {
    const btn = (label, ic, fn, primary) => h('button', { class: 'pillbtn' + (primary ? ' primary' : ''), onclick: fn }, ic ? icon(ic) : null, label);
    if (id === 'folders') {
      pane.appendChild(h('h3', null, 'Import & export'));
      pane.appendChild(h('div', { class: 'actions' },
        btn('Import from bookmarks', 'star', importBookmarks),
        btn('Import most visited', 'globe', importTopSites),
        btn('Save open tabs as a folder', 'layers', saveTabs),
        btn('Export folders', 'download', () => download('opaline-folders.json', Fo.exportJson(O().FS))),
        btn('Import folders', 'upload', importFolders)));
      pane.appendChild(h('div', { class: 'help muted', style: { fontSize: '.82em' } }, `${O().FS.folders.length} folders · ${O().FS.folders.reduce((a, f) => a + f.sites.length, 0)} sites`));
    }
    if (id === 'search') {
      pane.appendChild(h('h3', null, 'Shortcuts'));
      pane.appendChild(h('div', { class: 'shortcuts' }, Object.entries(window.OpalSearch.BANGS).map(([k, [n]]) => [h('span', { class: 'kbd' }, '!' + k), h('span', null, n)])));
      if ((O().W.recent || []).length) pane.appendChild(h('div', { class: 'actions' }, btn('Clear recent searches', 'trash', () => { O().setWidgets({ recent: [] }, false); toast('Cleared'); })));
    }
    if (id === 'data') {
      pane.appendChild(h('h3', null, 'Backup'));
      pane.appendChild(h('div', { class: 'actions' },
        btn('Export everything', 'download', () => download('opaline-backup.json', JSON.stringify({ app: 'opaline', version: 1, exportedAt: new Date().toISOString(), settings: O().S, folders: O().FS, widgets: Object.assign({}, O().W, { weatherCache: null }) }, null, 2)), true),
        btn('Restore from backup', 'upload', restore)));
      pane.appendChild(h('h3', null, 'Start over'));
      pane.appendChild(h('div', { class: 'actions' },
        btn('Reset all settings', 'reset', async () => { if (await confirmBox('Reset all settings?', 'Your folders, notes and to-dos are kept.', 'Reset')) { O().setSettings(Object.assign({}, Sc.DEFAULTS, { firstRunDone: true })); draw(); } }),
        btn('Delete all folders', 'trash', async () => { if (await confirmBox('Delete every folder?', 'This removes all folders and sites. Export first if you may want them back.', 'Delete all')) O().setFolders(Fo.empty(), 'All folders deleted'); }),
        btn('Erase all Opaline data', 'trash', eraseAll)));
      storageInfo(pane);
    }
  }
  async function eraseAll() {
    if (!(await confirmBox('Erase all Opaline data?', 'Deletes every folder, setting, note, to-do and your wallpaper from this device and from browser sync. This cannot be undone.', 'Erase everything'))) return;
    window.OpalErasing = true;
    try {
      if (O().EXT) { await chrome.storage.local.clear(); if (chrome.storage.sync) await chrome.storage.sync.clear(); }
      else { localStorage.clear(); }
      await window.OpalStore.deleteImage('wallpaper').catch(() => {});
    } finally { location.reload(); }
  }
  async function storageInfo(pane) {
    if (!O().EXT) return;
    try {
      const used = await chrome.storage.local.getBytesInUse(null);
      const syncUsed = chrome.storage.sync ? await chrome.storage.sync.getBytesInUse(null) : 0;
      pane.appendChild(h('div', { class: 'help muted', style: { fontSize: '.82em', marginTop: '10px' } }, `Stored on this device: ${(used / 1024).toFixed(1)} KB · in browser sync: ${(syncUsed / 1024).toFixed(1)} KB of 100 KB`));
    } catch (e) { /* ignore */ }
  }
  async function importBookmarks() {
    if (!(await O().ensurePermission('bookmarks', 'Bookmark access was not granted.'))) return;
    const tree = await chrome.bookmarks.getTree();
    const roots = tree[0].children || [];
    const pick = h('div', { class: 'linklist' });
    const m = modal('Import bookmarks', h('div', null, h('div', { class: 'sub' }, 'Each bookmark folder that contains links becomes an Opaline folder.'), pick), { buttons: [{ label: 'Cancel', onClick: (c) => c() }] });
    roots.forEach((r) => pick.appendChild(h('a', { href: '#', onclick: (e) => { e.preventDefault(); const res = Fo.fromBookmarks(O().FS, r); O().setFolders(res.state); toast(`Imported ${res.sites} sites into ${res.folders} folders`); m.close(); } }, icon('star'), h('span', null, `${r.title} (${countLinks(r)} links)`))));
  }
  function countLinks(n) { return (n.children || []).reduce((a, c) => a + (c.url ? 1 : countLinks(c)), 0); }
  async function importTopSites() {
    if (!(await O().ensurePermission('topSites', 'Access to most visited sites was not granted.'))) return;
    chrome.topSites.get((list) => { const r = Fo.fromTabs(O().FS, list.slice(0, 12), 'Most visited'); O().setFolders(r.state); toast(`Added ${r.folder.sites.length} sites`); });
  }
  async function saveTabs() {
    if (!(await O().ensurePermission('tabs', 'Opaline needs to read your open tabs to save them.'))) return;
    const tabs = await chrome.tabs.query({ currentWindow: true });
    const r = Fo.fromTabs(O().FS, tabs);
    O().setFolders(r.state); toast(`Saved ${r.folder.sites.length} tabs to “${r.folder.name}”`);
  }
  async function importFolders() {
    const file = await pickFile('.json,application/json'); if (!file) return;
    const text = await file.text();
    const r = Fo.importJson(O().FS, text, 'merge');
    if (r.error) { toast(r.error); return; }
    O().setFolders(r.state, `Imported ${r.sites} sites`);
  }
  async function restore() {
    const file = await pickFile('.json,application/json'); if (!file) return;
    let data; try { data = JSON.parse(await file.text()); } catch (e) { toast('That file is not valid JSON'); return; }
    if (!data || data.app !== 'opaline') { toast('That is not an Opaline backup'); return; }
    if (!(await confirmBox('Restore this backup?', 'Your current settings, folders, notes and to-dos are replaced.', 'Restore'))) return;
    if (data.settings) O().setSettings(Object.assign({}, data.settings, { imageUpload: null }), { keepPreset: true });
    if (data.folders && Array.isArray(data.folders.folders)) O().setFolders(data.folders);
    if (data.widgets) O().setWidgets(data.widgets);
    draw(); toast('Backup restored');
  }

  function about(pane) {
    const v = O().EXT && chrome.runtime.getManifest ? chrome.runtime.getManifest().version : 'dev';
    const cmds = window.OpalChrome.commands().length;
    pane.appendChild(h('div', { class: 'inside-hero' },
      h('div', null, h('div', { class: 'count' }, String(featureCount())), h('div', { class: 'muted' }, 'features & options')),
      h('div', null, h('div', { class: 'count' }, String(cmds)), h('div', { class: 'muted' }, 'palette commands')),
      h('div', null, h('div', { class: 'count' }, String(Object.keys(Sc.PRESETS).length)), h('div', { class: 'muted' }, 'themes'))));
    pane.appendChild(h('div', { class: 'actions' },
      h('button', { class: 'pillbtn primary', onclick: () => { close(); window.OpalChrome.palette(); } }, icon('command'), 'Open the command palette'),
      h('button', { class: 'pillbtn', onclick: () => O().premium.open() }, icon('sparkle'), isPro() ? 'Premium is active' : 'Basic & Premium'),
      h('button', { class: 'pillbtn', onclick: () => O().showShortcuts() }, icon('keyboard'), 'Shortcuts')));
    Sc.SECTIONS.forEach((sec) => {
      const list = Sc.SCHEMA.filter((f) => f.section === sec.id && f.type !== 'hidden');
      pane.appendChild(h('h3', null, `${sec.icon} ${sec.label}`, h('span', { class: 'muted', style: { marginLeft: 'auto', letterSpacing: 0, textTransform: 'none' } }, String(list.length))));
      pane.appendChild(h('div', { class: 'chips' }, list.map((f) => h('button', { class: 'chip' + (f.pro ? ' pro' : ''), title: f.help || f.label, onclick: () => jumpTo(f.key) }, f.label, f.pro ? ' ✦' : ''))));
    });
    pane.appendChild(h('h3', null, '✧ Beyond the settings', h('span', { class: 'muted', style: { marginLeft: 'auto', letterSpacing: 0, textTransform: 'none' } }, String(EXTRA_FEATURES.length))));
    pane.appendChild(h('div', { class: 'chips' }, EXTRA_FEATURES.map((x) => h('span', { class: 'chip static' }, x))));
    pane.appendChild(h('h3', null, 'Privacy'));
    pane.appendChild(h('div', { class: 'about' }, 'No account, no tracking, no ads. Settings, folders, notes and photos stay in your browser. Optional browser sync goes through your own Chrome or Edge account. Weather, only if you turn it on, sends the chosen city to Open-Meteo. A Premium key is checked with Lemon Squeezy or Gumroad about once a week.'));
    pane.appendChild(h('h3', null, 'Credits'));
    pane.appendChild(h('div', { class: 'about credit-block' }, h('strong', null, 'Opaline ' + v), h('div', null, 'Designed and built by Imudaypamu. © 2026 Imudaypamu. Released under the MIT licence.'),
      h('div', null, h('a', { href: SRC, target: '_blank', rel: 'noopener' }, SRC.replace('https://', '')))));
  }

  window.OpalSettings = { open, close, presetCard, featureCount, EXTRA_FEATURES, redraw: () => draw() };
})();
