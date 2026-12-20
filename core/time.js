/*
 * Opaline - time helpers: clock text, words clock, greetings, dates, countdowns, calendar grid,
 * world clocks and the quote of the day.
 */
(function (root) {
  'use strict';

  function clockParts(d, o = {}) {
    let h = d.getHours(); const m = d.getMinutes(); const s = d.getSeconds();
    const ampm = h < 12 ? 'AM' : 'PM';
    if (!o.hour24) { h = h % 12; if (h === 0) h = 12; }
    const pad = (n) => String(n).padStart(2, '0');
    return { h: o.hour24 ? pad(h) : String(h), m: pad(m), s: pad(s), ampm: o.hour24 ? '' : ampm };
  }
  function clockText(d, o = {}) {
    const p = clockParts(d, o);
    return `${p.h}:${p.m}${o.seconds ? ':' + p.s : ''}${p.ampm && o.ampm !== false ? ' ' + p.ampm : ''}`;
  }

  const NUM = ['twelve', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
  /** "quarter past nine", "twenty to six", "nine o'clock" (to the nearest five minutes). */
  function wordsClock(d) {
    let m = Math.round(d.getMinutes() / 5) * 5; let h = d.getHours();
    if (m === 60) { m = 0; h++; }
    const hour = (x) => NUM[x % 12];
    const mins = { 5: 'five', 10: 'ten', 15: 'quarter', 20: 'twenty', 25: 'twenty-five', 30: 'half' };
    if (m === 0) return (h % 24 === 0 ? 'midnight' : h % 24 === 12 ? 'noon' : `${hour(h)} o'clock`);
    if (m <= 30) return `${mins[m]} past ${hour(h)}`;
    return `${mins[60 - m]} to ${hour(h + 1)}`;
  }

  function greeting(d, name) {
    const h = d.getHours();
    const g = h < 5 ? 'Good night' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : h < 22 ? 'Good evening' : 'Good night';
    return name ? `${g}, ${name}` : g;
  }

  function dateText(d, fmt, locale) {
    const loc = locale || undefined;
    switch (fmt) {
      case 'iso': return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      case 'short': return d.toLocaleDateString(loc, { day: '2-digit', month: '2-digit', year: 'numeric' });
      case 'medium': return d.toLocaleDateString(loc, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
      default: return d.toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: 'long' });
    }
  }

  /** Whole days from `now` to `target` (date-only), plus a friendly label. */
  function countdown(target, now) {
    const t = new Date(target); const n = new Date(now);
    if (Number.isNaN(t.getTime())) return null;
    const a = Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()); const b = Date.UTC(n.getFullYear(), n.getMonth(), n.getDate());
    const days = Math.round((a - b) / 86400000);
    const label = days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : days === -1 ? 'Yesterday' : days > 0 ? `in ${days} days` : `${-days} days ago`;
    return { days, label };
  }

  /** 6×7 grid for a month; each cell { date, day, inMonth, today }. */
  function monthGrid(year, month, weekStart = 1, today = new Date()) {
    const first = new Date(year, month, 1);
    const offset = (first.getDay() - weekStart + 7) % 7;
    const cells = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(year, month, 1 - offset + i);
      cells.push({ date: d, day: d.getDate(), inMonth: d.getMonth() === month, today: d.toDateString() === today.toDateString() });
    }
    return cells;
  }
  function weekdayNames(weekStart = 1, locale) {
    const base = new Date(2024, 0, 7); // a Sunday
    return Array.from({ length: 7 }, (_, i) => new Date(2024, 0, 7 + ((i + weekStart) % 7)).toLocaleDateString(locale, { weekday: 'narrow' }) || String(base));
  }

  /** Time in another zone; returns null for an unknown zone. */
  function zoneTime(d, tz, hour24) {
    try {
      const time = d.toLocaleTimeString('en-US', { timeZone: tz, hour: 'numeric', minute: '2-digit', hour12: !hour24 });
      const day = d.toLocaleDateString('en-US', { timeZone: tz, weekday: 'short' });
      const local = d.toLocaleDateString('en-US', { weekday: 'short' });
      const hr = Number(d.toLocaleTimeString('en-US', { timeZone: tz, hour: 'numeric', hour12: false }).replace(/\D/g, '')) % 24;
      return { time, day, otherDay: day !== local, night: hr < 6 || hr >= 20 };
    } catch (e) { return null; }
  }
  function zoneLabel(tz) { return String(tz).split('/').pop().replace(/_/g, ' '); }

  const QUOTES = [
    ['Simplicity is the ultimate sophistication.', 'Leonardo da Vinci'],
    ['The details are not the details. They make the design.', 'Charles Eames'],
    ['Make it work, make it right, make it fast.', 'Kent Beck'],
    ['Well begun is half done.', 'Aristotle'],
    ['What we think, we become.', 'Buddha'],
    ['Quality is not an act, it is a habit.', 'Will Durant'],
    ['The best way out is always through.', 'Robert Frost'],
    ['Little by little, one travels far.', 'J. R. R. Tolkien'],
    ['Done is better than perfect.', 'Sheryl Sandberg'],
    ['Do one thing every day that scares you.', 'Eleanor Roosevelt'],
    ['Stay hungry, stay foolish.', 'Stewart Brand'],
    ['Action is the foundational key to all success.', 'Pablo Picasso'],
    ['It always seems impossible until it is done.', 'Nelson Mandela'],
    ['Less, but better.', 'Dieter Rams'],
    ['Think big, start small, learn fast.', 'Jim Carroll'],
    ['The secret of getting ahead is getting started.', 'Mark Twain'],
    ['Focus is saying no to a hundred other good ideas.', 'Steve Jobs'],
    ['Good design is as little design as possible.', 'Dieter Rams'],
    ['In the middle of difficulty lies opportunity.', 'Albert Einstein'],
    ['You miss 100% of the shots you don’t take.', 'Wayne Gretzky'],
    ['Without data, you are just another person with an opinion.', 'W. Edwards Deming'],
    ['Programs must be written for people to read.', 'Harold Abelson'],
    ['Premature optimization is the root of all evil.', 'Donald Knuth'],
    ['Talk is cheap. Show me the code.', 'Linus Torvalds'],
    ['First, solve the problem. Then, write the code.', 'John Johnson'],
    ['Happiness depends upon ourselves.', 'Aristotle'],
    ['The journey of a thousand miles begins with one step.', 'Lao Tzu'],
    ['Be so good they can’t ignore you.', 'Steve Martin'],
    ['Creativity is intelligence having fun.', 'Albert Einstein'],
    ['A goal without a plan is just a wish.', 'Antoine de Saint-Exupéry'],
    ['Energy and persistence conquer all things.', 'Benjamin Franklin'],
    ['The only way to do great work is to love what you do.', 'Steve Jobs'],
    ['Whatever you are, be a good one.', 'Abraham Lincoln'],
    ['Dream big. Start small. Act now.', 'Robin Sharma'],
    ['Nothing will work unless you do.', 'Maya Angelou'],
    ['Inspiration exists, but it has to find you working.', 'Pablo Picasso'],
    ['Simple things should be simple, complex things should be possible.', 'Alan Kay'],
    ['The best time to plant a tree was 20 years ago. The second best time is now.', 'Proverb'],
    ['Measure twice, cut once.', 'Proverb'],
    ['Slow is smooth, and smooth is fast.', 'Proverb']
  ];
  function quoteOfDay(d) {
    const day = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
    const q = QUOTES[((day % QUOTES.length) + QUOTES.length) % QUOTES.length];
    return { text: q[0], author: q[1] };
  }
  /** Index that changes once per day, for "new gradient every day". */
  function dayIndex(d, n) { const day = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000); return ((day % n) + n) % n; }

  function mmss(sec) { const s = Math.max(0, Math.round(sec)); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; }

  const api = { clockParts, clockText, wordsClock, greeting, dateText, countdown, monthGrid, weekdayNames, zoneTime, zoneLabel, QUOTES, quoteOfDay, dayIndex, mmss };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.OpalTime = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
