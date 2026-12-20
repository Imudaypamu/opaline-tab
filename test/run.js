'use strict';
const { describe, test, run, assert } = require('./harness');
const S = require('../core/schema');
const F = require('../core/folders');
const Q = require('../core/search');
const T = require('../core/time');
const St = require('../core/store');
const Ti = require('../core/tiers');

describe('settings schema', () => {
  test('defaults are complete and valid', () => {
    const d = S.validate({});
    assert.deepStrictEqual(d, S.DEFAULTS);
    assert.ok(S.SCHEMA.length >= 95, 'schema has ' + S.SCHEMA.length + ' settings');
    assert.strictEqual(new Set(S.SCHEMA.map((f) => f.key)).size, S.SCHEMA.length);
    S.SCHEMA.forEach((f) => assert.ok(S.SECTIONS.some((x) => x.id === f.section), f.key));
  });
  test('validation clamps and rejects bad values', () => {
    const v = S.validate({ glassBlur: 999, radius: -5, accent: 'red', mode: 'neon', font: 'mono', fontScale: 103, imageUrl: 'javascript:alert(1)', userName: 'x'.repeat(500), hour24: 1 });
    assert.deepStrictEqual([v.glassBlur, v.radius, v.accent, v.mode, v.font, v.fontScale, v.imageUrl, v.userName.length, v.hour24], [48, 0, S.DEFAULTS.accent, S.DEFAULTS.mode, 'mono', 105, '', 200, true]);
  });
  test('presets apply a coordinated look', () => {
    const v = S.applyPreset(S.DEFAULTS, 'aurora');
    assert.deepStrictEqual([v.preset, v.mode, v.bgType, v.gradient, v.accent], ['aurora', 'dark', 'aurora', 'aurora', '#4fd1c5']);
    Object.keys(S.PRESETS).forEach((p) => assert.ok(S.GRADIENTS[S.PRESETS[p].gradient], p));
  });
  test('settings search finds options by label, help and option text', () => {
    assert.deepStrictEqual(S.findSettings('blur').map((f) => f.key), ['glassBlur', 'bgBlur']);
    assert.ok(S.findSettings('pomodoro').some((f) => f.key === 'wPomodoro'));
    assert.ok(S.findSettings('24-hour').some((f) => f.key === 'hour24'));
    assert.deepStrictEqual(S.findSettings(''), []);
  });
  test('conditional settings', () => {
    const f = S.BY_KEY.gradA;
    const g = Object.assign({}, S.DEFAULTS, { bgType: 'gradient' });
    assert.ok(!S.visible(f, g));
    assert.ok(S.visible(f, Object.assign({}, g, { customGradient: true })));
  });
});

describe('Basic and Premium', () => {
  test('the signature Obsidian look is the free default', () => {
    assert.deepStrictEqual([S.DEFAULTS.preset, S.DEFAULTS.mode, S.DEFAULTS.gradient], ['obsidian', 'dark', 'obsidian']);
    assert.ok(!S.PRESETS.obsidian.pro && S.PRESETS.ivory.pro && S.PRESETS.velvet.pro && S.PRESETS.sapphire.pro);
    const v = S.applyPreset(S.DEFAULTS, 'velvet');
    assert.ok(!('pro' in v) && !('signature' in v) && v.preset === 'velvet');
  });
  test('Premium values are detected by feature', () => {
    const f = (p) => Ti.proFeatureFor(p, S.PRESETS);
    assert.deepStrictEqual([f({ preset: 'ivory' }), f({ preset: 'obsidian' }), f({ bgType: 'image' }), f({ wWeather: true }), f({ wWeather: false }), f({ clockGradient: true }), f({ customCss: ' ' }), f({ customCss: 'a{}' }), f({ radius: 10 })],
      ['signature', '', 'wallpaper', 'widgets', '', 'gilded', '', 'css', '']);
  });
  test('basicOnly strips Premium values and keeps the rest', () => {
    const s = Object.assign({}, S.applyPreset(S.DEFAULTS, 'sapphire'), { bgType: 'image', wWeather: true, clockGradient: true, customCss: 'x{}', userName: 'Alex' });
    const b = Ti.basicOnly(s, S.DEFAULTS, S.PRESETS);
    assert.deepStrictEqual([b.preset, b.bgType === 'image', b.wWeather, b.clockGradient, b.customCss, b.userName], ['obsidian', false, false, false, '', 'Alex']);
    assert.ok(!S.PRESETS[b.preset].pro);
  });
  test('tiers carry the author and source', () => {
    assert.strictEqual(Ti.TIERS.author, 'Imudaypamu');
    assert.strictEqual(Ti.TIERS.source, 'https://github.com/Imudaypamu/opaline-tab');
    assert.ok(Ti.TIERS.folderLimit >= 6 && Ti.TIERS.premium.length >= 5);
  });
});

