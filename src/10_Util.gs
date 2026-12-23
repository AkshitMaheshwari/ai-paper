// ---------- Dates. Everything is stored in UTC milliseconds and reasoned about in IST. ----------
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function ist_(ms) { return new Date(ms + IST); }
function dayKey_(ms) { return ist_(ms).toISOString().slice(0, 10); }
function weekFrom_(start) {
  const end = start + 7 * DAY, a = ist_(start), b = ist_(end - DAY);
  const A = MONTHS[a.getUTCMonth()], B = MONTHS[b.getUTCMonth()], ya = a.getUTCFullYear(), yb = b.getUTCFullYear();
  const label = ya !== yb ? A + ' ' + a.getUTCDate() + ', ' + ya + ' – ' + B + ' ' + b.getUTCDate() + ', ' + yb
    : A !== B ? A + ' ' + a.getUTCDate() + ' – ' + B + ' ' + b.getUTCDate() + ', ' + yb
    : A + ' ' + a.getUTCDate() + '–' + b.getUTCDate() + ', ' + yb;
  return { start: start, end: end, key: dayKey_(start), label: label };
}
/** The latest issue day (Wednesday) at 00:00 IST, up to `now`. */
function edge_(now) {
  const d = ist_(now);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - (d.getUTCDay() + 7 - ISSUE_DAY) % 7) - IST;
}
/** The previous complete week: Wednesday 00:00 IST up to, excluding, this Wednesday 00:00 IST. */
function issueWeek_(now) { return weekFrom_(edge_(now) - 7 * DAY); }
function inWeek_(t, w) { return typeof t === 'number' && t >= w.start && t < w.end; }
/** ISO week (Monday based) that contains the given moment. */
function isoWeek_(ms) {
  const thu = ist_(ms + (3 - (ist_(ms).getUTCDay() + 6) % 7) * DAY), y = thu.getUTCFullYear();
  return y + '-W' + String(Math.floor((thu.getTime() - Date.UTC(y, 0, 1)) / DAY / 7) + 1).padStart(2, '0');
}
function shortDate_(ms) { const d = ist_(ms); return d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()].slice(0, 3); }
function longDate_(ms) { const d = ist_(ms); return WEEKDAYS[d.getUTCDay()] + ', ' + d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()] + ' ' + d.getUTCFullYear(); }
function stamp_(ms) { return ist_(ms).toISOString().slice(0, 16).replace('T', ' ') + ' IST'; }
function nextSend_(now, hour) {
  let t = edge_(now) + hour * HOUR;
  if (t + HOUR <= now) t += 7 * DAY;
  const p = n => String(n).padStart(2, '0') + ':00';
  return longDate_(t) + ', ' + p(hour) + '–' + p(hour + 1) + ' IST';
}

