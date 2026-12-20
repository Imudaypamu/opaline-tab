/*
 * Opaline - search box brain: shortcuts (!bangs), URL detection, a safe calculator and unit conversions.
 * No eval: the calculator is a small recursive-descent parser.
 */
(function (root) {
  'use strict';

  const BANGS = {
    g: ['Google', 'https://www.google.com/search?q=%s'],
    b: ['Bing', 'https://www.bing.com/search?q=%s'],
    d: ['DuckDuckGo', 'https://duckduckgo.com/?q=%s'],
    yt: ['YouTube', 'https://www.youtube.com/results?search_query=%s'],
    gh: ['GitHub', 'https://github.com/search?q=%s&type=repositories'],
    so: ['Stack Overflow', 'https://stackoverflow.com/search?q=%s'],
    w: ['Wikipedia', 'https://en.wikipedia.org/w/index.php?search=%s'],
    mdn: ['MDN', 'https://developer.mozilla.org/en-US/search?q=%s'],
    py: ['Python docs', 'https://docs.python.org/3/search.html?q=%s'],
    pypi: ['PyPI', 'https://pypi.org/search/?q=%s'],
    npm: ['npm', 'https://www.npmjs.com/search?q=%s'],
    aws: ['AWS docs', 'https://docs.aws.amazon.com/search/doc-search.html?searchQuery=%s'],
    spark: ['Spark docs', 'https://www.google.com/search?q=site%3Aspark.apache.org+%s'],
    maps: ['Google Maps', 'https://www.google.com/maps/search/%s'],
    img: ['Google Images', 'https://www.google.com/search?tbm=isch&q=%s'],
    tr: ['Google Translate', 'https://translate.google.com/?sl=auto&tl=en&text=%s'],
    amz: ['Amazon', 'https://www.amazon.com/s?k=%s'],
    r: ['Reddit', 'https://www.reddit.com/search/?q=%s'],
    x: ['X', 'https://x.com/search?q=%s'],
    li: ['LinkedIn', 'https://www.linkedin.com/search/results/all/?keywords=%s'],
    imdb: ['IMDb', 'https://www.imdb.com/find/?q=%s'],
    def: ['Dictionary', 'https://www.merriam-webster.com/dictionary/%s'],
    gpt: ['ChatGPT', 'https://chatgpt.com/?q=%s'],
    claude: ['Claude', 'https://claude.ai/new?q=%s'],
    pplx: ['Perplexity', 'https://www.perplexity.ai/search?q=%s']
  };

  function fill(tpl, q) { return tpl.replace('%s', encodeURIComponent(q).replace(/%20/g, '+')); }

  // ---------------------------------------------------------------- calculator
  const FUNCS = { sqrt: Math.sqrt, abs: Math.abs, round: Math.round, floor: Math.floor, ceil: Math.ceil, log: Math.log10, ln: Math.log, exp: Math.exp,
    sin: (x) => Math.sin(x), cos: (x) => Math.cos(x), tan: (x) => Math.tan(x), asin: Math.asin, acos: Math.acos, atan: Math.atan };
  const CONSTS = { pi: Math.PI, e: Math.E, tau: Math.PI * 2 };

  /** Evaluate + - * / % ^ (), unary minus, functions and constants. Throws on anything else. */
  function calc(expr) {
    const src = String(expr).replace(/×/g, '*').replace(/÷/g, '/').replace(/,(?=\d{3}\b)/g, '').trim();
    let i = 0;
    const peek = () => { while (src[i] === ' ') i++; return src[i]; };
    const take = (c) => { if (peek() === c) { i++; return true; } return false; };
    function primary() {
      const c = peek();
      if (c === '(') { i++; const v = sum(); if (!take(')')) throw new Error('missing )'); return v; }
      if (c === '-') { i++; return -factor(); }
      if (c === '+') { i++; return factor(); }
      const num = /^(\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?/i.exec(src.slice(i));
      if (num) { i += num[0].length; let v = parseFloat(num[0]); if (peek() === '%' && !/^\s*[\d(]/.test(src.slice(i + 1))) { i++; v /= 100; } return v; }
      const id = /^[a-z]+/i.exec(src.slice(i));
      if (id) {
        const name = id[0].toLowerCase(); i += id[0].length;
        if (FUNCS[name]) { if (!take('(')) throw new Error('expected ('); const v = sum(); if (!take(')')) throw new Error('missing )'); return FUNCS[name](v); }
        if (name in CONSTS) return CONSTS[name];
        throw new Error('unknown ' + name);
      }
      throw new Error('unexpected ' + (c || 'end'));
    }
    function factor() { let v = primary(); while (take('!')) { if (v < 0 || v > 170 || !Number.isInteger(v)) throw new Error('bad factorial'); let f = 1; for (let k = 2; k <= v; k++) f *= k; v = f; } if (take('^')) v = Math.pow(v, factor()); return v; }
    function product() { let v = factor(); for (;;) { if (take('*')) v *= factor(); else if (take('/')) v /= factor(); else if (take('%')) v %= factor(); else if (/^[(a-z]/i.test(peek() || '') && /[\d)]$/.test(src.slice(0, i).trim())) v *= factor(); else return v; } }
    function sum() { let v = product(); for (;;) { if (take('+')) v += product(); else if (take('-')) v -= product(); else return v; } }
    const v = sum();
    if (peek() !== undefined) throw new Error('unexpected ' + peek());
    if (!Number.isFinite(v)) throw new Error('not a finite number');
    return v;
  }
  /** Only treat input as a sum when it clearly is one (has an operator or a function). */
  function looksLikeMath(q) {
    const s = q.trim().replace(/^=/, '');
    if (!/^[\d\s+\-*/^%().,!×÷a-z]+$/i.test(s)) return false;
    if (!/\d/.test(s) && !/\b(pi|e|tau)\b/i.test(s)) return false;
    return /[+\-*/^%×÷!]/.test(s.replace(/^-/, '')) || /\b(sqrt|abs|round|floor|ceil|log|ln|exp|sin|cos|tan)\s*\(/i.test(s);
  }
  function formatNumber(v) {
    if (Math.abs(v) >= 1e15 || (Math.abs(v) < 1e-6 && v !== 0)) return v.toExponential(6).replace(/\.?0+e/, 'e');
    const r = Math.round(v * 1e10) / 1e10;
    return r.toLocaleString('en-US', { maximumFractionDigits: 10 });
  }

  // ---------------------------------------------------------------- conversions
  const UNITS = {
    length: { m: 1, meter: 1, meters: 1, km: 1000, cm: 0.01, mm: 0.001, mi: 1609.344, mile: 1609.344, miles: 1609.344, ft: 0.3048, feet: 0.3048, foot: 0.3048, in: 0.0254, inch: 0.0254, inches: 0.0254, yd: 0.9144, nmi: 1852 },
    mass: { kg: 1, g: 0.001, mg: 1e-6, lb: 0.45359237, lbs: 0.45359237, oz: 0.028349523125, t: 1000, ton: 1000, st: 6.35029318 },
    data: { b: 1, byte: 1, bytes: 1, kb: 1e3, mb: 1e6, gb: 1e9, tb: 1e12, pb: 1e15, kib: 1024, mib: 1048576, gib: 1073741824, tib: 1099511627776 },
    time: { ms: 0.001, s: 1, sec: 1, min: 60, mins: 60, h: 3600, hr: 3600, hrs: 3600, hour: 3600, hours: 3600, d: 86400, day: 86400, days: 86400, wk: 604800, week: 604800, weeks: 604800 },
    volume: { l: 1, liter: 1, litre: 1, ml: 0.001, gal: 3.785411784, qt: 0.946352946, cup: 0.2365882365, floz: 0.0295735295625 },
    speed: { 'km/h': 1, kmh: 1, kph: 1, mph: 1.609344, 'm/s': 3.6, knot: 1.852, knots: 1.852 }
  };
  const TEMPS = { c: 'C', f: 'F', k: 'K', celsius: 'C', fahrenheit: 'F', kelvin: 'K' };
  function convert(q) {
    const m = /^\s*(-?[\d.,]+)\s*([a-z/°]+)\s+(?:in|to|as|=)\s+([a-z/°]+)\s*$/i.exec(q);
    if (!m) return null;
    const v = parseFloat(m[1].replace(/,/g, '')); if (!Number.isFinite(v)) return null;
    const a = m[2].toLowerCase().replace('°', ''); const b = m[3].toLowerCase().replace('°', '');
    if (TEMPS[a] && TEMPS[b]) {
      const from = TEMPS[a]; const to = TEMPS[b];
      const c = from === 'C' ? v : from === 'F' ? (v - 32) * 5 / 9 : v - 273.15;
      const r = to === 'C' ? c : to === 'F' ? c * 9 / 5 + 32 : c + 273.15;
      return { value: r, text: `${formatNumber(v)} °${from} = ${formatNumber(Math.round(r * 100) / 100)} °${to}` };
    }
    for (const [kind, table] of Object.entries(UNITS)) {
      if (a in table && b in table) {
        const r = (v * table[a]) / table[b];
        return { value: r, kind, text: `${formatNumber(v)} ${m[2]} = ${formatNumber(Math.round(r * 1e6) / 1e6)} ${m[3]}` };
      }
    }
    return null;
  }

  // ---------------------------------------------------------------- dispatch
  function looksLikeUrl(q) {
    const s = q.trim();
    if (/\s/.test(s)) return false;
    if (/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) return true;
    if (/^(localhost|\d{1,3}(\.\d{1,3}){3})(:\d+)?(\/.*)?$/i.test(s)) return true;
    return /^[a-z0-9-]+(\.[a-z0-9-]+)*\.(com|org|net|io|dev|app|ai|co|in|uk|de|fr|jp|edu|gov|me|info|xyz|cloud|tech|so|gg|tv|us|ca|au|ly|sh)(:\d+)?(\/\S*)?$/i.test(s);
  }
  /**
   * Work out what the user means. Returns one of:
   *  { kind: 'url', url } | { kind: 'bang', name, url } | { kind: 'calc', value, text } |
   *  { kind: 'convert', text } | { kind: 'search', query, provider }
   */
  function parse(input, opts = {}) {
    const q = String(input || '').trim();
    if (!q) return { kind: 'empty' };
    if (opts.bangs !== false) {
      const m = /^!(\w+)\s*(.*)$/.exec(q) || /^(.*?)\s+!(\w+)$/.exec(q);
      if (m) {
        const [key, rest] = q.startsWith('!') ? [m[1], m[2]] : [m[2], m[1]];
        const b = BANGS[key.toLowerCase()];
        if (b) return { kind: 'bang', name: b[0], url: rest ? fill(b[1], rest) : new URL(b[1].replace('%s', '')).origin };
      }
    }
    if (opts.conversions !== false) { const c = convert(q); if (c) return { kind: 'convert', text: c.text, value: c.value }; }
    if (opts.calculator !== false && looksLikeMath(q)) {
      try { const v = Math.round(calc(q.replace(/^=/, '')) * 1e10) / 1e10; return { kind: 'calc', value: v, text: formatNumber(v) }; } catch (e) { /* fall through to search */ }
    }
    if (looksLikeUrl(q)) return { kind: 'url', url: /^[a-z][a-z0-9+.-]*:\/\//i.test(q) ? q : (/^(localhost|\d)/i.test(q) ? 'http://' : 'https://') + q };
    return { kind: 'search', query: q, provider: opts.provider || 'default' };
  }

  const api = { BANGS, calc, looksLikeMath, formatNumber, convert, looksLikeUrl, parse, fill };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.OpalSearch = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
