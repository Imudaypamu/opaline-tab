/* Opaline - glass dock, theme gallery, widget switcher and the ⌘K command palette. © 2026 Imudaypamu */
(function () {
  'use strict';
  const { h, clear, icon, toast } = window.OUI;
  const Sc = window.OpalSchema;
  const O = () => window.Opal;
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform || '');
  const MOD = isMac ? '⌘' : 'Ctrl';

  // ------------------------------------------------------------------ dock
  function dock() {
    const s = O().S;
    if (!s.showDock || s.layout === 'zen' && s.focusMode) return null;
    const pro = O().premium && O().premium.isPro();
    const item = (ic, label, key, fn, extra) => h('button', Object.assign({ class: 'dk', 'aria-label': label, onclick: (e) => fn(e.currentTarget) }, extra || {}),
      icon(ic), h('span', { class: 'tip' }, label, key ? h('kbd', null, key) : null));
    const el = h('nav', { class: 'dock glass' + (s.dockHide ? ' autohide' : ''), 'aria-label': 'Opaline dock' },
      item('search', 'Search', '/', () => { const i = document.querySelector('.search input'); if (i) i.focus(); else O().setSetting('showSearch', true); }),
      s.showFolders ? item('plus', 'Add a site', 'A', () => window.OpalFoldersUI.addSiteDialog()) : null,
      s.showFolders ? item('folderPlus', 'New folder', null, () => window.OpalFoldersUI.newFolder()) : null,
      h('span', { class: 'sep' }),
      item('palette', 'Themes', null, (b) => themes(b), { 'data-pop': 'themes' }),
      item('grid', 'Widgets', null, (b) => widgets(b), { 'data-pop': 'widgets' }),
      item('focus', s.focusMode ? 'Leave focus mode' : 'Focus mode', 'F', () => O().setSetting('focusMode', !s.focusMode), { class: 'dk' + (s.focusMode ? ' on' : '') }),
      h('span', { class: 'sep' }),
      s.palette ? item('command', 'Command palette', MOD + ' K', () => palette()) : null,
      item('sparkle', pro ? 'Premium is active' : 'Basic & Premium', null, () => O().premium.open(), { class: 'dk gold' + (pro ? ' on' : '') }),
      item('settings', 'Customise', ',', () => O().openSettings(), { id: 'settings-btn' }));
    return el;
  }

  // ------------------------------------------------------------------ popovers
  let pop = null;
  function closePop() { if (pop) { pop.remove(); pop = null; document.removeEventListener('mousedown', outside, true); document.removeEventListener('keydown', esc, true); } }
  function outside(e) { if (pop && !pop.contains(e.target) && !e.target.closest('[data-pop]')) closePop(); }
  function esc(e) { if (e.key === 'Escape') { e.stopPropagation(); closePop(); } }
  function openPop(anchor, kind, build) {
    const same = pop && pop.dataset.kind === kind; closePop(); if (same) return;
    pop = h('div', { class: 'pop glass', 'data-kind': kind, role: 'dialog' });
    build(pop);
    document.body.appendChild(pop);
    const r = anchor.getBoundingClientRect(); const w = pop.offsetWidth;
    pop.style.left = Math.max(12, Math.min(innerWidth - w - 12, r.left + r.width / 2 - w / 2)) + 'px';
    pop.style.bottom = (innerHeight - r.top + 14) + 'px';
    document.addEventListener('mousedown', outside, true); document.addEventListener('keydown', esc, true);
  }

  function mesh(g) { return g.blobs.map(([x, y, c]) => `radial-gradient(at ${x}% ${y}%, ${c} 0px, transparent 62%)`).join(', ') + ', ' + g.base; }
  /** A miniature of the theme: its background, a glass card, the accent and the display type. */
  function themeCard(id, onPick) {
    const p = Sc.PRESETS[id]; const g = Sc.GRADIENTS[p.gradient]; const s = O().S;
    const dark = p.mode === 'dark';
    const locked = p.pro && !(O().premium && O().premium.isPro());
    const disp = (Sc.DISPLAY_FONTS[p.displayFont || 'editorial'] || Sc.DISPLAY_FONTS.editorial).stack.replace('var(--font)', 'system-ui');
    return h('button', { class: 'tcard' + (s.preset === id ? ' on' : '') + (p.signature ? ' sig' : ''), 'aria-pressed': String(s.preset === id), title: p.label + (locked ? ' (Premium)' : ''), onclick: () => onPick(id) },
      h('div', { class: 'tsw', style: { background: mesh(g) } },
        h('div', { class: 'tclock', style: { color: dark ? '#fff' : '#1b1a20', fontFamily: disp } }, '9:41'),
        h('div', { class: 'tglass', style: { background: window.OUI.rgba(p.glassTint, Math.max(0.3, p.glassOpacity / 100)), borderColor: dark ? 'rgba(255,255,255,.18)' : 'rgba(255,255,255,.8)' } },
          h('i', { style: { background: p.accent } }), h('i', { style: { background: dark ? 'rgba(255,255,255,.35)' : 'rgba(0,0,0,.18)' } }), h('i', { style: { background: dark ? 'rgba(255,255,255,.2)' : 'rgba(0,0,0,.1)' } })),
        locked ? h('span', { class: 'tlock' }, '✦') : null),
      h('span', { class: 'tname' }, p.label));
  }
  function pickTheme(id) {
    const ok = O().setSettings(Sc.applyPreset(O().S, id), { keepPreset: true });
    if (ok !== false) { toast(Sc.PRESETS[id].label + ' theme'); if (pop) { const k = pop.dataset.kind; closePop(); const b = document.querySelector(`.dock [data-pop="${k}"]`); if (b) themes(b); } }
  }
  function themes(anchor) {
    openPop(anchor, 'themes', (el) => {
      const ids = Object.keys(Sc.PRESETS);
      el.append(
        h('div', { class: 'pophead' }, h('h4', null, 'Themes'), h('span', { class: 'muted' }, `${ids.length} looks · fine-tune anything in Customise`)),
        h('div', { class: 'plabel' }, 'Signature collection'),
        h('div', { class: 'tgrid sig' }, ids.filter((id) => Sc.PRESETS[id].signature).map((id) => themeCard(id, pickTheme))),
        h('div', { class: 'plabel' }, 'Classic'),
        h('div', { class: 'tgrid' }, ids.filter((id) => !Sc.PRESETS[id].signature).map((id) => themeCard(id, pickTheme))),
        h('div', { class: 'popfoot' }, h('button', { class: 'pillbtn', onclick: () => { closePop(); O().openSettings('preset'); } }, icon('settings'), 'Fine-tune glass, type and background')));
    });
  }
  function widgets(anchor) {
    openPop(anchor, 'widgets', (el) => {
      const draw = () => {
        clear(el);
        const s = O().S; const pro = O().premium && O().premium.isPro();
        const list = Sc.SCHEMA.filter((f) => f.section === 'widgets' && f.type === 'toggle' && /^w|^bookmarkBar$/.test(f.key));
        el.append(h('div', { class: 'pophead' }, h('h4', null, 'Widgets'), h('span', { class: 'muted' }, 'shown beside your folders')),
          h('div', { class: 'wlist' }, list.map((f) => h('button', { class: 'wrow', role: 'switch', 'aria-checked': String(!!s[f.key]), onclick: async () => {
            const on = !s[f.key];
            const perm = { wTopSites: 'topSites', wRecent: 'sessions', bookmarkBar: 'bookmarks' }[f.key];
            if (on && perm && !(await O().ensurePermission(perm, 'Permission was not granted.'))) return;
            O().setSetting(f.key, on); draw();
          } }, h('span', { class: 'wl' }, f.label, f.pro && !pro ? h('em', { class: 'pro' }, '✦') : null), h('span', { class: 'switch' + (s[f.key] ? ' on' : '') })))),
          h('div', { class: 'seg', style: { marginTop: '10px' } }, ['right', 'left', 'bottom'].map((v) => h('button', { class: s.widgetDock === v ? 'on' : '', onclick: () => { O().setSetting('widgetDock', v); draw(); } }, 'Dock ' + v))));
      };
      draw();
    });
  }

  // ------------------------------------------------------------------ command palette
  /** Every command: actions, themes, and one entry per option value in the schema. */
  function commands() {
    const s = O().S; const F = window.OpalFoldersUI; const out = [];
    const add = (group, label, run, hint) => out.push({ group, label, run, hint: hint || '' });
    add('Actions', 'Add a site', () => F.addSiteDialog(), 'A');
    add('Actions', 'New folder', () => F.newFolder());
    add('Actions', 'Open Customise', () => O().openSettings(), ',');
    add('Actions', s.focusMode ? 'Leave focus mode' : 'Enter focus mode', () => O().setSetting('focusMode', !s.focusMode), 'F');
    add('Actions', 'Keyboard shortcuts', () => O().showShortcuts(), '?');
    add('Actions', 'Basic & Premium', () => O().premium.open(), '✦');
    add('Actions', 'Search the web', () => { const i = document.querySelector('.search input'); if (i) i.focus(); }, '/');
    add('Actions', 'Theme gallery', () => { const b = document.querySelector('.dock [data-pop="themes"]'); if (b) themes(b); });
    add('Actions', 'Widget switcher', () => { const b = document.querySelector('.dock [data-pop="widgets"]'); if (b) widgets(b); });
    add('Actions', 'Import folders from bookmarks', () => O().openSettings('showFolders'));
    add('Actions', 'Export everything (backup)', () => O().openSettings('syncEnabled'));
    add('Actions', 'About Opaline', () => window.OpalSettings.open('__about'));
    (O().FS.folders || []).forEach((f) => add('Folders', `Open all in “${f.name}”`, () => F.openAll(f, 'tabs')));
    Object.keys(Sc.PRESETS).forEach((id) => add('Themes', `Theme: ${Sc.PRESETS[id].label}`, () => pickTheme(id), Sc.PRESETS[id].pro ? '✦' : ''));
    Object.entries(Sc.GRADIENTS).forEach(([id, g]) => add('Background', `Gradient: ${g.label}`, () => O().setSettings({ gradient: id, bgType: s.bgType === 'aurora' ? 'aurora' : 'gradient' })));
    Sc.SCHEMA.forEach((f) => {
      if (f.type === 'hidden' || f.key === 'preset' || f.key === 'gradient') return;
      const sec = (Sc.SECTIONS.find((x) => x.id === f.section) || {}).label || '';
      const pro = f.pro ? '✦' : '';
      if (f.type === 'toggle') add(sec, `${s[f.key] ? 'Turn off' : 'Turn on'}: ${f.label}`, () => O().setSetting(f.key, !O().S[f.key]), pro);
      else if (f.type === 'segmented' || f.type === 'select') f.options.forEach((o) => add(sec, `${f.label}: ${o.label}`, () => O().setSetting(f.key, o.value), String(s[f.key]) === o.value ? '✓' : pro));
      else add(sec, `${f.label}…`, () => O().openSettings(f.key), pro);
    });
    return out;
  }
  function palette() {
    if (document.querySelector('.palette-wrap')) return;
    closePop();
    const all = commands();
    const wrap = h('div', { class: 'palette-wrap' });
    const input = h('input', { class: 'pinput', placeholder: 'Type a command or an option… (analog, velvet, blur, weather)', 'aria-label': 'Command palette', spellcheck: 'false' });
    const list = h('div', { class: 'plist', role: 'listbox' });
    const count = h('span', { class: 'pcount' });
    let items = []; let sel = 0;
    const close = () => { wrap.remove(); document.removeEventListener('keydown', key, true); };
    const run = (c) => { close(); setTimeout(() => c.run(), 0); };
    const draw = () => {
      const q = input.value.toLowerCase().trim(); const words = q.split(/\s+/).filter(Boolean);
      const score = (c) => { const l = c.label.toLowerCase(); return l.startsWith(q) ? 3 : l.includes(q) ? 2 : words.every((w) => l.includes(w)) ? 1 : 0; };
      items = !words.length ? all : all.map((c, i) => ({ c, i })).filter(({ c }) => words.every((w) => (c.label + ' ' + c.group).toLowerCase().includes(w)))
        .map((x) => Object.assign(x, { s: score(x.c) })).sort((a, b) => b.s - a.s || a.i - b.i).map((x) => x.c);
      sel = Math.min(sel, Math.max(0, items.length - 1));
      clear(list); let lastGroup = '';
      items.slice(0, 120).forEach((c, i) => {
        if (c.group !== lastGroup) { list.appendChild(h('div', { class: 'pgroup' }, c.group)); lastGroup = c.group; }
        list.appendChild(h('div', { class: 'pitem' + (i === sel ? ' on' : ''), role: 'option', 'aria-selected': String(i === sel), onmousemove: () => { if (sel !== i) { sel = i; mark(); } }, onclick: () => run(c) },
          h('span', null, c.label), c.hint ? h('span', { class: 'phint' + (c.hint === '✦' ? ' gold' : '') }, c.hint) : null));
      });
      if (!items.length) list.appendChild(h('div', { class: 'pempty' }, 'Nothing matches. Try “clock”, “glass”, “folder” or a theme name.'));
      count.textContent = words.length ? `${items.length} of ${all.length}` : `${all.length} commands`;
    };
    const mark = () => { [...list.querySelectorAll('.pitem')].forEach((el, i) => { el.classList.toggle('on', i === sel); if (i === sel) el.scrollIntoView({ block: 'nearest' }); }); };
    const key = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); close(); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(items.length - 1, sel + 1); mark(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, sel - 1); mark(); }
      else if (e.key === 'Enter' && items[sel]) { e.preventDefault(); run(items[sel]); }
    };
    input.addEventListener('input', () => { sel = 0; draw(); });
    wrap.addEventListener('mousedown', (e) => { if (e.target === wrap) close(); });
    wrap.appendChild(h('div', { class: 'palette glass' }, h('div', { class: 'phead' }, icon('command'), input, count), list,
      h('div', { class: 'pfoot' }, h('span', null, h('kbd', null, '↑'), h('kbd', null, '↓'), ' move'), h('span', null, h('kbd', null, 'Enter'), ' run'), h('span', null, h('kbd', null, 'Esc'), ' close'), h('span', { class: 'grow' }), h('span', { class: 'muted' }, '© Imudaypamu · Opaline'))));
    document.body.appendChild(wrap);
    document.addEventListener('keydown', key, true);
    draw(); input.focus();
  }

  window.OpalChrome = { dock, themes, widgets, palette, closePop, themeCard, commands };
})();