// ---------- Text ----------
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', ndash: '–', mdash: '—', hellip: '…', copy: '©', reg: '®', trade: '™', eacute: 'é', rupee: '₹' };
function decode_(s) {
  return String(s).replace(/&(#x[0-9a-f]{1,6}|#\d{1,7}|[a-z]{2,8});/gi, (m, e) => {
    if (e[0] === '#') {
      const n = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return n > 31 && n < 0x110000 && !(n >= 0xD800 && n < 0xE000) ? String.fromCodePoint(n) : ' ';
    }
    return ENTITIES[e.toLowerCase()] === undefined ? m : ENTITIES[e.toLowerCase()];
  });
}
/** Untrusted markup in, inert single-line text out. */
function clean_(value, max) {
  let s = String(value === null || value === undefined ? '' : value)
    .replace(/<(script|style|svg|figure|iframe|pre|table)\b[\s\S]*?<\/\1\s*>/gi, ' ')
    .replace(/<\/(p|li|h\d|div|blockquote)>|<br\s*\/?>/gi, ' ').replace(/<[^>]*>/g, '');
  s = decode_(decode_(s)).replace(/<\/?[a-z][^>]*>/gi, ' ')
    .replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g, ' ').replace(/\s+/g, ' ').trim();
  return max && s.length > max ? s.slice(0, max - 1).replace(/\s+\S*$/, '') + '…' : s;
}
function esc_(s) { return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]); }
function words_(s) { return String(s || '').split(/\s+/).filter(Boolean).length; }
function sentences_(s) { return (String(s || '').match(/(?:[^.!?…]|[.!?…](?!["”’)]*(?:\s|$)))+(?:[.!?…]+["”’)]*(?=\s|$)|$)/g) || []).map(x => x.trim()).filter(x => words_(x) > 2); }
/** Whole sentences up to `max` words, otherwise a visible cut. */
function excerpt_(s, max) {
  let out = '';
  const list = sentences_(s);
  for (let i = 0; i < list.length; i++) {
    if (words_(out) + words_(list[i]) > max) break;
    out += (out ? ' ' : '') + list[i];
  }
  if (out && /[.!?…]["”’)]*$/.test(out)) return out;
  const w = String(s || '').split(/\s+/).filter(Boolean);
  return w.length <= max ? w.join(' ') : w.slice(0, max).join(' ').replace(/[,;:–—-]$/, '') + '…';
}
function num_(n) { return String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
function plural_(n, one, many) { return num_(n) + ' ' + (Number(n) === 1 ? one : many || one + 's'); }
function quote_(s) { return '“' + String(s).replace(/[“”"]/g, '’') + '”'; }
function hash_(s) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8).map(b => ('0' + (b & 255).toString(16)).slice(-2)).join('');
}

// ---------- URLs. Apps Script has no URL class, so parsing is explicit and strict. ----------
function url_(raw) {
  const m = /^https?:\/\/([a-z0-9](?:[a-z0-9.-]*[a-z0-9])?\.[a-z]{2,24})(\/[^\s<>"'\\`{}|^]*|\?[^\s<>"'\\`{}|^]*|#[^\s<>"'\\`{}|^]*)?$/i.exec(decode_(String(raw || '').trim()));
  if (!m || m[0].length > 1000 || m[1].indexOf('..') >= 0 || /(^|\.)(local|localhost|internal|lan|home|onion)$/i.test(m[1])) return null;
  let rest = m[2] || '/'; const h = rest.indexOf('#'); if (h >= 0) rest = rest.slice(0, h);
  const q = rest.indexOf('?');
  return { host: m[1].toLowerCase(), path: (q < 0 ? rest : rest.slice(0, q)) || '/', query: q < 0 ? '' : rest.slice(q + 1) };
}
const TRACKING = /^(utm_\w+|fbclid|gclid|dclid|msclkid|mc_[ce]id|igshid|ref|ref_src|ref_url|referrer|cmp|cmpid|ncid|guccounter|smid|s_cid|trk|si|_hsenc|_hsmi|at_\w+)$/i;
/** Safe https link with tracking removed. Meaningful IDs such as ?id=123 stay. Empty string = unusable. */
function link_(raw) {
  const u = url_(raw);
  if (!u) return '';
  const medium = /(^|\.)medium\.com$|^netflixtechblog\.com$/.test(u.host);
  const q = u.query.split('&').filter(p => p && !TRACKING.test(p.split('=')[0]) && !(medium && /^source=/.test(p)));
  return 'https://' + u.host + u.path + (q.length ? '?' + q.join('&') : '');
}
/** Comparison key: ignores scheme, www/mobile hosts, trailing slash and parameter order. */
function urlKey_(raw) {
  const u = url_(link_(raw));
  if (!u) return '';
  const host = u.host.replace(/^(www|m|mobile|amp)\./, '').replace(/^twitter\.com$/, 'x.com');
  return host + (u.path.replace(/\/(amp|index\.html?)?$/, '') || '') + (u.query ? '?' + u.query.split('&').sort().join('&') : '');
}
function host_(raw) { const u = url_(raw); return u ? u.host : ''; }

// ---------- Feeds. A small tolerant reader: no DTDs, no external entities, no execution. ----------
function tag_(block, names) {
  for (let i = 0; i < names.length; i++) {
    const m = new RegExp('<' + names[i] + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + names[i] + '\\s*>', 'i').exec(block);
    if (m) { const v = m[1].trim(), c = /^<!\[CDATA\[([\s\S]*?)\]\]>$/.exec(v); return c ? c[1] : /<!\[CDATA\[/.test(v) ? v.replace(/<!\[CDATA\[|\]\]>/g, '') : decode_(v); }
  }
  return '';
}
function parseFeed_(xml, limit) {
  const text = String(xml || '');
  if (!/<(rss|feed|rdf:RDF)\b/i.test(text.slice(0, 5000))) throw new Error('Not an RSS or Atom feed');
  const out = [], re = /<(item|entry)(?:\s[^>]*)?>([\s\S]*?)<\/\1\s*>/gi;
  let m;
  while ((m = re.exec(text)) && out.length < (limit || 120)) {
    const b = m[2];
    let href = '';
    (b.match(/<link\b[^>]*>/gi) || []).forEach(l => {
      const h = /\bhref\s*=\s*["']([^"']+)["']/i.exec(l), r = /\brel\s*=\s*["']([^"']+)["']/i.exec(l);
      if (h && !href && (!r || r[1] === 'alternate')) href = h[1];
    });
    const guid = tag_(b, ['guid']), url = link_(href || clean_(tag_(b, ['link'])) || guid);
    const t = Date.parse(clean_(tag_(b, ['pubDate', 'published', 'dc:date', 'updated'])));
    const title = clean_(tag_(b, ['title']), 180);
    const lead = clean_(tag_(b, ['description', 'summary']), 1200), full = clean_(tag_(b, ['content:encoded', 'content']).slice(0, 12000), 1200);
    const text1 = (words_(lead) >= 14 ? lead : full || lead).replace(/\s*(The post .{3,200} appeared first on .*|Continue reading on .*|Read more\s*»?|\[…\]|\[&hellip;\])$/i, '').replace(/\s*(Via \S+\s*)?Tags: [\w ,.+-]+$/, '').replace(/^(Access|Download|Read)\b[^.]{0,80}\[PDF\]\s*/i, '');
    if (url && title && isFinite(t)) out.push({ url: url, title: title, excerpt: text1.slice(0, 1200), published: t, paywall: /Continue reading on/i.test(lead) });
  }
  return out;
}