describe('folders', () => {
  test('URL normalisation and titles', () => {
    assert.strictEqual(F.normalizeUrl('github.com'), 'https://github.com/');
    assert.strictEqual(F.normalizeUrl('localhost:3000/app'), 'http://localhost:3000/app');
    assert.strictEqual(F.normalizeUrl('javascript:alert(1)'), null);
    assert.strictEqual(F.normalizeUrl('just words'), null);
    assert.deepStrictEqual(['https://www.github.com', 'https://docs.github.com/en', 'https://bbc.co.uk/news', 'https://console.aws.amazon.com', 'http://localhost:8080'].map(F.titleFromUrl),
      ['Github', 'Github Docs', 'Bbc', 'Amazon Console', 'localhost']);
    assert.strictEqual(F.initials('Stack Overflow'), 'SO');
  });
  test('add, edit, move and delete', () => {
    let st = F.empty();
    const a = F.addFolder(st, { name: 'Work', emoji: '💼' }); st = a.state;
    const b = F.addFolder(st, { name: 'Play' }); st = b.state;
    let r = F.addSite(st, a.folder.id, { url: 'github.com' }); st = r.state;
    assert.strictEqual(r.site.title, 'Github');
    assert.ok(F.addSite(st, a.folder.id, { url: 'https://github.com' }).error.includes('Already'));
    assert.ok(F.addSite(st, a.folder.id, { url: 'nope' }).error);
    r = F.addSite(st, a.folder.id, { url: 'aws.amazon.com', title: 'AWS' }); st = r.state;
    st = F.moveSite(st, a.folder.id, r.site.id, a.folder.id, 0);
    assert.deepStrictEqual(st.folders[0].sites.map((s) => s.title), ['AWS', 'Github']);
    st = F.moveSite(st, a.folder.id, r.site.id, b.folder.id);
    assert.deepStrictEqual([st.folders[0].sites.length, st.folders[1].sites[0].title], [1, 'AWS']);
    st = F.updateSite(st, b.folder.id, r.site.id, { title: 'Amazon Web Services', color: '#ff9900' }).state;
    assert.strictEqual(st.folders[1].sites[0].color, '#ff9900');
    st = F.updateFolder(st, b.folder.id, { pinned: true, color: '#e8578f' });
    assert.deepStrictEqual(F.ordered(st).map((f) => f.name), ['Play', 'Work']);
    st = F.moveFolder(st, b.folder.id, 0);
    assert.strictEqual(st.folders[0].name, 'Play');
    const before = st;
    st = F.removeFolder(st, b.folder.id);
    assert.strictEqual(st.folders.length, 1);
    assert.strictEqual(before.folders.length, 2, 'operations are immutable (undo works)');
  });
  test('search, filter and sort', () => {
    const st = F.starter();
    assert.ok(st.folders.length === 4 && st.folders.every((f) => f.sites.length >= 4));
    assert.strictEqual(F.search(st, 'git')[0].site.title, 'GitHub');
    assert.ok(F.search(st, 'docs').length >= 2);
    const fl = F.filter(st, 'mail');
    assert.deepStrictEqual(fl.map((f) => f.name), ['Daily']);
    const sorted = F.sortSites(st, st.folders[0].id, 'title');
    assert.strictEqual(sorted.folders[0].sites[0].title, 'Calendar');
    assert.ok(F.findDuplicate(st, 'https://github.com/'));
  });
  test('export, import (merge / replace), bookmarks and tabs', () => {
    const st = F.starter();
    const json = F.exportJson(st);
    const merged = F.importJson(st, json, 'merge');
    assert.deepStrictEqual([merged.folders, merged.sites, merged.state.folders.length], [0, 0, 4]);
    const replaced = F.importJson(F.empty(), json, 'replace');
    assert.strictEqual(replaced.state.folders.length, 4);
    assert.ok(F.importJson(st, '{nope', 'merge').error);
    const bm = { title: '', children: [{ title: 'Bookmarks bar', children: [{ title: 'GH', url: 'https://github.com' }, { title: 'Dev', children: [{ title: 'MDN', url: 'https://developer.mozilla.org' }, { title: 'bad', url: 'javascript:void 0' }] }] }] };
    const b = F.fromBookmarks(F.empty(), bm);
    assert.deepStrictEqual(b.state.folders.map((f) => [f.name, f.sites.length]), [['Bookmarks bar', 1], ['Dev', 1]]);
    const t = F.fromTabs(F.empty(), [{ url: 'https://a.com', title: 'A' }, { url: 'chrome://newtab', title: 'NT' }, { url: 'https://b.org', title: 'B' }], 'Research');
    assert.deepStrictEqual(t.folder.sites.map((s) => s.title), ['A', 'B']);
  });
});

