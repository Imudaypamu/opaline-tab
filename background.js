/* Opaline - service worker: right-click "Add to Opaline" menu with one entry per folder. */
'use strict';
importScripts('core/folders.js', 'core/store.js');
const Fo = self.OpalFolders;
const store = self.OpalStore.createStore(chrome);

async function getState() {
  const { folders } = await chrome.storage.local.get('folders');
  return folders && Array.isArray(folders.folders) ? folders : null;
}
let building = Promise.resolve();
function rebuildMenus() {
  building = building.then(async () => {
    await chrome.contextMenus.removeAll();
    const st = await getState();
    chrome.contextMenus.create({ id: 'opaline', title: 'Add to Opaline', contexts: ['page', 'link'] });
    (st ? Fo.ordered(st) : []).slice(0, 30).forEach((f) => chrome.contextMenus.create({ id: 'f:' + f.id, parentId: 'opaline', title: `${f.emoji}  ${f.name}`, contexts: ['page', 'link'] }));
    chrome.contextMenus.create({ id: 'sep', parentId: 'opaline', type: 'separator', contexts: ['page', 'link'] });
    chrome.contextMenus.create({ id: 'new', parentId: 'opaline', title: 'New folder “Inbox”', contexts: ['page', 'link'] });
  }).catch(() => {});
  return building;
}
chrome.runtime.onInstalled.addListener(async () => {
  if (!(await getState())) await chrome.storage.local.set({ folders: Fo.starter() });
  rebuildMenus();
});
chrome.runtime.onStartup.addListener(rebuildMenus);
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local' || !changes.folders) return;
  const a = changes.folders.oldValue; const b = changes.folders.newValue;
  const sig = (s) => (s && s.folders ? s.folders.map((f) => f.id + f.name + f.emoji + f.pinned).join('|') : '');
  if (sig(a) !== sig(b)) rebuildMenus();
});
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  const url = info.linkUrl || info.pageUrl;
  const title = info.linkUrl ? (info.selectionText || '') : (tab && tab.title) || '';
  let st = (await getState()) || Fo.empty();
  let folderId = String(info.menuItemId).startsWith('f:') ? String(info.menuItemId).slice(2) : null;
  if (info.menuItemId === 'new') {
    const inbox = st.folders.find((f) => f.name === 'Inbox');
    if (inbox) folderId = inbox.id; else { const r = Fo.addFolder(st, { name: 'Inbox', emoji: '📥', color: '#2fb5d2' }); st = r.state; folderId = r.folder.id; }
  }
  if (!folderId) return;
  const r = Fo.addSite(st, folderId, { url, title });
  const f = st.folders.find((x) => x.id === folderId);
  if (r.error) { flash(tab, '!', '#e5484d'); return; }
  await chrome.storage.local.set({ folders: r.state });
  const { settings } = await chrome.storage.local.get('settings');
  if (settings && settings.syncEnabled) store.save('folders', r.state, true, 0);
  flash(tab, '✓', f ? f.color : '#1f9d55');
});
function flash(tab, text, color) {
  if (!tab) return;
  chrome.action.setBadgeBackgroundColor({ color, tabId: tab.id });
  chrome.action.setBadgeText({ text, tabId: tab.id });
  setTimeout(() => chrome.action.setBadgeText({ text: '', tabId: tab.id }), 2500);
}
