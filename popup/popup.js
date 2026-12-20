/* Opaline - toolbar popup: add the current page (or every open tab) to a colourful folder. */
(function () {
  'use strict';
  const Fo = window.OpalFolders; const store = window.OpalStore.createStore(chrome);
  const app = document.getElementById('app');
  const h = (tag, props, ...kids) => { const el = document.createElement(tag); Object.entries(props || {}).forEach(([k, v]) => { if (v === null || v === undefined || v === false) return; if (k === 'class') el.className = v; else if (k === 'style') Object.entries(v).forEach(([p, x]) => el.style.setProperty(p, x)); else if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else el[k] = v; }); kids.flat().forEach((c) => c !== null && c !== undefined && el.append(c)); return el; };
  let state; let settings; let tab; let chosen; let msg = ''; let msgKind = ''; let pro = false;

  async function init() {
    const data = await chrome.storage.local.get(['folders', 'settings', 'premium.v1']);
    pro = !!(window.PremiumCore && window.PremiumCore.status((data['premium.v1'] || {}).record, Date.now()).pro);
    state = data.folders && Array.isArray(data.folders.folders) ? data.folders : Fo.starter();
    settings = data.settings || {};
    const dark = settings.mode === 'dark' || (settings.mode !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.classList.toggle('dark', dark);
    if (settings.accent) document.documentElement.style.setProperty('--accent', settings.accent);
    [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const last = (await chrome.storage.local.get('popupLast')).popupLast;
    chosen = state.folders.some((f) => f.id === last) ? last : (state.folders[0] || {}).id;
    render();
  }
  async function save(next, text) {
    state = next;
    await chrome.storage.local.set({ folders: state, popupLast: chosen });
    if (settings.syncEnabled) await store.save('folders', state, true, 0);
    msg = text; msgKind = 'ok'; render();
  }
  function fav(url) { return chrome.runtime.getURL(`/_favicon/?pageUrl=${encodeURIComponent(url)}&size=32`); }

  function render() {
    app.textContent = '';
    const url = tab && tab.url; const usable = !!Fo.normalizeUrl(url) && !/^(chrome|edge|about|chrome-extension|extension):/i.test(url || '');
    const title = h('input', { value: (tab && tab.title) || '', maxLength: 80, placeholder: 'Name' });
    const dup = usable && Fo.findDuplicate(state, url);
    const list = h('div', { class: 'folders' }, Fo.ordered(state).map((f) => h('button', { class: 'f' + (f.id === chosen ? ' on' : ''), style: { '--fc': f.color }, onclick: () => { chosen = f.id; msg = ''; render(); } },
      h('span', { class: 'b' }, f.emoji), h('span', null, f.name, f.sites.some((s) => s.url.replace(/\/$/, '') === (Fo.normalizeUrl(url) || '').replace(/\/$/, '')) ? h('div', { class: 'has' }, 'already here') : null))));
    const newName = h('input', { placeholder: 'New folder name', maxLength: 60 });
    const create = () => { const n = newName.value.trim(); if (!n) return;
      const limit = window.OpalTiers.TIERS.folderLimit;
      if (!pro && state.folders.length >= limit) { msg = `Basic includes ${limit} folders. Open a new tab and choose ✦ Premium for unlimited folders.`; msgKind = 'err'; render(); return; }
      const r = Fo.addFolder(state, { name: n }); chosen = r.folder.id; save(r.state, 'Created ' + n); };
    newName.addEventListener('keydown', (e) => { if (e.key === 'Enter') create(); });
    const add = h('button', { class: 'btn primary', disabled: !usable || !chosen, onclick: () => {
      const r = Fo.addSite(state, chosen, { url, title: title.value });
      if (r.error) { msg = r.error; msgKind = 'err'; render(); return; }
      const f = state.folders.find((x) => x.id === chosen);
      save(r.state, `Added to ${f.emoji} ${f.name}`);
    } }, usable ? 'Add to folder' : 'This page cannot be saved');
    app.append(h('div', { class: 'wrap' },
      h('div', { class: 'top' }, h('img', { src: '../icons/icon32.png', alt: '' }), h('b', null, 'Opaline'), h('a', { onclick: () => { chrome.tabs.create({}); window.close(); } }, 'Open new tab ↗')),
      h('div', { class: 'page' }, h('div', { class: 'ico' }, usable ? h('img', { src: fav(url), alt: '' }) : '🌐'), h('div', { class: 'meta' }, title, h('div', { class: 'u', title: url || '' }, url || ''))),
      h('h4', null, dup ? `Saved in ${dup.folder.name} · choose another folder` : 'Choose a folder'), list,
      h('div', { class: 'newf' }, newName, h('button', { class: 'btn', onclick: create }, '+ Folder')),
      add,
      h('div', { class: 'foot' }, h('button', { class: 'btn', onclick: saveAllTabs, title: 'Save every tab in this window as a new folder' }, 'Save all tabs'), h('button', { class: 'btn', onclick: () => { chrome.tabs.create({}); window.close(); } }, 'Manage folders')),
      h('div', { class: 'msg ' + msgKind }, msg)));
  }
  async function saveAllTabs() {
    const ok = await chrome.permissions.request({ permissions: ['tabs'] }).catch(() => false);
    if (!ok) { msg = 'Permission to read tabs was not granted.'; msgKind = 'err'; render(); return; }
    const tabs = await chrome.tabs.query({ currentWindow: true });
    const r = Fo.fromTabs(state, tabs);
    chosen = r.folder.id;
    save(r.state, `Saved ${r.folder.sites.length} tabs to “${r.folder.name}”`);
  }
  init();
})();
