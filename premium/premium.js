/*
 * Basic / Premium for a browser extension (Manifest V3). Needs license-core.js loaded first.
 *
 *   const premium = Premium.create(TIERS);      // TIERS = { id, name, basic:[], premium:[{id,label,detail}], author, source }
 *   await premium.ready;                         // loads the saved plan
 *   premium.isPro();  premium.gate('featureId'); // gate() opens the plans dialog and returns false on Basic
 *   premium.open();                              // plans dialog (compare, buy, enter key)
 *
 * The licence server is only contacted when the user activates a key or once a week after that.
 * Host access to the two licence APIs is an optional permission, requested when the user clicks Activate.
 * Product IDs come from premium.config.js (window.PREMIUM_CONFIG), generated from _tooling/premium.json.
 */
(function () {
  'use strict';
  const Core = window.PremiumCore;
  const CFG = window.PREMIUM_CONFIG || {};
  const HAS_CHROME = !!(window.chrome && chrome.storage && chrome.storage.local);
  const KEY = 'premium.v1';

  const mem = {};
  const area = {
    get: async (k) => (HAS_CHROME ? (await chrome.storage.local.get(k))[k] : mem[k]),
    set: async (k, v) => { if (HAS_CHROME) await chrome.storage.local.set({ [k]: v }); else mem[k] = v; },
    remove: async (k) => { if (HAS_CHROME) await chrome.storage.local.remove(k); else delete mem[k]; }
  };
  const fetchFn = (...a) => fetch(...a);
  const origins = { origins: Core.HOSTS };
  async function hostAccess(request) {
    if (!HAS_CHROME || !chrome.permissions) return true;
    if (await chrome.permissions.contains(origins)) return true;
    return request ? chrome.permissions.request(origins) : false;
  }

  const CSS = `
  .pm-wrap{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;padding:18px;background:rgba(8,8,14,.45);backdrop-filter:blur(6px);animation:pmf .2s both;font:14px/1.45 system-ui,"Segoe UI",sans-serif;color:#1b1a22}
  @keyframes pmf{from{opacity:0}}
  .pm{width:min(860px,100%);max-height:calc(100vh - 36px);overflow:auto;border-radius:22px;background:#fbfaf7;box-shadow:0 40px 120px -30px rgba(0,0,0,.6);animation:pmp .3s cubic-bezier(.2,.7,.2,1) both}
  @media (prefers-color-scheme:dark){.pm{background:#15141b;color:#efedf5}.pm .card{background:#1d1c25;border-color:rgba(255,255,255,.08)}.pm input{background:#111018!important;color:#efedf5!important;border-color:rgba(255,255,255,.12)!important}.pm .muted{color:#a19fae}.pm .alt{background:#24232d!important;color:#efedf5!important;border-color:rgba(255,255,255,.1)!important}}
  @keyframes pmp{from{transform:translateY(10px) scale(.98);opacity:0}}
  .pm .hero{padding:28px 30px 24px;color:#fff;border-radius:22px 22px 0 0;background:radial-gradient(120% 160% at 0% 0%,#c6a46a 0,transparent 45%),radial-gradient(120% 160% at 100% 0%,#6d3c8c 0,transparent 50%),linear-gradient(135deg,#17131f,#2a1f33)}
  .pm .hero h2{margin:0 0 6px;font:500 26px/1.2 "Iowan Old Style","Palatino Linotype",Georgia,serif;letter-spacing:.01em}.pm .hero p{margin:0;opacity:.82}
  .pm .x{float:right;border:0;background:rgba(255,255,255,.14);color:#fff;width:32px;height:32px;border-radius:10px;cursor:pointer;font-size:16px}
  .pm .body{padding:20px 24px 24px}.pm .plans{display:grid;grid-template-columns:1fr 1fr;gap:14px}@media(max-width:680px){.pm .plans{grid-template-columns:1fr}}
  .pm .card{border:1px solid rgba(0,0,0,.08);border-radius:16px;padding:16px 18px;background:#fff}
  .pm .card.pro{border:1.5px solid transparent;background:linear-gradient(#fff,#fff) padding-box,linear-gradient(130deg,#c6a46a,#8e5bb5,#c6a46a) border-box}
  @media (prefers-color-scheme:dark){.pm .card.pro{background:linear-gradient(#1d1c25,#1d1c25) padding-box,linear-gradient(130deg,#c6a46a,#8e5bb5,#c6a46a) border-box}}
  .pm h3{margin:0;font-size:16px;display:flex;gap:8px;align-items:center}.pm .tag{font-size:10px;font-weight:700;letter-spacing:.08em;padding:3px 8px;border-radius:99px;background:rgba(198,164,106,.18);color:#9a7840}
  .pm ul{list-style:none;margin:10px 0 0;padding:0}.pm li{display:flex;gap:9px;padding:7px 0;border-top:1px solid rgba(127,127,127,.15);font-size:13px}.pm li:first-child{border-top:0}
  .pm li i{font-style:normal;color:#2f9e6a;flex:none}.pm .pro li i{color:#b08a4c}.pm li small{display:block;color:#8a8796;font-size:12px}.pm li.hl{background:rgba(198,164,106,.14);border-radius:8px;padding-left:6px}
  .pm .muted{color:#77748a;font-size:12.5px}.pm .row{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
  .pm button.b{border:0;border-radius:11px;padding:10px 15px;font:600 13px system-ui,sans-serif;cursor:pointer;color:#fff;background:linear-gradient(130deg,#b48a4a,#7d4ea3)}
  .pm button.alt{background:#fff;color:#1b1a22;border:1px solid rgba(0,0,0,.12)}.pm button:disabled{opacity:.5;cursor:default}
  .pm input{flex:1;min-width:200px;padding:10px 12px;border-radius:11px;border:1px solid rgba(0,0,0,.14);font:13px ui-monospace,Consolas,monospace;outline:none}
  .pm .msg{margin-top:8px;font-size:12.5px}.pm .msg.err{color:#c4372f}.pm .msg.ok{color:#2f9e6a}
  .pm .foot{margin-top:16px;font-size:12px;color:#8a8796;line-height:1.5}.pm .foot a{color:inherit}`;

  function el(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([k, v]) => { if (v === null || v === undefined || v === false) return; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'class') e.className = v; else e.setAttribute(k, v === true ? '' : v); });
    kids.flat().forEach((c) => { if (c !== null && c !== undefined && c !== false) e.append(c.nodeType ? c : String(c)); });
    return e;
  }

  function create(spec) {
    let state = { record: null, key: '' };
    const listeners = new Set();
    const isPro = () => Core.status(state.record, Date.now()).pro;
    const view = () => Core.view(spec, CFG, state.record, Date.now());
    const label = (id) => ((spec.premium || []).find((f) => f.id === id) || {}).label || 'This feature';
    const emit = () => listeners.forEach((fn) => { try { fn(isPro()); } catch (e) { /* listener error */ } });

    async function save(next) { state = next; await area.set(KEY, state); emit(); }
    const ready = (async () => {
      try { state = Object.assign({ record: null, key: '' }, await area.get(KEY)); } catch (e) { /* first run */ }
      // weekly re-check, only when the user already granted access to the licence API
      const st = Core.status(state.record, Date.now());
      if (state.record && (st.needsCheck || st.lapsed) && await hostAccess(false)) {
        const r = await Core.check(state.key, state.record, CFG, { fetch: fetchFn });
        if (r.state === 'valid') await save(Object.assign({}, state, { record: Object.assign({}, state.record, { checkedAt: Date.now() }) }));
        else if (r.state === 'invalid') await save({ record: null, key: '' });
      }
      if (HAS_CHROME) chrome.storage.onChanged.addListener((ch, a) => { if (a === 'local' && ch[KEY]) { state = Object.assign({ record: null, key: '' }, ch[KEY].newValue); emit(); } });
      return isPro();
    })();

    /** Must be called from a click handler (the permission prompt needs a user gesture). */
    async function activate(key) {
      if (!Core.configured(CFG)) return { ok: false, error: 'Premium is not on sale yet for this extension.' };
      if (!(await hostAccess(true))) return { ok: false, error: 'Allow access to the licence server to check your key.' };
      const res = await Core.activate(key, CFG, { fetch: fetchFn, instanceName: `${spec.name} · ${navigator.userAgentData && navigator.userAgentData.platform || navigator.platform || 'browser'}` });
      if (res.ok) await save({ record: res.record, key: Core.cleanKey(key) });
      return res;
    }
    async function remove() {
      if (state.record && await hostAccess(false)) await Core.deactivate(state.key, state.record, { fetch: fetchFn });
      await save({ record: null, key: '' });
    }

    function open(highlight) {
      if (!document.getElementById('pm-style')) document.head.appendChild(el('style', { id: 'pm-style' }, CSS));
      const old = document.querySelector('.pm-wrap'); if (old) old.remove();
      const wrap = el('div', { class: 'pm-wrap', role: 'dialog', 'aria-modal': 'true', 'aria-label': spec.name + ' plans' });
      const close = () => { wrap.remove(); document.removeEventListener('keydown', onKey, true); };
      const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
      wrap.addEventListener('mousedown', (e) => { if (e.target === wrap) close(); });
      document.addEventListener('keydown', onKey, true);
      let msg = null;
      const draw = () => {
        const v = view(); wrap.textContent = '';
        const keyInput = el('input', { placeholder: 'XXXXXXXX-XXXXXXXX-XXXXXXXX-XXXXXXXX', spellcheck: 'false', autocomplete: 'off', 'aria-label': 'Licence key' });
        const go = el('button', { class: 'b', disabled: !v.onSale, onclick: async () => {
          go.disabled = true; go.textContent = 'Checking…';
          const r = await activate(keyInput.value);
          msg = r.ok ? { ok: true, text: `✦ Premium is active${r.record.scope === 'all' ? ' (All-Access)' : ''}. Thank you!` } : { ok: false, text: r.error };
          draw();
        } }, 'Activate');
        keyInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') go.click(); });
        const buy = (url) => { if (url) window.open(url, '_blank', 'noopener'); };
        wrap.append(el('div', { class: 'pm' },
          el('div', { class: 'hero' }, el('button', { class: 'x', 'aria-label': 'Close', onclick: close }, '✕'),
            el('h2', null, v.pro ? `✦ ${v.name} Premium` : `${v.name}: Basic & Premium`),
            el('p', null, v.pro ? 'Every Premium feature is unlocked. Thank you for supporting independent software.' : 'Basic is free forever. Premium unlocks the finest features and funds future updates.')),
          el('div', { class: 'body' },
            el('div', { class: 'plans' },
              el('div', { class: 'card' }, el('h3', null, 'Basic', el('span', { class: 'tag' }, 'FREE')), el('ul', null, v.basic.map((b) => el('li', null, el('i', null, '✓'), el('span', null, b))))),
              el('div', { class: 'card pro' }, el('h3', null, '✦ Premium', v.pro ? el('span', { class: 'tag' }, v.scope === 'all' ? 'ALL-ACCESS' : 'ACTIVE') : null),
                el('div', { class: 'muted' }, (v.price ? v.price + ' · ' : '') + 'Everything in Basic, plus'),
                el('ul', null, v.premium.map((f) => el('li', { class: f.id === highlight ? 'hl' : '' }, el('i', null, '✦'), el('span', null, f.label, f.detail ? el('small', null, f.detail) : null)))),
                v.pro ? null : el('div', { class: 'row' },
                  el('button', { class: 'b', disabled: !v.buyUrl, onclick: () => buy(v.buyUrl) }, v.buyUrl ? 'Get Premium' + (v.price ? ' · ' + v.price : '') : 'Premium: coming soon'),
                  el('button', { class: 'b alt', disabled: !v.allBuyUrl, onclick: () => buy(v.allBuyUrl) }, v.allName + (v.allPrice ? ' · ' + v.allPrice : ''))))),
            v.pro
              ? el('div', { class: 'card', style: 'margin-top:14px' }, el('div', null, `Key ${v.keyHint} · ${v.provider === 'gumroad' ? 'Gumroad' : 'Lemon Squeezy'} · checked ${new Date(v.checkedAt).toLocaleDateString()}`),
                el('div', { class: 'row' }, el('button', { class: 'b alt', onclick: async () => { await remove(); msg = { ok: true, text: 'Licence removed from this browser.' }; draw(); } }, 'Remove from this browser')))
              : el('div', { class: 'card', style: 'margin-top:14px' }, el('h3', null, 'Already bought it?'),
                el('div', { class: 'muted' }, `Paste the key from your purchase email. A key for ${v.name} or for ${v.allName} both work.`),
                el('div', { class: 'row' }, keyInput, go),
                v.lapsed ? el('div', { class: 'msg err' }, 'Your licence could not be re-checked for 30 days, so Premium is paused. Activate again to resume.') : null),
            msg ? el('div', { class: 'msg ' + (msg.ok ? 'ok' : 'err') }, msg.text) : null,
            el('div', { class: 'foot' }, `${v.allName} unlocks Premium in ${v.allIncludes || 'every extension by the same author'}. Payments and keys are handled by Lemon Squeezy or Gumroad. Your key stays in this browser, is re-checked about once a week, and keeps working offline for up to 30 days.`,
              spec.author ? el('div', { style: 'margin-top:6px' }, `© ${new Date().getFullYear()} ${spec.author}`, spec.source ? [' · ', el('a', { href: spec.source, target: '_blank', rel: 'noopener' }, 'Source on GitHub')] : null) : null))));
        if (!v.pro) setTimeout(() => keyInput.focus(), 30);
      };
      draw();
      document.body.appendChild(wrap);
      return { close };
    }

    function gate(featureId) { if (isPro()) return true; open(featureId); return false; }

    return { ready, isPro, gate, open, activate, remove, label, view, onChange: (fn) => { listeners.add(fn); return () => listeners.delete(fn); } };
  }

  window.Premium = { create };
})();
