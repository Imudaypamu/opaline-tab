/* Opaline - search bar: browser-default search, engine switcher, shortcuts, instant answers, site suggestions. */
(function () {
  'use strict';
  const { h, clear, icon, menu, toast, siteIcon } = window.OUI;
  const Sc = window.OpalSchema; const Q = window.OpalSearch; const Fo = window.OpalFolders;

  let engine = null; // per-session override from the switcher

  function go(result, newTab) {
    const Opal = window.Opal; const s = Opal.S;
    const nt = newTab || s.searchNewTab;
    if (result.kind === 'url' || result.kind === 'bang') { Opal.openUrl(result.url, nt ? 'new' : 'same'); return; }
    if (result.kind === 'calc' || result.kind === 'convert') { navigator.clipboard.writeText(String(result.kind === 'calc' ? result.text.replace(/,/g, '') : result.text)).then(() => toast('Copied ' + result.text)); return; }
    if (result.kind !== 'search') return;
    if (s.searchHistory) Opal.setWidgets({ recent: [result.query, ...(Opal.W.recent || []).filter((x) => x !== result.query)].slice(0, 8) }, false);
    const provider = engine || s.searchProvider;
    const p = Sc.PROVIDERS[provider];
    if (p && p.url) { Opal.openUrl(Q.fill(p.url, result.query), nt ? 'new' : 'same'); return; }
    // Browser default engine (required by store policy): chrome.search respects the user's settings.
    if (Opal.EXT && chrome.search && chrome.search.query) chrome.search.query({ text: result.query, disposition: nt ? 'NEW_TAB' : 'CURRENT_TAB' });
    else Opal.openUrl(Q.fill(Sc.PROVIDERS.google.url, result.query), nt ? 'new' : 'same');
  }

  function render(container) {
    const Opal = window.Opal; const s = Opal.S;
    const wrap = h('div', { class: 'search-wrap' });
    const input = h('input', { type: 'text', placeholder: placeholder(), 'aria-label': 'Search or type a web address', autocomplete: 'off', spellcheck: false });
    const engineBtn = s.providerChips ? h('button', { class: 'engine', title: 'Choose search engine', onclick: (e) => {
      const r = e.currentTarget.getBoundingClientRect();
      menu(r.left, r.bottom + 6, [{ header: 'Search with' }, ...Object.entries(Sc.PROVIDERS).map(([id, p]) => ({ label: p.label, on: (engine || s.searchProvider) === id, onClick: () => { engine = id; engineBtn.firstChild.textContent = p.label; input.placeholder = placeholder(); input.focus(); } })),
        { sep: true }, { label: 'Make this my default…', icon: 'settings', onClick: () => Opal.openSettings('searchProvider') }]);
    } }, h('span', null, Sc.PROVIDERS[engine || s.searchProvider].label), icon('chevron')) : h('span', { style: { width: '10px' } });
    const bar = h('div', { class: 'search glass ' + s.searchStyle }, engineBtn, input, h('span', { class: 'kbd', title: 'Press / anywhere to search' }, '/'));
    const panel = h('div', { class: 'suggest glass', hidden: true, role: 'listbox' });
    wrap.append(bar, panel);
    container.appendChild(wrap);

    let rows = []; let sel = -1;
    function update() {
      const q = input.value; clear(panel); rows = []; sel = -1;
      const r = Q.parse(q, { bangs: s.bangs, calculator: s.calculator, conversions: s.conversions });
      if (r.kind === 'calc' || r.kind === 'convert') panel.appendChild(h('div', { class: 'answer' }, h('small', null, r.kind === 'calc' ? '= Result · Enter to copy' : 'Conversion · Enter to copy'), r.text));
      if (q.trim() === '?' && s.bangs) {
        panel.appendChild(h('div', { class: 'head' }, 'Search shortcuts'));
        Object.entries(Q.BANGS).forEach(([k, [name]]) => addRow(h('span', { class: 'kbd' }, '!' + k), name, '', () => { input.value = '!' + k + ' '; input.focus(); update(); }));
      } else if (r.kind === 'bang') addRow(icon('external'), 'Open ' + r.name, r.url.replace(/^https?:\/\//, '').slice(0, 48), () => go(r));
      else if (r.kind === 'url') addRow(icon('globe'), 'Go to ' + r.url.replace(/^https?:\/\//, ''), '', () => go(r));
      if (q.trim() && s.siteSuggestions) {
        const hits = Fo.search(Opal.FS, q.trim(), 6);
        if (hits.length) panel.appendChild(h('div', { class: 'head' }, 'Your sites'));
        hits.forEach(({ site, folder }) => addRow(siteIcon(site, Opal.S.favicons), site.title, folder.emoji + ' ' + folder.name, (nt) => Opal.openUrl(site.url, nt ? 'new' : undefined)));
      }
      if (r.kind === 'search') addRow(icon('search'), r.query, 'Search ' + Sc.PROVIDERS[engine || s.searchProvider].label, (nt) => go(r, nt), true);
      if (!q.trim() && s.searchHistory && (Opal.W.recent || []).length) {
        panel.appendChild(h('div', { class: 'head' }, 'Recent searches'));
        Opal.W.recent.forEach((x) => addRow(icon('reset'), x, '', () => go({ kind: 'search', query: x })));
      }
      panel.hidden = !panel.children.length;
      if (rows.length) { sel = rows.findIndex((x) => x.primary); if (sel < 0) sel = 0; mark(); }
    }
    function addRow(ic, title, sub, run, primary) {
      const el = h('div', { class: 'row', role: 'option', onmousedown: (e) => { e.preventDefault(); run(e.ctrlKey || e.metaKey || e.button === 1); } },
        ic instanceof Node ? (ic.tagName === 'svg' ? h('span', { class: 'mono', style: { display: 'grid', placeItems: 'center', color: 'var(--ink-2)' } }, ic) : ic) : null,
        h('span', { class: 't' }, title), sub ? h('span', { class: 's' }, sub) : null);
      el.querySelectorAll('.ico').forEach((x) => { x.style.width = '22px'; x.style.height = '22px'; x.style.borderRadius = '6px'; });
      rows.push({ el, run, primary }); panel.appendChild(el);
    }
    function mark() { rows.forEach((r, i) => r.el.classList.toggle('on', i === sel)); if (rows[sel]) rows[sel].el.scrollIntoView({ block: 'nearest' }); }
    input.addEventListener('input', update);
    input.addEventListener('focus', update);
    input.addEventListener('blur', () => setTimeout(() => { panel.hidden = true; }, 120));
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' && rows.length) { e.preventDefault(); sel = (sel + 1) % rows.length; mark(); }
      else if (e.key === 'ArrowUp' && rows.length) { e.preventDefault(); sel = (sel - 1 + rows.length) % rows.length; mark(); }
      else if (e.key === 'Escape') { if (input.value) { input.value = ''; update(); } else input.blur(); }
      else if (e.key === 'Enter') {
        e.preventDefault();
        const r = Q.parse(input.value, { bangs: s.bangs, calculator: s.calculator, conversions: s.conversions });
        if ((r.kind === 'calc' || r.kind === 'convert') || !rows[sel]) { go(r, e.ctrlKey || e.metaKey); return; }
        rows[sel].run(e.ctrlKey || e.metaKey);
      }
    });
    function placeholder() { return 'Search ' + Sc.PROVIDERS[engine || s.searchProvider].label.replace('Browser default', 'the web') + ' or type a URL'; }
  }

  window.OpalSearchUI = { render, go };
})();