describe('search box', () => {
  test('calculator', () => {
    assert.strictEqual(Q.calc('2+3*4'), 14);
    assert.strictEqual(Q.calc('(2+3)*4'), 20);
    assert.strictEqual(Q.calc('2^10'), 1024);
    assert.strictEqual(Q.calc('-3^2'), -9);
    assert.strictEqual(Q.calc('1240*18%'), 223.2);
    assert.strictEqual(Q.calc('10 % 3'), 1);
    assert.strictEqual(Q.calc('sqrt(16)+abs(-2)'), 6);
    assert.strictEqual(Math.round(Q.calc('2pi') * 1000), 6283);
    assert.strictEqual(Q.calc('5!'), 120);
    assert.strictEqual(Q.calc('1,000*2'), 2000);
    assert.throws(() => Q.calc('alert(1)'));
    assert.throws(() => Q.calc('1/0'));
    assert.ok(Q.looksLikeMath('12*3') && !Q.looksLikeMath('2024') && !Q.looksLikeMath('react hooks') && Q.looksLikeMath('sqrt(2)'));
    assert.strictEqual(Q.formatNumber(1234567.891), '1,234,567.891');
  });
  test('conversions', () => {
    assert.strictEqual(Q.convert('10 km in mi').text, '10 km = 6.213712 mi');
    assert.strictEqual(Q.convert('72 f to c').text, '72 °F = 22.22 °C');
    assert.strictEqual(Q.convert('3.5 gb in mb').value, 3500);
    assert.strictEqual(Q.convert('90 min to h').value, 1.5);
    assert.strictEqual(Q.convert('10 km in kg'), null);
  });
  test('dispatch: bangs, URLs, maths and search', () => {
    assert.deepStrictEqual(Q.parse('!yt lofi beats'), { kind: 'bang', name: 'YouTube', url: 'https://www.youtube.com/results?search_query=lofi+beats' });
    assert.strictEqual(Q.parse('pyspark window !so').url, 'https://stackoverflow.com/search?q=pyspark+window');
    assert.strictEqual(Q.parse('!gh').url, 'https://github.com');
    assert.deepStrictEqual(Q.parse('github.com/anthropics'), { kind: 'url', url: 'https://github.com/anthropics' });
    assert.strictEqual(Q.parse('localhost:8080').url, 'http://localhost:8080');
    assert.deepStrictEqual(Q.parse('= 1240*1.18'), { kind: 'calc', value: 1463.2, text: '1,463.2' });
    assert.strictEqual(Q.parse('100 c to f').text, '100 °C = 212 °F');
    assert.deepStrictEqual(Q.parse('best pizza near me'), { kind: 'search', query: 'best pizza near me', provider: 'default' });
    assert.strictEqual(Q.parse('!yt cats', { bangs: false }).kind, 'search');
    assert.strictEqual(Q.parse('2+2', { calculator: false }).kind, 'search');
    assert.strictEqual(Q.parse('   ').kind, 'empty');
  });
});

