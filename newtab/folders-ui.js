/* Opaline - favourite folders: colourful folder cards with their sites below, drag and drop, menus, dialogs. */
(function () {
  'use strict';
  const { h, clear, icon, menu, modal, confirmBox, toast, siteIcon, companion, download } = window.OUI;
  const Fo = window.OpalFolders;
  let filterText = '';
  let activeTab = null; // for the "tabs" folder layout
  let drag = null; // { type: 'site'|'folder', folderId, siteId }

  const O = () => window.Opal;

  function render() {
    const el = document.getElementById('folders-section'); if (!el) return;
    const s = O().S; clear(el);
    if (!s.showFolders) { el.hidden = true; return; }
    el.hidden = false;
    const all = Fo.ordered(O().FS);
    const filt = filterText ? Fo.filter({ folders: all }, filterText) : all;
    const bar = h('div', { class: 'folders-bar' }, h('h2', null, 'Favourites'), h('span', { class: 'grow' }));
    if (s.folderFilter && all.length) {
      const inp = h('input', { class: 'filter', type: 'search', placeholder: 'Filter sites…', value: filterText, 'aria-label': 'Filter folders and sites', style: { backgroundImage: searchIconUrl() },
        oninput: (e) => { filterText = e.target.value; render(); const n = document.querySelector('.filter'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); } });
      bar.appendChild(inp);
    }
    bar.appendChild(h('button', { class: 'pillbtn', onclick: () => newFolder() }, icon('folderPlus'), 'New folder'));
    el.appendChild(bar);

    if (s.folderLayout === 'tabs' && filt.length) {
      if (!filt.some((f) => f.id === activeTab)) activeTab = filt[0].id;
      el.appendChild(h('div', { class: 'ftabs' }, filt.map((f) => h('button', { class: 'ftab' + (f.id === activeTab ? ' on' : ''), style: colorVars(f), onclick: () => { activeTab = f.id; render(); } }, h('span', { class: 'dot' }, f.emoji), f.name,
        s.showCounts ? h('span', { class: 'muted', style: { fontSize: '.85em' } }, String(f.sites.length)) : null))));
      const grid = h('div', { class: 'folders', style: { '--fcols': 1 } });
      grid.appendChild(folderCard(filt.find((f) => f.id === activeTab)));
      el.appendChild(grid);
      return;
    }
    const grid = h('div', { class: 'folders' + (s.folderLayout === 'masonry' ? ' masonry' : ''), style: s.folderColumns === 'auto' ? null : { '--fcols': s.folderColumns, '--fcols-m': s.folderColumns } });
    filt.forEach((f) => grid.appendChild(folderCard(f)));
    if (!filterText) grid.appendChild(h('div', { class: 'newfolder', role: 'button', tabindex: 0, onclick: () => newFolder(), onkeydown: (e) => { if (e.key === 'Enter') newFolder(); } }, h('div', null, icon('folderPlus'), 'New folder')));
    else if (!filt.length) grid.appendChild(h('div', { class: 'muted' }, 'Nothing matches “' + filterText + '”.'));
    el.appendChild(grid);
  }
  function searchIconUrl() { return 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#888" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>') + '")'; }
  function colorVars(f) { return { '--fc': f.color, '--fc2': f.gradientTo || companion(f.color) }; }

  function folderCard(f) {
    const s = O().S;
    const card = h('article', { class: 'folder glass' + (f.collapsed ? ' collapsed' : '') + (f.private ? ' private' : ''), style: colorVars(f), dataset: { id: f.id } });
    const head = h('div', { class: 'fhead', draggable: true, title: 'Drag to reorder folders',
      ondblclick: (e) => { if (!e.target.closest('button')) toggleCollapse(f); } },
      h('div', { class: 'fbadge' }, f.emoji),
      h('div', { class: 'fname' }, f.name, s.showCounts ? h('small', null, String(f.sites.length)) : null, f.pinned ? h('span', { class: 'pinmark', title: 'Pinned to the top' }, icon('pin')) : null),
      h('div', { class: 'factions' },
        h('button', { class: 'fbtn', title: 'Add a site to ' + f.name, onclick: () => addSiteDialog(f.id) }, icon('plus')),
        h('button', { class: 'fbtn', title: 'Open all', onclick: () => openAll(f, 'tabs') }, icon('external')),
        h('button', { class: 'fbtn', title: 'More', onclick: (e) => folderMenu(f, e.currentTarget) }, icon('more'))),
      h('button', { class: 'fbtn', title: f.collapsed ? 'Expand' : 'Collapse', onclick: () => toggleCollapse(f) }, icon('chevron', 'chev')));
    head.addEventListener('contextmenu', (e) => { e.preventDefault(); folderMenu(f, null, e.clientX, e.clientY); });
    head.addEventListener('dragstart', (e) => { drag = { type: 'folder', folderId: f.id }; card.classList.add('dragging'); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', f.name); });
    head.addEventListener('dragend', () => { card.classList.remove('dragging'); drag = null; clearDrop(); });
    card.appendChild(head);

    const body = h('div', { class: 'fbody' });
    const sites = h('div', { class: 'sites ' + (s.tileStyle === 'tiles' ? '' : s.tileStyle) });
    f.sites.forEach((site, i) => sites.appendChild(siteTile(f, site, i)));
    if (!f.sites.length) sites.appendChild(h('div', { class: 'empty-folder' }, 'Drop sites here, or add one with +.'));
    sites.appendChild(h('div', { class: 'site addsite', role: 'button', tabindex: 0, title: 'Add a site', onclick: () => addSiteDialog(f.id), onkeydown: (e) => { if (e.key === 'Enter') addSiteDialog(f.id); } },
      h('div', { class: 'ico' }, icon('plus')), h('span', { class: 'lbl' }, 'Add')));
    body.appendChild(sites);
    card.appendChild(body);

    // drop targets: the whole card accepts sites (append) and folders (reorder)
    card.addEventListener('dragover', (e) => {
      if (!drag) return;
      e.preventDefault(); e.dataTransfer.dropEffect = 'move';
      if (drag.type === 'site') { card.classList.add('drop'); if (!e.target.closest('.site')) clearSiteMarks(); }
      if (drag.type === 'folder' && drag.folderId !== f.id) card.classList.add('drop');
    });
    card.addEventListener('dragleave', (e) => { if (!card.contains(e.relatedTarget)) card.classList.remove('drop'); });
    card.addEventListener('drop', (e) => {
      if (!drag) return; e.preventDefault();
      const st = O().FS;
      if (drag.type === 'folder' && drag.folderId !== f.id) O().setFolders(Fo.moveFolder(st, drag.folderId, st.folders.findIndex((x) => x.id === f.id)));
      else if (drag.type === 'site') {
        const target = e.target.closest('.site[data-idx]');
        const idx = target ? Number(target.dataset.idx) : undefined;
        let toIndex = idx;
        if (drag.folderId === f.id && idx !== undefined) { const from = f.sites.findIndex((x) => x.id === drag.siteId); if (from < idx) toIndex = idx - 1; }
        const next = Fo.moveSite(st, drag.folderId, drag.siteId, f.id, toIndex);
        if (next === st && drag.folderId !== f.id) toast('That site is already in ' + f.name);
        else { O().setFolders(next); if (drag.folderId !== f.id) toast('Moved to ' + f.name); }
      }
      drag = null; clearDrop();
    });
    return card;
  }
  function clearDrop() { document.querySelectorAll('.folder.drop').forEach((x) => x.classList.remove('drop')); clearSiteMarks(); }
  function clearSiteMarks() { document.querySelectorAll('.site.drop-before').forEach((x) => x.classList.remove('drop-before')); }

  function siteTile(f, site, i) {
    const s = O().S;
    const target = s.openIn === 'new' ? '_blank' : null;
    const a = h('a', { class: 'site', href: site.url, target, rel: target ? 'noopener' : null, title: site.title + '\n' + site.url, draggable: true, dataset: { idx: i } },
      siteIcon(site, s.favicons), h('span', { class: 'lbl' }, site.title), h('span', { class: 'host' }, Fo.hostOf(site.url)));
    a.addEventListener('click', (e) => {
      if (s.openIn === 'background' && !e.ctrlKey && !e.metaKey && !e.shiftKey && O().EXT) { e.preventDefault(); O().openUrl(site.url, 'background'); }
    });
    a.addEventListener('contextmenu', (e) => { e.preventDefault(); siteMenu(f, site, e.clientX, e.clientY); });
    a.addEventListener('dragstart', (e) => { drag = { type: 'site', folderId: f.id, siteId: site.id }; a.style.opacity = '.4'; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/uri-list', site.url); e.stopPropagation(); });
    a.addEventListener('dragend', () => { a.style.opacity = ''; drag = null; clearDrop(); });
    a.addEventListener('dragover', (e) => { if (drag && drag.type === 'site') { clearSiteMarks(); if (drag.siteId !== site.id) a.classList.add('drop-before'); } });
    return a;
  }

  // ---------------------------------------------------------------- actions
  function toggleCollapse(f) { O().setFolders(Fo.updateFolder(O().FS, f.id, { collapsed: !f.collapsed })); }
  async function openAll(f, how) {
    const urls = f.sites.map((x) => x.url);
    if (!urls.length) { toast('This folder is empty'); return; }
    if (!O().EXT) { urls.forEach((u) => window.open(u, '_blank')); return; }
    if (urls.length > 12 && !(await confirmBox(`Open ${urls.length} sites?`, 'That is a lot of tabs at once.', 'Open all'))) return;
    if (how === 'window') { chrome.windows.create({ url: urls, focused: true }); return; }
    const tabs = [];
    for (const u of urls) tabs.push(await chrome.tabs.create({ url: u, active: false }));
    if (how === 'group') {
      if (!(await O().ensurePermission('tabGroups', 'Opaline needs the tab groups permission to group tabs.'))) return;
      try {
        const gid = await chrome.tabs.group({ tabIds: tabs.map((t) => t.id) });
        const colors = { '#ef6f61': 'red', '#e8578f': 'pink', '#c86dd7': 'purple', '#5b8def': 'blue', '#2fb5d2': 'cyan', '#1fb89a': 'green', '#5cc96b': 'green', '#f2c94c': 'yellow', '#f29d4c': 'orange', '#6f7f95': 'grey' };
        await chrome.tabGroups.update(gid, { title: f.name, color: colors[f.color] || 'blue' });
      } catch (e) { toast('Could not create the tab group'); }
    }
    toast(`Opened ${urls.length} tabs`);
  }

  function folderMenu(f, anchor, x, y) {
    const r = anchor ? anchor.getBoundingClientRect() : { left: x, bottom: y };
    const st = O().FS;
    menu(r.left, r.bottom + 4, [
      { label: 'Add a site', icon: 'plus', onClick: () => addSiteDialog(f.id) },
      { label: 'Edit folder', icon: 'edit', onClick: () => folderDialog(f) },
      { sep: true },
      { label: 'Open all in tabs', icon: 'external', right: String(f.sites.length), onClick: () => openAll(f, 'tabs') },
      { label: 'Open all in a new window', icon: 'window', onClick: () => openAll(f, 'window') },
      { label: 'Open as a tab group', icon: 'layers', onClick: () => openAll(f, 'group') },
      { sep: true },
      { label: f.pinned ? 'Unpin' : 'Pin to the top', icon: 'pin', onClick: () => O().setFolders(Fo.updateFolder(st, f.id, { pinned: !f.pinned })) },
      { label: f.private ? 'Stop blurring' : 'Blur until hover', icon: 'eyeOff', onClick: () => O().setFolders(Fo.updateFolder(st, f.id, { private: !f.private })) },
      { label: f.collapsed ? 'Expand' : 'Collapse', icon: 'chevron', onClick: () => toggleCollapse(f) },
      { label: 'Sort A–Z', icon: 'sort', onClick: () => O().setFolders(Fo.sortSites(st, f.id, 'title'), 'Sorted ' + f.name) },
      { label: 'Sort by website', icon: 'sort', onClick: () => O().setFolders(Fo.sortSites(st, f.id, 'domain'), 'Sorted ' + f.name) },
      { label: 'Copy all links', icon: 'copy', onClick: () => navigator.clipboard.writeText(f.sites.map((x) => x.url).join('\n')).then(() => toast('Copied ' + f.sites.length + ' links')) },
      { label: 'Export folder', icon: 'download', onClick: () => download(f.name.replace(/[^\w-]+/g, '-') + '.opaline.json', Fo.exportJson({ folders: [f] })) },
      { sep: true },
      { label: 'Delete folder', icon: 'trash', danger: true, onClick: () => deleteFolder(f) }
    ]);
  }
  async function deleteFolder(f) {
    if (O().S.confirmDelete && f.sites.length && !(await confirmBox(`Delete “${f.name}”?`, `Its ${f.sites.length} sites will be removed too. You can undo right after.`))) return;
    O().setFolders(Fo.removeFolder(O().FS, f.id), `Deleted ${f.name}`);
  }
  function siteMenu(f, site, x, y) {
    const others = O().FS.folders.filter((o) => o.id !== f.id);
    menu(x, y, [
      { label: 'Open', icon: 'globe', onClick: () => O().openUrl(site.url, 'same') },
      { label: 'Open in a new tab', icon: 'external', onClick: () => O().openUrl(site.url, 'new') },
      { label: 'Open in a new window', icon: 'window', onClick: () => (O().EXT ? chrome.windows.create({ url: site.url }) : window.open(site.url)) },
      { label: 'Copy link', icon: 'copy', onClick: () => navigator.clipboard.writeText(site.url).then(() => toast('Link copied')) },
      { sep: true },
      { label: 'Edit', icon: 'edit', onClick: () => siteDialog(f, site) },
      ...(others.length ? [{ header: 'Move to' }, ...others.map((o) => ({ label: o.emoji + '  ' + o.name, onClick: () => { const next = Fo.moveSite(O().FS, f.id, site.id, o.id); if (next === O().FS) toast('Already in ' + o.name); else O().setFolders(next, 'Moved to ' + o.name); } }))] : []),
      { sep: true },
      { label: 'Remove', icon: 'trash', danger: true, onClick: () => O().setFolders(Fo.removeSite(O().FS, f.id, site.id), `Removed ${site.title}`) }
    ]);
  }

  // ---------------------------------------------------------------- dialogs
  /** New folder, respecting the Basic folder limit. */
  function newFolder() {
    const T = window.OpalTiers.TIERS; const P = O().premium;
    if (O().FS.folders.length >= T.folderLimit && P && !P.isPro()) { P.open('folders'); return; }
    folderDialog();
  }
  function folderDialog(existing) {
    const f = existing || { name: '', color: Fo.COLORS[O().FS.folders.length % Fo.COLORS.length], emoji: '📁' };
    let color = f.color; let emoji = f.emoji; let gradientTo = f.gradientTo || null;
    const name = h('input', { class: 'field', value: f.name, placeholder: 'e.g. Work, Reading, Data tools', maxLength: 60 });
    const preview = h('div', { class: 'fpreview' });
    const drawPreview = () => { clear(preview); preview.style.setProperty('--fc', color); preview.style.setProperty('--fc2', gradientTo || companion(color)); preview.append(h('div', { class: 'fbadge' }, emoji), h('b', null, name.value || 'Folder name')); };
    name.addEventListener('input', drawPreview);
    const sw = h('div', { class: 'swatches' });
    const drawSw = () => {
      clear(sw);
      Fo.COLORS.forEach((c) => sw.appendChild(h('button', { class: c === color ? 'on' : '', style: { background: `linear-gradient(135deg, ${c}, ${companion(c)})` }, title: c, onclick: () => { color = c; gradientTo = null; drawSw(); drawPreview(); } })));
      const custom = h('input', { type: 'color', value: color, title: 'Custom colour', style: { width: '30px', height: '30px', border: '0', padding: '0', background: 'none', cursor: 'pointer' } });
      custom.addEventListener('input', () => { color = custom.value; drawPreview(); });
      custom.addEventListener('change', drawSw);
      sw.appendChild(custom);
    };
    const em = h('div', { class: 'emojis' });
    const drawEm = () => { clear(em); Fo.EMOJIS.forEach((x) => em.appendChild(h('button', { class: x === emoji ? 'on' : '', onclick: () => { emoji = x; drawEm(); drawPreview(); } }, x))); };
    const ownEmoji = h('input', { class: 'field', placeholder: 'Or type any emoji', maxLength: 8, style: { marginTop: '6px' } });
    ownEmoji.addEventListener('input', () => { const v = ownEmoji.value.trim(); if (v) { emoji = [...v].slice(0, 2).join(''); drawEm(); drawPreview(); } });
    drawSw(); drawEm(); drawPreview();
    const err = h('div', { class: 'err' });
    const save = (close) => {
      const n = name.value.trim(); if (!n) { err.textContent = 'Give the folder a name.'; return; }
      if (existing) O().setFolders(Fo.updateFolder(O().FS, f.id, { name: n, color, emoji, gradientTo }));
      else { const r = Fo.addFolder(O().FS, { name: n, color, emoji }); O().setFolders(r.state); toast('Created ' + n); }
      close();
    };
    const m = modal(existing ? 'Edit folder' : 'New folder', h('div', null, preview, h('label', null, 'Name'), name, h('label', null, 'Colour'), sw, h('label', null, 'Icon'), em, ownEmoji, err),
      { onEnter: () => save(m.close), buttons: [{ label: 'Cancel', onClick: (c) => c() }, { label: existing ? 'Save' : 'Create folder', primary: true, onClick: save }] });
  }

  function addSiteDialog(folderId, prefill = {}) {
    const st = O().FS;
    if (!st.folders.length) { const r = Fo.addFolder(st, { name: 'Favourites', emoji: '⭐' }); O().setFolders(r.state); folderId = r.folder.id; }
    const folders = Fo.ordered(O().FS);
    const url = h('input', { class: 'field', placeholder: 'example.com', value: prefill.url || '' });
    const title = h('input', { class: 'field', placeholder: 'Name (optional)', value: prefill.title || '', maxLength: 80 });
    const sel = h('select', { class: 'field' }, folders.map((f) => h('option', { value: f.id, selected: f.id === (folderId || folders[0].id) }, f.emoji + '  ' + f.name)));
    const err = h('div', { class: 'err' });
    url.addEventListener('blur', () => { const u = Fo.normalizeUrl(url.value); if (u && !title.value) title.placeholder = Fo.titleFromUrl(u); const d = u && Fo.findDuplicate(O().FS, u); err.textContent = d ? `Note: already saved in ${d.folder.name}.` : ''; });
    const save = (close) => {
      const r = Fo.addSite(O().FS, sel.value, { url: url.value, title: title.value });
      if (r.error) { err.textContent = r.error; return; }
      O().setFolders(r.state); toast('Added ' + r.site.title); close();
    };
    const m = modal('Add a site', h('div', null, h('label', null, 'Web address'), url, h('label', null, 'Name'), title, h('label', null, 'Folder'), sel, err),
      { onEnter: () => save(m.close), buttons: [{ label: 'Cancel', onClick: (c) => c() }, { label: 'Add site', primary: true, onClick: save }] });
  }

  function siteDialog(f, site) {
    const url = h('input', { class: 'field', value: site.url });
    const title = h('input', { class: 'field', value: site.title, maxLength: 80 });
    let color = site.color || null;
    const sw = h('div', { class: 'swatches' });
    const drawSw = () => { clear(sw); sw.appendChild(h('button', { class: color ? '' : 'on', title: 'Website icon', style: { background: 'var(--hover)' }, onclick: () => { color = null; drawSw(); } }, '🌐')); Fo.COLORS.slice(0, 12).forEach((c) => sw.appendChild(h('button', { class: c === color ? 'on' : '', style: { background: c }, onclick: () => { color = c; drawSw(); } }))); };
    drawSw();
    const err = h('div', { class: 'err' });
    const save = (close) => { const r = Fo.updateSite(O().FS, f.id, site.id, { url: url.value, title: title.value, color }); if (r.error) { err.textContent = r.error; return; } O().setFolders(r.state); close(); };
    const m = modal('Edit site', h('div', null, h('label', null, 'Web address'), url, h('label', null, 'Name'), title, h('label', null, 'Icon'), h('div', { class: 'sub', style: { margin: '0 0 6px' } }, 'Keep the website icon, or use a coloured monogram.'), sw, err),
      { onEnter: () => save(m.close), buttons: [{ label: 'Cancel', onClick: (c) => c() }, { label: 'Save', primary: true, onClick: save }] });
  }

  window.OpalFoldersUI = { render, addSiteDialog, folderDialog, newFolder, openAll };
})();
