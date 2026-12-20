/* Opaline - widgets: to-do, notes, focus timer, weather, world clocks, calendar, countdowns, most visited, recently closed, bookmarks bar. */
(function () {
  'use strict';
  const { h, clear, icon, toast, faviconUrl } = window.OUI;
  const Tm = window.OpalTime;
  const O = () => window.Opal;
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  let calOffset = 0;
  let zoneTimer = 0;

  function card(title, body, tools) {
    return h('section', { class: 'widget glass' }, h('div', { class: 'whead' }, h('h3', null, title), tools || null), body);
  }

  function render() {
    const el = document.getElementById('widgets'); if (!el) return;
    const s = O().S; clear(el); clearInterval(zoneTimer);
    if (s.wTodo) el.appendChild(todo());
    if (s.wPomodoro) el.appendChild(pomodoro());
    if (s.wWeather) el.appendChild(weather());
    if (s.wWorldClock) el.appendChild(worldClocks());
    if (s.wCalendar) el.appendChild(calendar());
    if (s.wCountdown) el.appendChild(countdowns());
    if (s.wNotes) el.appendChild(notes());
    if (s.wTopSites) el.appendChild(topSites());
    if (s.wRecent) el.appendChild(recent());
    if (s.wQuote && s.layout === 'dashboard') { const q = Tm.quoteOfDay(new Date()); el.appendChild(card('Quote of the day', h('div', { class: 'quote', style: { margin: 0, textAlign: 'left' } }, '“' + q.text + '”', h('b', null, '— ' + q.author)))); }
    document.body.classList.toggle('no-widgets', !el.children.length);
  }

  // ---------------------------------------------------------------- to-do
  function todo() {
    const W = O().W; const list = W.todos || [];
    const ul = h('ul', { class: 'todos' });
    const save = (todos) => O().setWidgets({ todos });
    list.forEach((t) => ul.appendChild(h('li', { class: t.done ? 'done' : '' },
      h('button', { class: 'check', 'aria-label': t.done ? 'Mark as not done' : 'Mark as done', onclick: () => save(list.map((x) => (x.id === t.id ? Object.assign({}, x, { done: !x.done }) : x))) }, t.done ? icon('check') : null),
      h('span', { ondblclick: (e) => editInline(e.target, t.text, (v) => save(list.map((x) => (x.id === t.id ? Object.assign({}, x, { text: v }) : x)))) }, t.text),
      h('button', { class: 'x', title: 'Delete', onclick: () => save(list.filter((x) => x.id !== t.id)) }, '✕'))));
    const input = h('input', { class: 'todo-add', placeholder: 'Add a task and press Enter', maxLength: 200, onkeydown: (e) => { if (e.key === 'Enter' && e.target.value.trim()) { save([...list, { id: uid(), text: e.target.value.trim(), done: false }]); setTimeout(() => { const n = document.querySelector('.todo-add'); if (n) n.focus(); }, 0); } } });
    const done = list.filter((t) => t.done).length;
    return card('To-do', h('div', null, input, ul, list.length ? h('div', { class: 'wfoot' }, h('span', null, `${list.length - done} left`), done ? h('button', { onclick: () => save(list.filter((t) => !t.done)) }, 'Clear done') : null) : null));
  }
  function editInline(span, value, onSave) {
    const inp = h('input', { class: 'winput', value });
    span.replaceWith(inp); inp.focus(); inp.select();
    const finish = () => { const v = inp.value.trim(); if (v && v !== value) onSave(v); else render(); };
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') inp.blur(); if (e.key === 'Escape') { inp.value = value; inp.blur(); } });
    inp.addEventListener('blur', finish);
  }

  // ---------------------------------------------------------------- notes
  function notes() {
    const ta = h('textarea', { class: 'notes', placeholder: 'Jot something down… it saves as you type.', value: O().W.notes || '', spellcheck: true });
    const count = h('span');
    const upd = () => { const w = ta.value.trim() ? ta.value.trim().split(/\s+/).length : 0; count.textContent = `${w} word${w === 1 ? '' : 's'}`; };
    ta.addEventListener('input', () => { upd(); O().setWidgets({ notes: ta.value }, false); });
    upd();
    return card('Notes', h('div', null, ta, h('div', { class: 'wfoot' }, count, h('button', { onclick: () => navigator.clipboard.writeText(ta.value).then(() => toast('Notes copied')) }, 'Copy'))));
  }

  // ---------------------------------------------------------------- focus timer
  let pomoTick = 0;
  function pomodoro() {
    const s = O().S;
    const st = Object.assign({ mode: 'focus', running: false, endsAt: 0, remaining: s.pomoWork * 60, sessions: 0 }, O().W.pomo || {});
    const total = () => (st.mode === 'focus' ? s.pomoWork : s.pomoBreak) * 60;
    const left = () => (st.running ? Math.max(0, (st.endsAt - Date.now()) / 1000) : st.remaining);
    const time = h('div', { class: 'time' }); const mode = h('div', { class: 'mode' }); const bar = h('i');
    const save = (patch) => { Object.assign(st, patch); O().setWidgets({ pomo: Object.assign({}, st) }, false); draw(); };
    const startBtn = h('button', { class: 'pillbtn primary', onclick: () => (st.running ? save({ running: false, remaining: left() }) : save({ running: true, endsAt: Date.now() + left() * 1000 })) });
    function draw() {
      const l = left();
      time.textContent = Tm.mmss(l);
      mode.textContent = (st.mode === 'focus' ? 'Focus' : 'Break') + (st.sessions ? ` · ${st.sessions} done today` : '');
      bar.style.width = (100 - (l / total()) * 100) + '%';
      clear(startBtn).append(icon(st.running ? 'pause' : 'play'), st.running ? 'Pause' : 'Start');
      if (st.running && l <= 0) finish();
    }
    function finish() {
      const wasFocus = st.mode === 'focus';
      const next = wasFocus ? 'break' : 'focus';
      if (document.visibilityState === 'visible') { if (s.pomoSound) chime(); toast(wasFocus ? 'Focus session done. Take a break.' : 'Break over. Back to it.'); }
      save({ mode: next, running: false, remaining: (next === 'focus' ? s.pomoWork : s.pomoBreak) * 60, sessions: st.sessions + (wasFocus ? 1 : 0) });
    }
    clearInterval(pomoTick); pomoTick = setInterval(draw, 1000);
    draw();
    return card('Focus timer', h('div', { class: 'pomo' }, mode, time, h('div', { class: 'bar' }, bar), h('div', { class: 'btns' }, startBtn,
      h('button', { class: 'pillbtn', title: 'Reset', onclick: () => save({ running: false, remaining: total() }) }, icon('reset')),
      h('button', { class: 'pillbtn', title: 'Skip', onclick: () => { st.running = true; st.endsAt = Date.now(); finish(); } }, icon('right')))));
  }
  function chime() {
    try {
      const ctx = new AudioContext(); const t = ctx.currentTime;
      [880, 1318.5].forEach((f, i) => { const o = ctx.createOscillator(); const g = ctx.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t + i * 0.18); g.gain.exponentialRampToValueAtTime(0.25, t + i * 0.18 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.18 + 1.2); o.connect(g).connect(ctx.destination); o.start(t + i * 0.18); o.stop(t + i * 0.18 + 1.3); });
    } catch (e) { /* audio blocked */ }
  }

  // ---------------------------------------------------------------- weather (Open-Meteo, no key)
  const WMO = { 0: ['☀️', 'Clear'], 1: ['🌤️', 'Mostly clear'], 2: ['⛅', 'Partly cloudy'], 3: ['☁️', 'Overcast'], 45: ['🌫️', 'Fog'], 48: ['🌫️', 'Rime fog'], 51: ['🌦️', 'Light drizzle'], 53: ['🌦️', 'Drizzle'], 55: ['🌧️', 'Heavy drizzle'], 61: ['🌦️', 'Light rain'], 63: ['🌧️', 'Rain'], 65: ['🌧️', 'Heavy rain'], 66: ['🌧️', 'Freezing rain'], 67: ['🌧️', 'Freezing rain'], 71: ['🌨️', 'Light snow'], 73: ['🌨️', 'Snow'], 75: ['❄️', 'Heavy snow'], 77: ['🌨️', 'Snow grains'], 80: ['🌦️', 'Showers'], 81: ['🌧️', 'Showers'], 82: ['⛈️', 'Violent showers'], 85: ['🌨️', 'Snow showers'], 86: ['🌨️', 'Snow showers'], 95: ['⛈️', 'Thunderstorm'], 96: ['⛈️', 'Thunderstorm, hail'], 99: ['⛈️', 'Thunderstorm, hail'] };
  function weather() {
    const s = O().S; const W = O().W; const body = h('div');
    const loc = W.weather;
    const changeCity = () => {
      clear(body);
      const inp = h('input', { class: 'winput', placeholder: 'Type a city, e.g. Hyderabad', autofocus: true });
      const results = h('div', { class: 'linklist' });
      let t = 0;
      inp.addEventListener('input', () => { clearTimeout(t); t = setTimeout(async () => {
        const q = inp.value.trim(); clear(results); if (q.length < 2) return;
        try {
          const r = await fetch('https://geocoding-api.open-meteo.com/v1/search?count=5&language=en&format=json&name=' + encodeURIComponent(q)).then((x) => x.json());
          (r.results || []).forEach((c) => results.appendChild(h('a', { href: '#', onclick: (e) => { e.preventDefault(); O().setWidgets({ weather: { name: c.name, region: [c.admin1, c.country_code].filter(Boolean).join(', '), lat: c.latitude, lon: c.longitude }, weatherCache: null }); } }, h('span', null, `${c.name}, ${[c.admin1, c.country].filter(Boolean).join(', ')}`))));
          if (!(r.results || []).length) results.appendChild(h('div', { class: 'muted' }, 'No matching city.'));
        } catch (e) { results.appendChild(h('div', { class: 'muted' }, 'Could not reach the weather service.')); }
      }, 300); });
      body.append(inp, results);
      setTimeout(() => inp.focus(), 0);
    };
    if (!loc) { body.appendChild(h('div', { class: 'muted', style: { marginBottom: '8px' } }, 'Choose a city to see the forecast.')); body.appendChild(h('button', { class: 'pillbtn', onclick: changeCity }, 'Choose city')); }
    else {
      body.appendChild(h('div', { class: 'muted' }, 'Loading forecast…'));
      loadWeather(loc, s.weatherUnit).then((d) => {
        clear(body);
        if (!d) { body.appendChild(h('div', { class: 'muted' }, 'Forecast unavailable right now.')); return; }
        const [em, txt] = WMO[d.current.weather_code] || ['🌡️', ''];
        const u = s.weatherUnit === 'f' ? '°F' : '°C';
        body.append(h('div', { class: 'wx' }, h('div', { class: 'em' }, em), h('div', null, h('div', { class: 'big' }, Math.round(d.current.temperature_2m) + '°'), h('div', { class: 'desc' }, `${txt} · ${loc.name}`))),
          h('div', { class: 'wxdays' }, d.daily.time.slice(0, 5).map((t, i) => h('div', null, new Date(t + 'T12:00').toLocaleDateString(undefined, { weekday: 'short' }), h('div', { style: { fontSize: '1.3em' } }, (WMO[d.daily.weather_code[i]] || ['·'])[0]), h('b', null, Math.round(d.daily.temperature_2m_max[i]) + '°'), Math.round(d.daily.temperature_2m_min[i]) + '°'))),
          h('div', { class: 'wfoot' }, h('span', null, `Wind ${Math.round(d.current.wind_speed_10m)} km/h · ${u}`), h('button', { onclick: changeCity }, 'Change city')));
      });
    }
    return card('Weather', body);
  }
  async function loadWeather(loc, unit) {
    const W = O().W; const key = `${loc.lat},${loc.lon},${unit}`;
    if (W.weatherCache && W.weatherCache.key === key && Date.now() - W.weatherCache.at < 30 * 60000) return W.weatherCache.data;
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${loc.lat}&longitude=${loc.lon}&current=temperature_2m,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=5${unit === 'f' ? '&temperature_unit=fahrenheit' : ''}`;
      const data = await fetch(url).then((r) => r.json());
      if (!data.current) return null;
      O().setWidgets({ weatherCache: { key, at: Date.now(), data } }, false);
      return data;
    } catch (e) { return null; }
  }

  // ---------------------------------------------------------------- world clocks
  function worldClocks() {
    const zones = O().W.zones && O().W.zones.length ? O().W.zones : ['Europe/London', 'America/New_York', 'Asia/Tokyo'];
    const list = h('div', { class: 'zones' });
    const draw = () => { clear(list); const d = new Date(); zones.forEach((z) => { const t = Tm.zoneTime(d, z, O().S.hour24); if (!t) return; list.appendChild(h('div', null, h('span', null, (t.night ? '🌙 ' : '☀️ ') + Tm.zoneLabel(z)), h('span', null, h('span', { class: 't' }, t.time), t.otherDay ? h('span', { class: 'd' }, t.day) : null, h('button', { class: 'x', title: 'Remove', onclick: () => O().setWidgets({ zones: zones.filter((x) => x !== z) }) }, '✕')))); }); };
    draw(); zoneTimer = setInterval(draw, 30000);
    const all = typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone') : [];
    const dl = h('datalist', { id: 'tz-list' }, all.map((z) => h('option', { value: z })));
    const inp = h('input', { class: 'winput', placeholder: 'Add a time zone, e.g. Asia/Kolkata', list: 'tz-list' });
    inp.setAttribute('list', 'tz-list');
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { const v = inp.value.trim(); const z = all.find((x) => x.toLowerCase() === v.toLowerCase() || Tm.zoneLabel(x).toLowerCase() === v.toLowerCase()); if (!z) { toast('Unknown time zone'); return; } if (!zones.includes(z)) O().setWidgets({ zones: [...zones, z] }); } });
    return card('World clocks', h('div', null, list, dl, h('div', { class: 'minirow' }, inp)));
  }

  // ---------------------------------------------------------------- calendar
  function calendar() {
    const s = O().S; const now = new Date(); const base = new Date(now.getFullYear(), now.getMonth() + calOffset, 1);
    const ws = Number(s.weekStart);
    const grid = h('div', { class: 'cal' }, Tm.weekdayNames(ws).map((d) => h('div', { class: 'wd' }, d)), Tm.monthGrid(base.getFullYear(), base.getMonth(), ws, now).map((c) => h('div', { class: 'c' + (c.inMonth ? '' : ' out') + (c.today ? ' today' : '') }, String(c.day))));
    const head = h('div', { class: 'calhead' }, h('button', { class: 'fbtn', 'aria-label': 'Previous month', onclick: () => { calOffset--; render(); } }, icon('left')),
      h('span', { style: { cursor: 'pointer' }, title: 'Back to today', onclick: () => { calOffset = 0; render(); } }, base.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })),
      h('button', { class: 'fbtn', 'aria-label': 'Next month', onclick: () => { calOffset++; render(); } }, icon('right')));
    return card('Calendar', h('div', null, head, grid));
  }

  // ---------------------------------------------------------------- countdowns
  function countdowns() {
    const list = O().W.countdowns || []; const now = new Date();
    const box = h('div', { class: 'cd' });
    [...list].sort((a, b) => a.date.localeCompare(b.date)).forEach((c) => { const r = Tm.countdown(c.date, now); if (!r) return; box.appendChild(h('div', null, h('span', { class: 'l', title: c.date }, c.title), h('span', { class: 'n' }, r.days > 1 ? String(r.days) : r.label), r.days > 1 ? h('span', { class: 'muted' }, 'days') : null, h('button', { class: 'x', title: 'Remove', onclick: () => O().setWidgets({ countdowns: list.filter((x) => x.id !== c.id) }) }, '✕'))); });
    if (!list.length) box.appendChild(h('div', { class: 'muted' }, 'Count down to a launch, a trip or a deadline.'));
    const title = h('input', { class: 'winput', placeholder: 'Event', maxLength: 60 }); const date = h('input', { class: 'winput', type: 'date', style: { maxWidth: '150px' } });
    const addIt = () => { if (!title.value.trim() || !date.value) { toast('Add a name and a date'); return; } O().setWidgets({ countdowns: [...list, { id: uid(), title: title.value.trim(), date: date.value }] }); };
    title.addEventListener('keydown', (e) => { if (e.key === 'Enter') addIt(); }); date.addEventListener('keydown', (e) => { if (e.key === 'Enter') addIt(); });
    return card('Countdowns', h('div', null, box, h('div', { class: 'minirow' }, title, date, h('button', { class: 'fbtn', title: 'Add', onclick: addIt }, icon('plus')))));
  }

  // ---------------------------------------------------------------- browser data (optional permissions)
  function permissionCard(title, perm, text) {
    return card(title, h('div', null, h('div', { class: 'muted', style: { marginBottom: '8px' } }, text), h('button', { class: 'pillbtn', onclick: async () => { if (await O().ensurePermission(perm)) render(); } }, 'Allow access')));
  }
  function topSites() {
    if (!O().EXT || !chrome.topSites) return permissionCard('Most visited', 'topSites', 'Show the sites you visit most. Opaline asks your browser for permission first.');
    const box = h('div', { class: 'linklist' });
    chrome.topSites.get((list) => { (list || []).slice(0, 8).forEach((x) => box.appendChild(h('a', { href: x.url, title: x.url }, h('img', { src: faviconUrl(x.url, 32), alt: '' }), h('span', null, x.title || x.url)))); if (!box.children.length) box.appendChild(h('div', { class: 'muted' }, 'Nothing yet.')); });
    return card('Most visited', box);
  }
  function recent() {
    if (!O().EXT || !chrome.sessions) return permissionCard('Recently closed', 'sessions', 'Reopen tabs you closed by mistake. Opaline asks your browser for permission first.');
    const box = h('div', { class: 'linklist' });
    chrome.sessions.getRecentlyClosed({ maxResults: 8 }, (list) => {
      (list || []).forEach((x) => {
        const tab = x.tab; const win = x.window;
        if (tab) box.appendChild(h('a', { href: '#', title: tab.url, onclick: (e) => { e.preventDefault(); chrome.sessions.restore(tab.sessionId); } }, h('img', { src: faviconUrl(tab.url, 32), alt: '' }), h('span', null, tab.title || tab.url)));
        else if (win) box.appendChild(h('a', { href: '#', onclick: (e) => { e.preventDefault(); chrome.sessions.restore(win.sessionId); } }, icon('window'), h('span', null, `Window with ${win.tabs.length} tabs`)));
      });
      if (!box.children.length) box.appendChild(h('div', { class: 'muted' }, 'No recently closed tabs.'));
    });
    return card('Recently closed', box);
  }
  async function bookmarkBar(el) {
    if (!el) return;
    if (!O().EXT || !chrome.bookmarks) { el.appendChild(h('button', { class: 'pillbtn', onclick: async () => { if (await O().ensurePermission('bookmarks')) O().render(); } }, 'Show bookmarks bar')); return; }
    const tree = await chrome.bookmarks.getTree();
    const barNode = tree[0].children && tree[0].children[0];
    (barNode && barNode.children ? barNode.children : []).filter((b) => b.url).slice(0, 30).forEach((b) => el.appendChild(h('a', { href: b.url, title: b.url }, h('img', { src: faviconUrl(b.url, 32), alt: '' }), b.title || b.url)));
  }

  window.OpalWidgets = { render, bookmarkBar };
})();