describe('time', () => {
  const d = new Date(2026, 11, 17, 21, 7, 9);
  test('clock and words', () => {
    assert.strictEqual(T.clockText(d, {}), '9:07 PM');
    assert.strictEqual(T.clockText(d, { hour24: true, seconds: true }), '21:07:09');
    assert.strictEqual(T.clockText(new Date(2026, 0, 1, 0, 5), {}), '12:05 AM');
    assert.strictEqual(T.wordsClock(d), "five past nine");
    assert.strictEqual(T.wordsClock(new Date(2026, 0, 1, 9, 44)), 'quarter to ten');
    assert.strictEqual(T.wordsClock(new Date(2026, 0, 1, 11, 58)), 'noon');
    assert.strictEqual(T.wordsClock(new Date(2026, 0, 1, 14, 30)), 'half past two');
  });
  test('greeting, dates and countdowns', () => {
    assert.strictEqual(T.greeting(d, 'Alex'), 'Good evening, Alex');
    assert.strictEqual(T.greeting(new Date(2026, 0, 1, 8), ''), 'Good morning');
    assert.strictEqual(T.dateText(d, 'iso'), '2026-12-17');
    assert.deepStrictEqual(T.countdown('2026-12-25', d), { days: 8, label: 'in 8 days' });
    assert.strictEqual(T.countdown('2026-12-18', d).label, 'Tomorrow');
    assert.strictEqual(T.countdown('bad', d), null);
  });
  test('calendar grid and zones', () => {
    const g = T.monthGrid(2026, 11, 1, d);
    assert.strictEqual(g.length, 42);
    assert.strictEqual(g[0].date.getDay(), 1);
    assert.strictEqual(g.filter((c) => c.inMonth).length, 31);
    assert.strictEqual(g.find((c) => c.today).day, 17);
    assert.strictEqual(T.monthGrid(2026, 11, 0, d)[0].date.getDay(), 0);
    assert.ok(T.zoneTime(d, 'Asia/Tokyo').time);
    assert.strictEqual(T.zoneTime(d, 'Mars/Base'), null);
    assert.strictEqual(T.zoneLabel('America/New_York'), 'New York');
    assert.ok(T.quoteOfDay(d).text && T.quoteOfDay(d).author);
    assert.strictEqual(T.mmss(1499), '24:59');
  });
});

describe('storage', () => {
  test('sync chunking round-trips and reports stale chunks', () => {
    const big = F.starter(); for (let i = 0; i < 8; i++) big.folders.push(...F.starter().folders);
    const c = St.toChunks('folders', big);
    assert.ok(c['folders#count'] > 1);
    Object.entries(c).forEach(([k, v]) => assert.ok(k.length + JSON.stringify(v).length < 8192));
    assert.deepStrictEqual(St.fromChunks('folders', c), big);
    assert.strictEqual(St.fromChunks('folders', {}), undefined);
    assert.deepStrictEqual(St.staleChunkKeys('folders', Object.assign({}, c, { 'folders#99': 'x', 'settings#0': 'y' }), c['folders#count']), ['folders#99']);
  });
  test('newer copy wins', () => {
    assert.deepStrictEqual(St.newer({ updatedAt: 5, a: 1 }, { updatedAt: 9, a: 2 }).a, 2);
    assert.deepStrictEqual(St.newer({ updatedAt: 9, a: 1 }, undefined).a, 1);
  });
  test('in-memory store saves and loads', async () => {
    const s = St.createStore(null);
    await s.save('settings', { a: 1 }, false, 0);
    assert.deepStrictEqual((await s.load()).settings, { a: 1 });
  });
});

run();
