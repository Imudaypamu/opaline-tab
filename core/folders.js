/*
 * Opaline - favourite folders model. Pure functions over { folders: [...] }; every operation returns a
 * new state so the UI can keep an undo snapshot.
 */
(function (root) {
  'use strict';

  /** 16 curated folder colours; a folder may also use any custom hex. */
  const COLORS = ['#7c6cf0', '#5b8def', '#2fb5d2', '#1fb89a', '#5cc96b', '#a8c94a', '#f2c94c', '#f29d4c', '#ef6f61', '#e8578f', '#c86dd7', '#8f7cf7', '#6f7f95', '#b08968', '#3d4a63', '#f5f5f7'];
  /** Gradient pairs used when the folder colour style is "gradient". */
  const EMOJIS = ['📁', '⭐', '💼', '🏠', '🎓', '🛠️', '📊', '☁️', '🐍', '⚡', '🎨', '🎵', '🎬', '📰', '🛒', '✈️', '💡', '🔒', '🧪', '📚', '💬', '🗂️', '🚀', '🧭', '❤️', '🌿', '🔥', '🎮', '🏦', '📷', '🧠', '🗓️'];

  let counter = 0;
  const uid = (p) => p + Date.now().toString(36) + (counter++).toString(36) + Math.random().toString(36).slice(2, 6);
  const clone = (x) => JSON.parse(JSON.stringify(x));

  /** Accepts "github.com", "http://x", "localhost:3000"; returns a canonical URL or null. */
  function normalizeUrl(input) {
    let s = String(input || '').trim();
    if (!s) return null;
    if (/^(javascript|data|vbscript):/i.test(s)) return null;
    if (/^(localhost|\d{1,3}(\.\d{1,3}){3})(:\d+)?(\/|$)/i.test(s)) s = 'http://' + s;
    else if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(s) && !/^(about|chrome|edge|file):/i.test(s)) {
      if (/^[^\s/:]+\.[^\s/:]{2,}(\/|:\d|$)/.test(s)) s = 'https://' + s;
      else return null;
    }
    try {
      const u = new URL(s);
      if (!/^(https?|ftp|file|chrome|edge|about):$/.test(u.protocol)) return null;
      return u.href;
    } catch (e) { return null; }
  }
  function hostOf(url) { try { return new URL(url).hostname.replace(/^www\./, ''); } catch (e) { return ''; } }
  /** "docs.github.com" -> "Docs GitHub"-ish readable title. */
  function titleFromUrl(url) {
    const host = hostOf(url);
    if (!host) return url;
    if (/^(localhost|\d+\.\d+\.\d+\.\d+)$/.test(host)) return host;
    const parts = host.split('.');
    const twoPartTld = parts.length >= 3 && /^(co|com|org|net|gov|ac|edu)$/.test(parts[parts.length - 2]) && parts[parts.length - 1].length === 2;
    const coreIdx = parts.length - (twoPartTld ? 3 : 2);
    const core = parts[Math.max(0, coreIdx)];
    const sub = coreIdx > 0 && !/^(www|m|app|en)$/.test(parts[0]) ? parts[0] : '';
    const cap = (w) => w.charAt(0).toUpperCase() + w.slice(1);
    return cap(core) + (sub ? ' ' + cap(sub) : '');
  }
  /** Stable pleasant colour for monogram tiles. */
  function colorFor(text) {
    let hsh = 0; for (const ch of String(text)) hsh = (hsh * 31 + ch.charCodeAt(0)) >>> 0;
    return COLORS[hsh % 12];
  }
  function initials(title) {
    const w = String(title || '?').replace(/[^\p{L}\p{N} ]/gu, ' ').trim().split(/\s+/).filter(Boolean);
    return ((w[0] || '?').charAt(0) + (w.length > 1 ? w[1].charAt(0) : '')).toUpperCase();
  }

  function empty() { return { folders: [], updatedAt: 0 }; }
  function touch(st) { st.updatedAt = Date.now(); return st; }

  function addFolder(state, props = {}) {
    const st = clone(state);
    const f = { id: uid('f'), name: String(props.name || 'New folder').slice(0, 60), color: props.color || COLORS[st.folders.length % COLORS.length], emoji: props.emoji || '📁', collapsed: false, pinned: false, private: false, sites: [] };
    if (props.sites) f.sites = props.sites.map((x) => ({ id: uid('s'), url: x.url, title: x.title || titleFromUrl(x.url) }));
    st.folders.push(f);
    return { state: touch(st), folder: f };
  }
  function updateFolder(state, id, patch) {
    const st = clone(state); const f = st.folders.find((x) => x.id === id); if (!f) return state;
    ['name', 'color', 'emoji', 'collapsed', 'pinned', 'private', 'gradientTo'].forEach((k) => { if (k in patch) f[k] = k === 'name' ? String(patch[k]).slice(0, 60) : patch[k]; });
    return touch(st);
  }
  function removeFolder(state, id) { const st = clone(state); st.folders = st.folders.filter((x) => x.id !== id); return touch(st); }
  function moveFolder(state, id, toIndex) {
    const st = clone(state); const i = st.folders.findIndex((x) => x.id === id); if (i < 0) return state;
    const [f] = st.folders.splice(i, 1); st.folders.splice(Math.max(0, Math.min(st.folders.length, toIndex)), 0, f);
    return touch(st);
  }
  /** Pinned folders first, keeping their relative order. */
  function ordered(state) { return [...state.folders.filter((f) => f.pinned), ...state.folders.filter((f) => !f.pinned)]; }

  function findDuplicate(state, url) {
    const key = normalizeUrl(url); if (!key) return null;
    const k = key.replace(/\/$/, '');
    for (const f of state.folders) for (const s of f.sites) if (s.url.replace(/\/$/, '') === k) return { folder: f, site: s };
    return null;
  }
  function addSite(state, folderId, props) {
    const url = normalizeUrl(props.url);
    if (!url) return { state, error: 'Please enter a valid web address.' };
    const st = clone(state); const f = st.folders.find((x) => x.id === folderId);
    if (!f) return { state, error: 'Folder not found.' };
    if (f.sites.some((s) => s.url.replace(/\/$/, '') === url.replace(/\/$/, ''))) return { state, error: `Already in ${f.name}.` };
    const site = { id: uid('s'), url, title: String(props.title || '').trim().slice(0, 80) || titleFromUrl(url) };
    if (props.color) site.color = props.color;
    if (Number.isInteger(props.index)) f.sites.splice(props.index, 0, site); else f.sites.push(site);
    return { state: touch(st), site };
  }
  function updateSite(state, folderId, siteId, patch) {
    const st = clone(state); const f = st.folders.find((x) => x.id === folderId); const s = f && f.sites.find((x) => x.id === siteId);
    if (!s) return { state, error: 'Site not found.' };
    if ('url' in patch) { const u = normalizeUrl(patch.url); if (!u) return { state, error: 'Please enter a valid web address.' }; s.url = u; }
    if ('title' in patch) s.title = String(patch.title).trim().slice(0, 80) || titleFromUrl(s.url);
    if ('color' in patch) { if (patch.color) s.color = patch.color; else delete s.color; }
    return { state: touch(st) };
  }
  function removeSite(state, folderId, siteId) {
    const st = clone(state); const f = st.folders.find((x) => x.id === folderId); if (!f) return state;
    f.sites = f.sites.filter((x) => x.id !== siteId); return touch(st);
  }
  /** Move a site within or between folders. */
  function moveSite(state, fromId, siteId, toId, toIndex) {
    const st = clone(state); const from = st.folders.find((x) => x.id === fromId); const to = st.folders.find((x) => x.id === toId);
    if (!from || !to) return state;
    const i = from.sites.findIndex((x) => x.id === siteId); if (i < 0) return state;
    const [s] = from.sites.splice(i, 1);
    if (from !== to && to.sites.some((x) => x.url === s.url)) { from.sites.splice(i, 0, s); return state; }
    const idx = toIndex === undefined || toIndex === null ? to.sites.length : Math.max(0, Math.min(to.sites.length, toIndex));
    to.sites.splice(idx, 0, s);
    return touch(st);
  }
  function sortSites(state, folderId, by) {
    const st = clone(state); const f = st.folders.find((x) => x.id === folderId); if (!f) return state;
    f.sites.sort(by === 'domain' ? (a, b) => hostOf(a.url).localeCompare(hostOf(b.url)) : (a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: 'base' }));
    return touch(st);
  }

  /** Search titles and URLs across folders; best matches first. */
  function search(state, query, limit = 8) {
    const q = String(query || '').toLowerCase().trim(); if (!q) return [];
    const out = [];
    state.folders.forEach((f) => f.sites.forEach((s) => {
      const t = s.title.toLowerCase(); const h = hostOf(s.url).toLowerCase();
      let score = 0;
      if (t.startsWith(q) || h.startsWith(q)) score = 3; else if (t.split(/\W+/).some((w) => w.startsWith(q))) score = 2; else if (t.includes(q) || s.url.toLowerCase().includes(q)) score = 1;
      if (score) out.push({ score, folder: f, site: s });
    }));
    return out.sort((a, b) => b.score - a.score || a.site.title.length - b.site.title.length).slice(0, limit);
  }
  /** Filter folders and their sites for the folder filter box. */
  function filter(state, query) {
    const q = String(query || '').toLowerCase().trim();
    if (!q) return state.folders;
    return state.folders.map((f) => (f.name.toLowerCase().includes(q) ? f : Object.assign({}, f, { sites: f.sites.filter((s) => (s.title + ' ' + s.url).toLowerCase().includes(q)) })))
      .filter((f) => f.sites.length || f.name.toLowerCase().includes(q));
  }

  // ---------------------------------------------------------------- import / export
  function exportJson(state) { return JSON.stringify({ app: 'opaline', version: 1, exportedAt: new Date().toISOString(), folders: state.folders }, null, 2); }
  /** Accepts an Opaline export (or a bare folders array); mode "merge" appends and de-duplicates. */
  function importJson(state, text, mode = 'merge') {
    let data; try { data = JSON.parse(text); } catch (e) { return { state, error: 'That file is not valid JSON.' }; }
    const list = Array.isArray(data) ? data : data && Array.isArray(data.folders) ? data.folders : null;
    if (!list) return { state, error: 'No folders found in that file.' };
    let st = mode === 'replace' ? empty() : clone(state);
    let folders = 0; let sites = 0;
    list.forEach((f) => {
      if (!f || typeof f !== 'object') return;
      const existing = mode === 'merge' && st.folders.find((x) => x.name.toLowerCase() === String(f.name || '').toLowerCase());
      let target = existing;
      if (!target) { const r = addFolder(st, { name: f.name || 'Imported', color: /^#[0-9a-f]{6}$/i.test(f.color) ? f.color : undefined, emoji: typeof f.emoji === 'string' ? f.emoji.slice(0, 8) : undefined }); st = r.state; target = r.folder; folders++; }
      (Array.isArray(f.sites) ? f.sites : []).forEach((s) => { const r = addSite(st, target.id, { url: s && s.url, title: s && s.title }); if (!r.error) { st = r.state; sites++; } });
    });
    return { state: touch(st), folders, sites };
  }
  /** Turns a chrome.bookmarks subtree into folders: each bookmark folder with links becomes a folder. */
  function fromBookmarks(state, node, limitFolders = 30) {
    let st = clone(state); let folders = 0; let sites = 0;
    const walk = (n, path) => {
      if (folders >= limitFolders || !n.children) return;
      const links = n.children.filter((c) => c.url && normalizeUrl(c.url));
      if (links.length) {
        const r = addFolder(st, { name: n.title || path || 'Bookmarks', emoji: '🔖' }); st = r.state; folders++;
        links.slice(0, 60).forEach((c) => { const x = addSite(st, r.folder.id, { url: c.url, title: c.title }); if (!x.error) { st = x.state; sites++; } });
      }
      n.children.filter((c) => c.children).forEach((c) => walk(c, c.title));
    };
    walk(node, node.title);
    return { state: st, folders, sites };
  }
  function fromTabs(state, tabs, name) {
    const usable = tabs.filter((t) => normalizeUrl(t.url) && !/^(chrome|edge|about|chrome-extension|extension):/i.test(t.url));
    let { state: st, folder } = addFolder(state, { name: name || 'Saved tabs ' + new Date().toLocaleDateString(), emoji: '🗂️' });
    usable.forEach((t) => { const r = addSite(st, folder.id, { url: t.url, title: t.title }); if (!r.error) st = r.state; });
    return { state: st, folder: st.folders.find((f) => f.id === folder.id) };
  }

  /** The starter folders shown on first run. */
  function starter() {
    let st = empty();
    const add = (name, emoji, color, sites) => { st = addFolder(st, { name, emoji, color, sites: sites.map(([url, title]) => ({ url, title })) }).state; };
    add('Daily', '☀️', '#f29d4c', [['https://mail.google.com', 'Gmail'], ['https://calendar.google.com', 'Calendar'], ['https://www.youtube.com', 'YouTube'], ['https://news.ycombinator.com', 'Hacker News'], ['https://www.reddit.com', 'Reddit'], ['https://www.linkedin.com', 'LinkedIn']]);
    add('Work', '💼', '#5b8def', [['https://github.com', 'GitHub'], ['https://console.aws.amazon.com', 'AWS Console'], ['https://stackoverflow.com', 'Stack Overflow'], ['https://outlook.office.com', 'Outlook'], ['https://teams.microsoft.com', 'Teams'], ['https://drive.google.com', 'Drive']]);
    add('Learn', '🎓', '#1fb89a', [['https://developer.mozilla.org', 'MDN'], ['https://spark.apache.org/docs/latest/', 'Spark docs'], ['https://docs.python.org/3/', 'Python docs'], ['https://en.wikipedia.org', 'Wikipedia'], ['https://www.coursera.org', 'Coursera']]);
    add('Inspiration', '🎨', '#e8578f', [['https://dribbble.com', 'Dribbble'], ['https://www.behance.net', 'Behance'], ['https://www.figma.com', 'Figma'], ['https://unsplash.com', 'Unsplash']]);
    return st;
  }

  const api = { COLORS, EMOJIS, normalizeUrl, hostOf, titleFromUrl, colorFor, initials, empty, addFolder, updateFolder, removeFolder, moveFolder, ordered, findDuplicate, addSite, updateSite, removeSite, moveSite, sortSites, search, filter, exportJson, importJson, fromBookmarks, fromTabs, starter };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.OpalFolders = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
