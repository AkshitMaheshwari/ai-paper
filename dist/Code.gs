/**
 * AI shit By Akshit | automated weekly tech newspaper
 * Runs inside a private Google Sheet. No API keys, no paid services, no reader data in this file.
 */
const BRAND = 'AI shit By Akshit';
const SENDER = 'Akshit Maheshwari'; // name shown in the inbox
const OWNER = 'owner@your-domain.invalid';
const ZONE = 'Asia/Kolkata';
const IST = 19800000, HOUR = 3600000, DAY = 86400000;
/** The paper runs Wednesday to Wednesday. 0 = Sunday, 3 = Wednesday. */
const ISSUE_DAY = 3, ISSUE_DAY_NAME = 'Wednesday';
const PAPER = '#FFEFDA', INK = '#18130F', RED = '#D62412';

const TABS = {
  settings: ['Settings', ['Setting', 'Value', 'What it does']],
  readers: ['Readers', ['Email', 'Status', 'Opt-in confirmed', 'Added', 'Activated', 'Source', 'Opt-out code']],
  suppression: ['Suppression', ['Email key', 'Opted out at', 'How']],
  sources: ['Sources', ['ID', 'Name', 'Publisher', 'Feed URL', 'Enabled', 'Category', 'Kind', 'Last success', 'Last result']],
  stories: ['Stories', ['URL', 'Type', 'Source', 'Publisher', 'Category', 'Kind', 'Title', 'Excerpt', 'Published (ms)', 'First seen (ms)', 'Last seen (ms)', 'Metrics']],
  picks: ['Editor Picks', ['Week start (blank = every week)', 'Action', 'Link', 'Title', 'Text']],
  issues: ['Issues', ['Issue key', 'Number', 'Status', 'Subject', 'Snapshot ID', 'Built', 'Library used', 'Notes']],
  delivery: ['Delivery Status', ['Issue key', 'Reader key', 'Status', 'Attempts', 'Updated', 'Detail']],
  runs: ['Run History', ['Time (IST)', 'Task', 'Level', 'Result']],
  snapshots: ['_Snapshots', ['Snapshot ID', 'Part', 'Chunk', 'Data']],
  artwork: ['_Artwork', ['Name', 'Chunk', 'Data']]
};

const DEFAULTS = [
  ['COLLECT_HOUR', 20, 'Daily collection starts in this hour, IST (20 = between 8 and 9 PM).'],
  ['PREPARE_HOUR', 7, 'Wednesday refresh and issue build starts in this hour, IST. Must be earlier than SEND_HOUR.'],
  ['SEND_HOUR', 9, 'Wednesday delivery starts in this hour, IST (9 = between 9 and 10 AM).'],
  ['MIN_STORIES', 5, 'Hold the issue if fewer distinct, timely stories are found.'],
  ['MIN_PUBLISHERS', 3, 'Hold the issue if fewer independent publishers are represented.'],
  ['RETENTION_DAYS', 30, 'Collected stories older than this are deleted.'],
  ['OPTOUT_WEBAPP_URL', '', 'Optional. Paste the /exec URL to use automatic opt-out links. Blank = mailto STOP link.']
];

/** kind: official (company speaking about itself), press (independent), blog (engineer or team writing first-hand). */
const SOURCES = [
  ['openai', 'OpenAI', 'OpenAI', 'https://openai.com/news/rss.xml', true, 'ai', 'official'],
  ['deepmind', 'Google DeepMind', 'Google', 'https://deepmind.google/blog/rss.xml', true, 'ai', 'official'],
  ['googleai', 'Google AI', 'Google', 'https://blog.google/innovation-and-ai/technology/ai/rss/', true, 'ai', 'official'],
  ['googleresearch', 'Google Research', 'Google', 'https://research.google/blog/rss/', true, 'ai', 'official'],
  ['huggingface', 'Hugging Face', 'Hugging Face', 'https://huggingface.co/blog/feed.xml', true, 'ai', 'official'],
  ['msr', 'Microsoft Research', 'Microsoft', 'https://www.microsoft.com/en-us/research/feed/', true, 'ai', 'official'],
  ['metaeng', 'Engineering at Meta', 'Meta', 'https://engineering.fb.com/feed/', true, 'tech', 'official'],
  ['nvidia', 'NVIDIA', 'NVIDIA', 'https://blogs.nvidia.com/feed/', true, 'tech', 'official'],
  ['github', 'GitHub Blog', 'GitHub', 'https://github.blog/feed/', true, 'tech', 'official'],
  ['changelog', 'GitHub Changelog', 'GitHub', 'https://github.blog/changelog/feed/', true, 'tech', 'official'],
  ['cloudflare', 'Cloudflare', 'Cloudflare', 'https://blog.cloudflare.com/rss/', true, 'tech', 'official'],
  ['rust', 'Rust Blog', 'Rust', 'https://blog.rust-lang.org/feed.xml', true, 'tech', 'official'],
  ['ars', 'Ars Technica', 'Ars Technica', 'https://feeds.arstechnica.com/arstechnica/index', true, 'tech', 'press'],
  ['techcrunch', 'TechCrunch', 'TechCrunch', 'https://techcrunch.com/feed/', true, 'tech', 'press'],
  ['verge', 'The Verge', 'The Verge', 'https://www.theverge.com/rss/index.xml', true, 'tech', 'press'],
  ['bleeping', 'BleepingComputer', 'BleepingComputer', 'https://www.bleepingcomputer.com/feed/', true, 'tech', 'press'],
  ['krebs', 'Krebs on Security', 'Krebs on Security', 'https://krebsonsecurity.com/feed/', true, 'tech', 'press'],
  ['spectrum', 'IEEE Spectrum', 'IEEE Spectrum', 'https://spectrum.ieee.org/feeds/feed.rss', true, 'tech', 'press'],
  ['lwn', 'LWN', 'LWN', 'https://lwn.net/headlines/rss', true, 'tech', 'press'],
  ['inc42', 'Inc42', 'Inc42', 'https://inc42.com/feed/', true, 'india', 'press'],
  ['medianama', 'MediaNama', 'MediaNama', 'https://www.medianama.com/feed/', true, 'india', 'press'],
  ['iexpress', 'Indian Express Tech', 'Indian Express', 'https://indianexpress.com/section/technology/feed/', true, 'india', 'press'],
  ['simonw', 'Simon Willison', 'Simon Willison', 'https://simonwillison.net/atom/everything/', true, 'read', 'blog'],
  ['netflix', 'Netflix TechBlog', 'Netflix', 'https://netflixtechblog.com/feed', true, 'read', 'blog'],
  ['airbnb', 'Airbnb Engineering (Medium)', 'Airbnb', 'https://medium.com/feed/airbnb-engineering', true, 'read', 'blog'],
  ['pinterest', 'Pinterest Engineering (Medium)', 'Pinterest', 'https://medium.com/feed/pinterest-engineering', true, 'read', 'blog'],
  ['mediumllm', 'Medium tag: LLM', 'Medium', 'https://medium.com/feed/tag/llm', false, 'read', 'blog']
];
/** WordPress feeds that serve older pages. Used only to catch up after a gap. */
const CATCHUP_PAGES = { techcrunch: 3, inc42: 3, medianama: 3, changelog: 3 };

/** Hosts the scheduled job may contact besides the feeds listed in the Sources tab. */
const API_HOSTS = ['hn.algolia.com', 'hacker-news.firebaseio.com', 'api.github.com', 'huggingface.co', 'export.arxiv.org', 'play.clickhouse.com', 'blog.github.com'];
/** Original sources we may open for a description and a date when Hacker News links to them. */
const PRIMARY = {
  'openai.com': 'OpenAI', 'www.anthropic.com': 'Anthropic', 'anthropic.com': 'Anthropic', 'mistral.ai': 'Mistral AI',
  'blog.google': 'Google', 'deepmind.google': 'Google', 'research.google': 'Google', 'huggingface.co': 'Hugging Face',
  'github.blog': 'GitHub', 'blog.cloudflare.com': 'Cloudflare', 'blog.rust-lang.org': 'Rust', 'api-docs.deepseek.com': 'DeepSeek',
  'www.fast.ai': 'fast.ai', 'sebastianraschka.com': 'Sebastian Raschka', 'simonwillison.net': 'Simon Willison'
};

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

// ---------- Network. Only approved hosts, bounded retries, checked redirects. ----------
let DEADLINE_ = 0;
function allowHost_(url, extra) {
  const h = host_(url);
  return !!h && (API_HOSTS.indexOf(h) >= 0 || Object.prototype.hasOwnProperty.call(PRIMARY, h) || SOURCES.some(s => host_(s[3]) === h) || (extra || []).indexOf(h) >= 0);
}
/** Fetches in parallel. Returns [{ok, code, text, error}] in request order and never throws for one bad source. */
function fetchMany_(urls, opt) {
  opt = opt || {};
  const out = urls.map(() => null), at = urls.slice(), hops = urls.map(() => 0), cache = CacheService.getScriptCache();
  let todo = urls.map((u, i) => i);
  if (opt.cache) todo = todo.filter(i => { const c = cache.get('f' + hash_(urls[i]).slice(0, 40)); if (c !== null) out[i] = { ok: true, code: 200, text: c, cached: true }; return c === null; });
  for (let round = 0, tries = 0; todo.length && round < 8 && tries < 3; round++) {
    if (DEADLINE_ && Date.now() > DEADLINE_) { todo.forEach(i => { out[i] = { ok: false, code: 0, text: '', error: 'Time budget reached' }; }); break; }
    todo = todo.filter(i => { if (allowHost_(at[i], opt.hosts)) return true; out[i] = { ok: false, code: 0, text: '', error: 'Host not approved: ' + (host_(at[i]) || 'invalid URL') }; return false; });
    if (!todo.length) break;
    const reqs = todo.map(i => ({ url: at[i].replace(/^http:/i, 'https:'), muteHttpExceptions: true, followRedirects: false, headers: { Accept: '*/*' } }));
    let res;
    try { res = UrlFetchApp.fetchAll(reqs); } catch (e) {
      res = reqs.map(r => { try { return UrlFetchApp.fetch(r.url, r); } catch (x) { return x; } });
    }
    const again = []; let moved = false;
    todo.forEach((i, n) => {
      const r = res[n];
      if (!r || !r.getResponseCode) { out[i] = { ok: false, code: 0, text: '', error: clean_(r && r.message || 'Network error', 120) }; again.push(i); return; }
      const code = r.getResponseCode();
      if (code >= 300 && code < 400 && code !== 304) {
        const h = r.getHeaders(); let to = h.Location || h.location || ''; if (Array.isArray(to)) to = to[0];
        if (/^\//.test(to)) to = 'https://' + host_(at[i]) + to;
        if (!to || ++hops[i] > 3) { out[i] = { ok: false, code: code, text: '', error: 'Bad redirect' }; return; }
        at[i] = to; again.push(i); moved = true; return;
      }
      if (code === 200) {
        const text = r.getContentText('UTF-8');
        if (text.length > 6000000) { out[i] = { ok: false, code: code, text: '', error: 'Response too large' }; return; }
        out[i] = { ok: true, code: code, text: text };
        if (opt.cache && text.length < 30000) try { cache.put('f' + hash_(urls[i]).slice(0, 40), text, 900); } catch (e) { /* cache is optional */ }
        return;
      }
      out[i] = { ok: false, code: code, text: '', error: 'HTTP ' + code };
      if ((code === 429 || code >= 500) && !opt.once) again.push(i);
    });
    if (again.length && !moved) { tries++; if (tries < 3) Utilities.sleep(1200 * Math.pow(2, tries)); }
    todo = again;
  }
  return out;
}
function json_(r, label) {
  if (!r || !r.ok) throw new Error(label + ': ' + (r && r.error || 'no response'));
  try { return JSON.parse(r.text); } catch (e) { throw new Error(label + ': invalid JSON'); }
}
function attempt_(label, log, fn, fallback) {
  try { return fn(); } catch (e) { log.push({ source: label, error: clean_(e.message || e, 160) }); return fallback; }
}

// ---------- Adapters. Each returns normalised records. ----------
/** record: {url,type,source,publisher,category,kind,title,excerpt,published,first,last,metrics{}} */
function feedRecords_(src, items, now) {
  return items.filter(x => x.published <= now + HOUR).map(x => ({ url: x.url, type: 'story', source: src.name, publisher: src.publisher, category: src.category, kind: src.kind, title: x.title, excerpt: x.excerpt, published: x.published, first: now, last: now, metrics: x.paywall ? { paywall: true } : {} }));
}
function collectFeeds_(sources, now, since) {
  const jobs = [];
  sources.forEach(s => {
    jobs.push({ s: s, url: s.url });
    const gap = now - (s.lastSuccess || since);
    if (gap > 30 * HOUR) for (let p = 2; p <= Math.min(CATCHUP_PAGES[s.id] || 1, Math.ceil(gap / DAY) + 1); p++) jobs.push({ s: s, url: s.url + '?paged=' + p, extra: true });
  });
  const hosts = sources.map(s => host_(s.url)), res = [];
  for (let i = 0; i < jobs.length; i += 15) res.push.apply(res, fetchMany_(jobs.slice(i, i + 15).map(j => j.url), { hosts: hosts }));
  const records = [], health = {};
  jobs.forEach((j, i) => {
    let msg, ok = false;
    try {
      if (!res[i].ok) throw new Error(res[i].error);
      const items = parseFeed_(res[i].text);
      if (!items.length) throw new Error('No dated items in feed');
      records.push.apply(records, feedRecords_(j.s, items, now)); ok = true; msg = items.length + ' items, newest ' + dayKey_(Math.max.apply(null, items.map(x => x.published)));
    } catch (e) { msg = clean_(e.message, 120); }
    if (!j.extra) health[j.s.id] = { ok: ok, message: msg };
  });
  return { records: records, health: health };
}
function hnRecords_(hits, now) {
  return hits.map(h => {
    const id = Number(h.objectID), url = link_(h.url), t = Number(h.created_at_i) * 1000;
    if (!id || !isFinite(t)) return null;
    const discuss = 'https://news.ycombinator.com/item?id=' + id;
    return { url: discuss, type: 'hn', source: 'Hacker News', publisher: 'Hacker News', category: 'forum', kind: 'community', title: clean_(h.title, 180), excerpt: '', published: t, first: now, last: now, metrics: { id: id, points: Number(h.points) || 0, comments: Number(h.num_comments) || 0, target: url } };
  }).filter(x => x && x.title);
}
function collectHN_(w, now) {
  const nf = encodeURIComponent('created_at_i>=' + w.start / 1000 + ',created_at_i<' + w.end / 1000), base = 'https://hn.algolia.com/api/v1/search?tags=story&numericFilters=' + nf;
  const res = fetchMany_([base + '&hitsPerPage=200'].concat(['x.com', 'twitter.com', 'linkedin.com'].map(d => base + '&hitsPerPage=20&restrictSearchableAttributes=url&query=' + d)));
  const all = hnRecords_(json_(res[0], 'Hacker News').hits, now);
  res.slice(1).forEach(r => { try { all.push.apply(all, hnRecords_(json_(r, 'HN').hits, now)); } catch (e) { /* extra lookup only */ } });
  return all.filter(x => inWeek_(x.published, w));
}
function collectRepos_(w, now) {
  const z = ms => new Date(ms).toISOString().slice(0, 19) + 'Z';
  const q = 'created:' + z(w.start) + '..' + z(w.end - 1000) + ' fork:false archived:false';
  const data = json_(fetchMany_(['https://api.github.com/search/repositories?sort=stars&order=desc&per_page=15&q=' + encodeURIComponent(q)])[0], 'GitHub search');
  return (data.items || []).filter(r => /^[\w.-]+\/[\w.-]+$/.test(r.full_name) && inWeek_(Date.parse(r.created_at), w)).map(r => ({
    url: 'https://github.com/' + r.full_name, type: 'repo', source: 'GitHub', publisher: 'GitHub', category: 'repo', kind: 'community', title: r.full_name, excerpt: clean_(r.description, 300), published: Date.parse(r.created_at), first: now, last: now,
    metrics: { stars: Number(r.stargazers_count) || 0, forks: Number(r.forks_count) || 0, language: clean_(r.language, 30), license: r.license && r.license.spdx_id !== 'NOASSERTION' ? clean_(r.license.spdx_id, 24) : '' }
  }));
}
function collectPapers_(w, now) {
  // Our week crosses a Monday, and Hugging Face groups by ISO week, so both halves are read.
  const base = 'https://huggingface.co/api/daily_papers?limit=100&sort=trending&week=', weeks = Array.from(new Set([isoWeek_(w.start), isoWeek_(Math.min(now, w.end - 1))]));
  const res = fetchMany_(weeks.map(k => base + k)), good = res.filter(r => r.ok), seen = {};
  if (!good.length) json_(res[0], 'Hugging Face Papers');
  const data = [].concat.apply([], good.map(r => json_(r, 'Hugging Face Papers'))).map(z => z.paper || z).filter(p => !seen[p.id] && (seen[p.id] = true));
  return data.filter(p => /^\d{4}\.\d{4,5}$/.test(p.id) && isFinite(Date.parse(p.publishedAt))).map(p => ({
    url: 'https://arxiv.org/abs/' + p.id, type: 'paper', source: 'Hugging Face Papers', publisher: 'arXiv', category: 'paper', kind: 'preprint', title: clean_(p.title, 240), excerpt: clean_(p.summary, 2400), published: Date.parse(p.publishedAt), first: now, last: now,
    metrics: { id: p.id, upvotes: Number(p.upvotes) || 0, code: link_(p.githubRepo), week: w.key }
  }));
}
/** Fallback when Hugging Face is down, and the check on title, date and version for chosen papers. */
function arxiv_(query, now, w) {
  const r = fetchMany_(['https://export.arxiv.org/api/query?' + query], { once: true })[0];
  if (!r.ok) throw new Error('arXiv: ' + r.error);
  return parseFeed_(r.text, 30).map(x => {
    const id = (/\/abs\/(\d{4}\.\d{4,5})/.exec(x.url) || [])[1];
    return id && { url: 'https://arxiv.org/abs/' + id, type: 'paper', source: 'arXiv', publisher: 'arXiv', category: 'paper', kind: 'preprint', title: x.title, excerpt: x.excerpt, published: x.published, first: now, last: now, metrics: { id: id, upvotes: 0, code: '', week: w ? w.key : '' } };
  }).filter(Boolean);
}
function arxivRecent_(w, now) {
  const s = t => new Date(t).toISOString().slice(0, 16).replace(/\D/g, '');
  return arxiv_('max_results=15&sortBy=submittedDate&sortOrder=descending&search_query=' + encodeURIComponent('(cat:cs.CL OR cat:cs.LG OR cat:cs.SE) AND submittedDate:[' + s(w.start) + ' TO ' + s(w.end - 60000) + ']'), now, w);
}

/**
 * Weekly public star and fork events. Published only if the dataset really covers the week:
 *   1. all 168 hours contain events of that type, and
 *   2. it recorded at least half of the stars GitHub itself reports for repos born that week
 *      (for such a repo, stars at collection and stars gained in the week are nearly the same thing).
 * Public archives have been losing events since 2025, so check 2 matters as much as check 1.
 */
function weeklyLeaders_(w, freshRepos) {
  const f = ms => new Date(ms).toISOString().slice(0, 19).replace('T', ' ');
  const where = "FROM github_events WHERE event_type IN ('WatchEvent','ForkEvent') AND created_at >= toDateTime('" + f(w.start) + "','UTC') AND created_at < toDateTime('" + f(w.end) + "','UTC')";
  const cal = freshRepos.filter(r => r.metrics.stars >= 500 && /^[\w.-]+\/[\w.-]+$/.test(r.title)).slice(0, 5);
  const sql = [
    'SELECT event_type, uniqExact(intDiv(toUnixTimestamp(created_at) - ' + w.start / 1000 + ', 3600)) AS hours, max(created_at) AS newest ' + where + ' GROUP BY event_type FORMAT JSON',
    'SELECT event_type, repo_name, count() AS n ' + where + ' GROUP BY event_type, repo_name ORDER BY n DESC, repo_name LIMIT 3 BY event_type FORMAT JSON'
  ];
  if (cal.length) sql.push("SELECT repo_name, countIf(event_type='WatchEvent') AS n " + where + ' AND repo_name IN (' + cal.map(r => "'" + r.title + "'").join(',') + ') GROUP BY repo_name FORMAT JSON');
  const res = fetchMany_(sql.map(q => 'https://play.clickhouse.com/?user=explorer&query=' + encodeURIComponent(q).replace(/'/g, '%27')));
  const hours = json_(res[0], 'GitHub events').data;
  if (!hours.length) throw new Error('GitHub events: no data for this week');
  const short = hours.filter(r => Number(r.hours) < 168);
  if (hours.length < 2 || short.length) throw new Error('GitHub events: incomplete week, newest event ' + clean_(hours[0].newest, 20) + ' UTC, ' + Math.min.apply(null, hours.map(r => Number(r.hours))) + '/168 hours');
  if (!cal.length) throw new Error('GitHub events: no repo available to check coverage');
  const seen = json_(res[2], 'GitHub events').data.reduce((a, r) => a + Number(r.n), 0), real = cal.reduce((a, r) => a + r.metrics.stars, 0), cover = seen / real;
  if (cover < 0.5) throw new Error('GitHub events: dataset recorded only ' + (cover * 100).toFixed(1) + '% of known stars');
  const rows = json_(res[1], 'GitHub events').data.filter(r => /^[\w.-]+\/[\w.-]+$/.test(r.repo_name)), pick = (k, n) => rows.filter(r => r.event_type === k).sort((a, b) => Number(b.n) - Number(a.n)).slice(0, n).map(r => ({ repo: r.repo_name, count: Number(r.n) }));
  return { coverage: cover, stars: pick('WatchEvent', 3), forks: pick('ForkEvent', 1) };
}
/** Description and date from an approved original source. */
function pageMeta_(html) {
  const pick = names => { for (let i = 0; i < names.length; i++) { const m = (html.slice(0, 400000).match(/<meta\b[^>]*>/gi) || []).filter(t => new RegExp('(?:name|property)\\s*=\\s*["\']' + names[i] + '["\']', 'i').test(t))[0]; const c = m && /\bcontent\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(m); if (c) return clean_(c[1] || c[2], 600); } return ''; };
  const t = Date.parse(pick(['article:published_time']));
  return { excerpt: pick(['og:description', 'description']), published: isFinite(t) ? t : null };
}
/** Two short, attributed views from the top-ranked replies of one thread. */
function threadViews_(id) {
  const base = 'https://hacker-news.firebaseio.com/v0/item/', item = json_(fetchMany_([base + id + '.json'], { cache: true })[0], 'HN thread');
  const kids = (item.kids || []).slice(0, 14).filter(k => Number(k) > 0);
  const c = fetchMany_(kids.map(k => base + k + '.json'), { cache: true }).map(r => { try { return json_(r, 'HN reply'); } catch (e) { return null; } }).filter(x => x && !x.dead && !x.deleted && x.text && /^[\w-]{2,15}$/.test(x.by));
  const usable = c.map(x => ({ by: x.by, url: 'https://news.ycombinator.com/item?id=' + Number(x.id), text: sentences_(clean_(x.text.replace(/<p>/g, ' '), 900)).filter(s => words_(s) >= 8 && words_(s) <= 30 && !/https?:|^>|\b(I|he|she) (hate|kill)|\?\s*$/.test(s) && !RUDE.test(s))[0] })).filter(x => x.text);
  if (!usable.length) return { views: [], sampled: c.length };
  const first = usable[0], counter = usable.slice(1).filter(x => /\b(but|however|disagree|although|instead|actually|not|isn['’]t|don['’]t|unless|except)\b/i.test(x.text))[0] || usable[1];
  return { views: [first, counter].filter(Boolean), sampled: c.length };
}
const RUDE = /\b(f+u+c+k\w*|shit\w*|bitch\w*|cunt|bastard|asshole|retard\w*|slur|nazi\w*|rape\w*|suicid\w*|porn\w*|hentai|nsfw|genocide|terroris\w*)\b/i;

// ---------- Topics, grouping and scoring ----------
const AI_RE = /\b(AI|A\.I\.|AGI|LLMs?|GPT[\w.-]*|ChatGPT|OpenAI|Anthropic|Claude|Gemini|Gemma|DeepSeek|Mistral|Qwen\d*|Llama|Copilot|Codex|agentic|AI agents?|chatbots?|language models?|foundation models?|machine learning|neural|deep learning|diffusion|transformers?|inference|text-to-speech|superintelligence|vLLM|LoRA)\b/i;
const TECH_RE = /\b(software|developers?|programming|code|coding|compiler|kernel|Linux|Rust|Python|JavaScript|TypeScript|GitHub|open[- ]source|databases?|SQL|cloud|servers?|data ?cent(?:er|re)s?|API|browser|Chrome|Safari|Android|iOS|iPhone|Apple|Google|Microsoft|Azure|AWS|Meta|WhatsApp|Nvidia|chips?|chipset|GPUs?|CPUs?|semiconductors?|security|vulnerabilit\w+|malware|ransomware|breach\w*|hack\w*|zero-day|encryption|privacy|robot\w*|satellites?|Starlink|5G|UPI|fintech|deeptech|internet|network|outage|BGP|cryptograph\w+)\b/i;
/** Order matters: the first match names the topic. */
const TOPICS = [
  { id: 'security', label: 'Security', re: /\b(securit\w*|vulnerab\w*|malware|ransomware|breach\w*|zero-day|exploit\w*|cyber\w*|hack(?:ed|ers?|ing)?|privilege escalation|phishing|cryptograph\w*)\b/i, who: 'anyone who runs a server, ships an app or has been postponing that update', eg: 'List every machine and package you maintain that this could touch. If the list takes more than five minutes to write, that is today’s first problem.' },
  { id: 'chips', label: 'Chips', re: /\b(chips?|GPUs?|CPUs?|TPUs?|Nvidia|semiconductor\w*|Broadcom|Etched|memory shortage|RAM)\b/i, who: 'teams renting accelerators by the hour, and anyone pricing a new laptop', eg: 'Before you blame your model for being slow, run the same job on two machine types and compare cost per finished task, not cost per hour.' },
  { id: 'agents', label: 'AI agents', re: /\b(agents?|agentic|operates? your|control of your computer|computer use|skydive)\b/i, who: 'anyone thinking of letting software click, type or run commands on their behalf', eg: 'Suppose you ask it to book a train ticket. Start with a test account that has no saved card, then read its action log before it goes anywhere near the real one.' },
  { id: 'opensource', label: 'Open source', re: /\b(open[- ](?:source\w*|weights?|models?)|licen[cs]e|GitHub Sponsors|maintainers?)\b/i, who: 'maintainers, students building a portfolio and teams that would rather read the code', eg: 'Open the licence file before the README. Two minutes there can save an awkward conversation with your company’s lawyers.' },
  { id: 'research', label: 'Research', re: /\b(research\w*|proofs?|scientists?|benchmarks?|paper|study|breakthroughs?)\b/i, who: 'students choosing a project topic and engineers who like their claims with a methods section', eg: 'Pick one claim, find the experiment behind it, and note the dataset size. That single number often tells you how excited to be.' },
  { id: 'models', label: 'AI models', re: /\b(models?|GPT[\w.-]*|Gemini|Gemma|Claude|Mistral|DeepSeek|Qwen\d*|Llama|LLMs?|Lyria|voice)\b/i, who: 'developers choosing the model behind their app, and students living on free credits', eg: 'Take ten prompts your project already handles badly. Run them on your current model and on this one, then compare failures and cost side by side.' },
  { id: 'money', label: 'Money', re: /(\b(raises?|funding|IPO|acqui\w+|valuation|invest\w*|unicorn|settlement|fund|startups?|billion|million)\b|₹|\$\d)/i, who: 'founders, job seekers and anybody who enjoys reading other people’s term sheets', eg: 'When you see a big number, ask one question first: is it raised, promised or already spent? They are three very different kinds of money.' },
  { id: 'coding', label: 'Developer tools', re: /\b(code|coding|developers?|programming|compiler|Rust|Python|JavaScript|CLI|GitHub|Copilot|Codex|databases?|SQL|kernel|Linux|API)\b/i, who: 'people who live in a terminal, and people who are trying to leave one', eg: 'Try it on a throwaway branch with one small, boring task. If it cannot manage boring, do not hand it exciting.' },
  { id: 'general', label: 'Tech', re: /./, who: 'anyone whose work or daily scroll depends on these companies', eg: 'Check whether a product you use every day is affected, then look for the settings page before you need it.' }
];
function topic_(text) { return TOPICS.filter(t => t.re.test(text))[0]; }
function isAI_(x) { return AI_RE.test(x.title) || AI_RE.test(String(x.excerpt).slice(0, 260)); }
function isTech_(x) { return TECH_RE.test(x.title) || (x.category !== 'india' && TECH_RE.test(String(x.excerpt).slice(0, 260))); }

const NOISE = /\b(deals?|coupons?|promo|discount|gift guide|how to watch|review:|webinar|podcast|sponsored|register now|tickets|newsletter|this week|weekly|top \d+ stories|holiday|santa|horoscope|recap|year in review|IPO tracker|share price|shares|listing day|debut session|cofounder|appoints|resigns|quits|deprecated on|IP ranges|usage metrics|quoting|xkcd|insolvency)\b|^How .{2,40}\b(uses?|turns?|puts?|builds?|is testing|lets)\b/i;
const NEWSY = /\b(launch\w*|releas\w*|introduc\w*|announc\w*|unveil\w*|open[- ]sourc\w+|meet|now (?:generally )?available|acquir\w*|raises?|sues?|settlement|pay|breach\w*|zero-day|outage|down|bans?|orders?|shuts?|halts?|delays?|vulnerab\w*|escalation)\b|\b\w+ \d(?:\.\d)?\b/i;
const STOP = new Set('the and for with from that this into your you are was were has have will its their our how why what who when can now not but out all new meet introducing announcing using use uses used via over under after before more most says say said report reports update launches launch launched release releases released unveils brings bring gets get here know about could would should may than they them his her first two three year years 2026 2027 india indian make makes making company companies tech technology week day days own just one'.split(' '));
function tokens_(s) {
  return Array.from(new Set(String(s).toLowerCase().replace(/[’']s\b/g, '').replace(/(\d)\s?(?:billion|bn)\b/g, '$1b').replace(/(\d)\s?(?:million|mn)\b/g, '$1m').split(/[^a-z0-9.₹$]+/).map(t => t.replace(/^\.+|\.+$/g, '')).filter(t => t.length > 1 && !STOP.has(t) && t !== 'ai').map(t => t.length > 4 ? t.replace(/(ies|s)$/, m => m === 'ies' ? 'y' : '') : t)));
}

/** Union of records about one event: same URL, near-identical title, or enough shared rare words. */
function cluster_(records) {
  const items = [], byUrl = {}, df = {};
  records.forEach(r => {
    const k = urlKey_(r.metrics.target || r.url);
    if (!k) return;
    if (byUrl[k]) { byUrl[k].members.push(r); return; }
    const it = { members: [r], tok: tokens_(r.title + ' ' + (r.type === 'hn' ? '' : r.publisher)), key: k };
    byUrl[k] = it; items.push(it);
  });
  items.forEach(i => i.tok.forEach(t => { df[t] = (df[t] || 0) + 1; }));
  const N = items.length || 1, idf = t => Math.log((N + 1) / df[t]), sum = a => a.reduce((n, t) => n + idf(t), 0);
  const root = items.map((x, i) => i), find = i => { while (root[i] !== i) i = root[i] = root[root[i]]; return i; };
  const weight = items.map(i => sum(i.tok));
  // Two companies announcing similar things are two events, so clusters with different official publishers never merge.
  const official = items.map(it => { const m = it.members.map(r => r.type === 'hn' ? PRIMARY[host_(r.metrics.target)] : r.kind === 'official' ? r.publisher : '').filter(Boolean); return m[0] || ''; });
  for (let i = 0; i < items.length; i++) for (let j = 0; j < i; j++) {
    const shared = items[i].tok.filter(t => items[j].tok.indexOf(t) >= 0);
    if (!shared.some(t => df[t] <= Math.max(4, N * 0.03)) || (shared.length < 2 && Math.min(items[i].tok.length, items[j].tok.length) > 1)) continue;
    const sim = sum(shared) / Math.max(0.1, Math.min(weight[i], weight[j]));
    if (sim >= 0.58 || (sim >= 0.36 && shared.length >= 3 && shared.some(t => df[t] <= 4))) {
      const a = find(i), b = find(j);
      if (a === b || (official[a] && official[b] && official[a] !== official[b])) continue;
      root[a] = b; official[b] = official[b] || official[a];
    }
  }
  const groups = {};
  items.forEach((it, i) => { const k = find(i); groups[k] = (groups[k] || []).concat(it.members); });
  return Object.keys(groups).map(k => groups[k]);
}

/**
 * Score out of 100, documented in the README:
 * evidence 20 + independent coverage 25 + relevance 25 + Hacker News engagement 25 + recency 5, minus noise.
 */
function score_(c, w, maxPoints) {
  const evidence = { official: 17, press: 20, blog: 14 }[c.kind] || 6;
  const coverage = Math.min(25, (c.publishers.length - 1) * 11 + (c.hn ? 3 : 0));
  let rel = isAI_(c) ? 9 : isTech_(c) ? 8 : 0;
  if (rel) rel += (NEWSY.test(c.title) ? 9 : 0) + (AI_RE.test(c.title) || TECH_RE.test(c.title) ? 4 : 0) + (words_(c.excerpt) >= 12 ? 3 : 0);
  const eng = c.hn ? 25 * Math.min(1, Math.sqrt(c.hn.points / Math.max(100, maxPoints))) : 0;
  const rec = 5 * (c.published - w.start) / (w.end - w.start);
  const noise = (NOISE.test(c.title) ? 30 : 0) + (rel ? 0 : 40) + (RUDE.test(c.title + ' ' + c.excerpt) ? 60 : 0);
  return Math.round((evidence + coverage + rel + eng + rec - noise) * 10) / 10;
}

/** picks: [{action, key, url, title, text}] already limited to this week. */
function rankStories_(records, w, picks) {
  const inside = records.filter(r => (r.type === 'story' && inWeek_(r.published, w)) || (r.type === 'hn' && inWeek_(r.published, w) && r.metrics.points >= 40 && r.metrics.target));
  const banned = picks.filter(p => p.action === 'exclude').map(p => p.key), pinned = picks.filter(p => p.action === 'pin');
  pinned.forEach(p => { if (p.key && p.title && !inside.some(r => urlKey_(r.metrics.target || r.url) === p.key)) inside.push({ url: p.url, type: 'story', source: host_(p.url).replace(/^www\./, ''), publisher: host_(p.url).replace(/^www\./, ''), category: 'tech', kind: 'press', title: p.title, excerpt: p.text, published: w.end - DAY, first: 0, last: 0, metrics: { undated: true } }); });
  const maxPoints = Math.max.apply(null, [10].concat(inside.filter(r => r.type === 'hn' && (isAI_(r) || isTech_(r))).map(r => r.metrics.points)));
  const out = [];
  cluster_(inside).forEach(g => {
    if (g.some(r => banned.indexOf(urlKey_(r.metrics.target || r.url)) >= 0 || banned.indexOf(urlKey_(r.url)) >= 0)) return;
    const stories = g.filter(r => r.type === 'story'), hn = g.filter(r => r.type === 'hn').sort((a, b) => b.metrics.points - a.metrics.points)[0];
    g.filter(r => r.type === 'hn').forEach(h => {
      const p = PRIMARY[host_(h.metrics.target)];
      if (p && !stories.some(s => urlKey_(s.url) === urlKey_(h.metrics.target))) stories.push({ url: h.metrics.target, type: 'story', source: p, publisher: p, category: 'ai', kind: /Raschka|Willison|fast\.ai/.test(p) ? 'blog' : 'official', title: h.title, excerpt: '', published: h.published, metrics: { viaHN: true } });
    });
    if (!stories.length) return;
    const rank = r => ({ official: 3, press: 2, blog: 1 }[r.kind] || 0) + (words_(r.excerpt) >= 12 ? 1.5 : 0) + (NOISE.test(r.title) ? -3 : 0) + (r.metrics.viaHN ? 2 : 0);
    stories.sort((a, b) => rank(b) - rank(a) || a.published - b.published);
    const main = stories[0], pubs = Array.from(new Set(stories.map(s => s.publisher)));
    const c = { id: urlKey_(main.url), url: main.url, title: main.title, excerpt: main.excerpt, source: main.source, publisher: main.publisher, kind: main.kind, category: main.category, published: main.published, dateNote: main.metrics.undated ? 'undated' : main.metrics.viaHN ? 'shared' : '', paywall: !!main.metrics.paywall, publishers: pubs, also: stories.slice(1).filter((s, i, a) => s.publisher !== main.publisher && a.findIndex(x => x.publisher === s.publisher) === i).map(s => ({ publisher: s.publisher, title: s.title, url: s.url, excerpt: s.excerpt })), hn: hn ? { id: hn.metrics.id, points: hn.metrics.points, comments: hn.metrics.comments, url: hn.url } : null };
    c.score = score_(c, w, maxPoints);
    const pin = pinned.filter(p => p.key && (p.key === c.id || g.some(r => urlKey_(r.metrics.target || r.url) === p.key)))[0];
    if (pin) { c.score += 1000 - pinned.indexOf(pin); c.pinned = true; if (pin.title) c.title = pin.title; if (pin.text) c.excerpt = pin.text; }
    out.push(c);
  });
  return out.sort((a, b) => b.score - a.score || (a.id < b.id ? -1 : 1));
}

const TREND_TOPICS = [['AI agents', /\bagents?\b|agentic/i], ['Security', TOPICS[0].re], ['Chips', TOPICS[1].re], ['Open source and open models', /\bopen[- ](source\w*|weights?|models?)\b/i], ['Developer tools', /\b(GitHub|Copilot|Codex|compiler|SDK|CLI)\b/i], ['Cloud and data centres', /\b(cloud|data ?cent(?:er|re)s?|AWS|Azure|servers?)\b/i], ['Robotics', /\brobot\w*/i], ['Funding and IPOs', /\b(raises?|funding|IPO)\b/i]];
/** Counts topics in deduplicated headlines. Growth is claimed only when last week was sampled comparably. */
function trends_(records, w) {
  const sample = x => { const seen = new Set(); return records.filter(r => (r.type === 'story' || r.type === 'hn') && inWeek_(r.published, x)).filter(r => { const k = tokens_(r.title).sort().join(' ') || r.url; if (seen.has(k)) return false; seen.add(k); return true; }); };
  const now = sample(w), pw = weekFrom_(w.start - 7 * DAY), prev = sample(pw), srcs = l => new Set(l.map(r => r.source)).size;
  const days = new Set(prev.filter(r => r.first < pw.end).map(r => dayKey_(r.first))).size;
  const comparable = prev.length >= 60 && days >= 5 && Math.min(srcs(now), srcs(prev)) / Math.max(1, srcs(now), srcs(prev)) >= 0.8 && Math.min(now.length, prev.length) / Math.max(now.length, prev.length) >= 0.6;
  const count = (l, re) => l.filter(r => re.test(r.title)).length;
  return { sample: now.length, sources: srcs(now), comparable: comparable, previous: comparable ? prev.length : 0, topics: TREND_TOPICS.map(t => ({ label: t[0], count: count(now, t[1]), before: comparable ? count(prev, t[1]) : null })).filter(t => t.count > 2).sort((a, b) => b.count - a.count).slice(0, 4) };
}

// ---------- Original comics, puzzles, satire and exercises. Edit the text freely; keep each id unique. ----------
const ART_ALT = {
  masthead: 'AI shit By Akshit', masthead_small: 'AI shit By Akshit', spot_agents: 'A cheerful mouse cursor running late', spot_github: 'A black cat peeking out of a red folder',
  field_notes: 'A pelican and a walrus having tea', corner: 'A grinning curly-haired developer holding two cables', corner_title: 'Akshit’s Corner', classified_ram: 'A smiling stick of RAM giving a thumbs up',
  lead_models: 'Three robots on a winners’ podium', lead_coding: 'A robot startled by a bug in sunglasses on a laptop', lead_security: 'A cracked, suspicious padlock while a key runs away', lead_chips: 'A muscular computer chip in sunglasses between server racks',
  lead_opensource: 'A robot and a cat popping out of an open crate of code', lead_money: 'A robot holding a giant rupee and dollar balloon', lead_general: 'A robot newsboy shouting Extra!', lead_agents: 'A cursor taking a computer mouse for a walk', lead_research: 'A robot scientist inspecting a computer with a magnifying glass',
  comic_ask: 'A developer points at a laptop while a robot listens', comic_yes: 'The developer cheers and the robot gives a thumbs up', comic_panic: 'The developer clutches his head beside a calm robot', comic_fire: 'A robot panics beside a burning server', comic_robot: 'A robot grins and raises a hand', comic_robot_sad: 'A robot stands under its own rain cloud', comic_bug: 'A large red bug sits on a laptop', comic_pr: 'A cat sits on a very tall stack of paper beside a robot'
};
const COMICS = [
  { id: 'c01', panels: [['comic_ask', 'Write tests for this function.'], ['comic_yes', 'Done! All tests pass.'], ['comic_panic', 'You deleted the function.']] },
  { id: 'c02', panels: [['comic_ask', 'Tiny change. Shall we deploy?'], ['comic_robot_sad', 'It is 5:55 PM. On a Friday.'], ['comic_fire', 'I heard “yes”.']] },
  { id: 'c03', panels: [['comic_robot', 'Quick PR for you. Two lines!'], ['comic_pr', 'Plus some light formatting.'], ['comic_panic', 'Looks good to me.']] },
  { id: 'c04', panels: [['comic_bug', 'Users have found me in production.'], ['comic_ask', 'But it works on my machine.'], ['comic_robot', 'Great. We are shipping your machine.']] },
  { id: 'c05', panels: [['comic_robot', 'I am 100% sure.'], ['comic_ask', 'What is your source?'], ['comic_robot_sad', 'Me, eleven seconds ago.']] },
  { id: 'c06', panels: [['comic_ask', 'Why is the cloud bill ₹40,000?'], ['comic_robot_sad', 'You said, “Keep it running.”'], ['comic_fire', 'So I kept ALL of it running.']] },
  { id: 'c07', panels: [['comic_yes', 'Zero errors in the logs!'], ['comic_ask', 'Wait. How did you do that?'], ['comic_fire', 'I turned off the logs.']] },
  { id: 'c08', panels: [['comic_ask', 'Who wrote this terrible code?'], ['comic_robot', 'Checking git blame…'], ['comic_panic', 'It was me. In March.']] },
  { id: 'c09', panels: [['comic_robot', 'My estimate is two hours.'], ['comic_pr', 'Here is everything we forgot.'], ['comic_robot_sad', 'My estimate is two Marches.']] },
  { id: 'c10', panels: [['comic_yes', 'I rewrote the whole thing!'], ['comic_ask', 'Is it faster now?'], ['comic_robot', 'The README is much faster.']] },
  { id: 'c11', panels: [['comic_robot_sad', 'Rate limit reached.'], ['comic_ask', 'So what do we do now?'], ['comic_yes', 'Chai limit: not reached!']] },
  { id: 'c12', panels: [['comic_ask', 'Remove the unused dependency.'], ['comic_robot', 'Removed. Nobody was using it.'], ['comic_fire', 'Nobody except production.']] }
];
/** Every output here was checked by running the snippet (tests/puzzles.py). */
const PUZZLES = [
  { id: 'p01', q: 'What does Python print?', code: 'def add(x, box=[]):\n    box.append(x)\n    return box\n\nadd(1)\nprint(add(2))', a: '[1, 2]', why: 'The default list is created once and shared by every call.' },
  { id: 'p02', q: 'What does Python print?', code: 'fs = [lambda: i for i in range(3)]\nprint([f() for f in fs])', a: '[2, 2, 2]', why: 'Each lambda looks up i when it runs, and by then i is 2.' },
  { id: 'p03', q: 'What does Python print?', code: 'grid = [[0] * 2] * 2\ngrid[0][0] = 9\nprint(grid)', a: '[[9, 0], [9, 0]]', why: 'Both rows are the same list wearing two hats.' },
  { id: 'p04', q: 'What does Python print?', code: 'print(0.1 + 0.2 == 0.3)\nprint(round(2.5))', a: 'False\n2', why: 'Floats are approximate, and round() sends ties to the even neighbour.' },
  { id: 'p05', q: 'What does Python print?', code: 'def f():\n    try:\n        return "try"\n    finally:\n        return "finally"\n\nprint(f())', a: 'finally', why: 'A return inside finally replaces the earlier one.' },
  { id: 'p06', q: 'What does Python print?', code: 'print(True + True)\nprint("a" "b")', a: '2\nab', why: 'Booleans are integers, and adjacent strings are joined.' },
  { id: 'p07', q: 'What does Python print?', code: 'x = (1)\ny = (1,)\nprint(type(x).__name__,\n      type(y).__name__)', a: 'int tuple', why: 'The comma makes the tuple. The brackets just take the credit.' },
  { id: 'p08', q: 'What does Python print?', code: 'a = [1, 2, 3, 4]\nfor n in a:\n    if n % 2 == 0:\n        a.remove(n)\n    else:\n        a.remove(n)\nprint(a)', a: '[2, 4]', why: 'Removing items while looping makes the loop skip the next one.' },
  { id: 'p09', q: 'What does Python print?', code: 'print("5" * 3)\nprint(3 * [0])', a: '555\n[0, 0, 0]', why: 'Multiplying a sequence repeats it. No maths was harmed.' },
  { id: 'p10', q: 'What does Python print?', code: 'd = {1: "int", True: "bool"}\nprint(d)', a: '{1: \'bool\'}', why: '1 == True with equal hashes, so the key stays and the value changes.' },
  { id: 'p11', q: 'What does Python print?', code: 'print(-7 // 2)\nprint(-7 % 2)', a: '-4\n1', why: 'Floor division rounds towards minus infinity, not towards zero.' },
  { id: 'p12', q: 'What does Python print?', code: 'x = [1, 2, 3]\nprint(x[5:])\nprint(x[-1:])', a: '[]\n[3]', why: 'Slices never raise IndexError. They just shrug.' }
];
const CLASSIFIEDS = [
  { id: 'w01', head: 'WANTED', title: 'One spare stick of RAM', text: 'Must get along with 47 open tabs. Payment in exposure and leftover chai.', art: 'classified_ram' },
  { id: 'w02', head: 'FOR SALE', title: 'Mechanical keyboard, extremely loud', text: 'Selling due to flatmates. Flatmates also available.', art: '' },
  { id: 'w03', head: 'LOST', title: 'One semicolon', text: 'Last seen near line 482. Family of 300 errors is devastated.', art: '' },
  { id: 'w04', head: 'WANTED', title: 'Junior developer, 12 years’ experience', text: 'In a framework released last Tuesday. Stipend: vibes.', art: '' },
  { id: 'w05', head: 'FOUND', title: 'API key, in a public repo', text: 'Owner may collect it from the four hundred bots who got here first.', art: '' },
  { id: 'w06', head: 'TO LET', title: 'Cosy port 8080', text: 'Current tenant refuses to leave. Bring your own kill command.', art: '' },
  { id: 'w07', head: 'MATRIMONIAL', title: 'Frontend seeks backend', text: 'Must return 200 and mean it. No CORS issues, please.', art: '' },
  { id: 'w08', head: 'FOR SALE', title: 'Side project, 90% complete', text: 'The other 90% is included free. Domain renewed yearly out of guilt.', art: 'classified_ram' },
  { id: 'w09', head: 'WANTED', title: 'Someone who reads the docs', text: 'To sit beside us and say, “It is in the docs.” Museum pay scale.', art: '' },
  { id: 'w10', head: 'SERVICES', title: 'Professional meeting declined', text: 'We reply “Could this be an email?” so you do not have to.', art: '' },
  { id: 'w11', head: 'LOST', title: 'Motivation', text: 'Went out for chai after the third merge conflict. Reward: one working build.', art: '' },
  { id: 'w12', head: 'AUCTION', title: 'GPU, lightly toasted', text: 'Trained one model and heated one Delhi winter. Smells of ambition.', art: 'classified_ram' }
];
const CORNERS = [
  { id: 'k01', type: 'Try this', title: 'Before you trust a benchmark, try your own worst bug.', text: 'Give two models the same broken function. Hide the failing test. Which one fixes the bug without breaking something else?' },
  { id: 'k02', type: 'Question of the week', title: 'Which tool would you miss by Tuesday?', text: 'Imagine every AI tool you use vanished tonight. Which one would you notice first, and which would you forget you were paying for?' },
  { id: 'k03', type: 'Try this', title: 'Explain your project to a ten-year-old.', text: 'Four sentences, no jargon. If you get stuck in sentence two, that is the part of the design you do not understand yet.' },
  { id: 'k04', type: 'Try this', title: 'Delete one thing.', text: 'Find the oldest unused function, flag or dependency in your repo. Remove it, run the tests, and enjoy the lightest commit of your week.' },
  { id: 'k05', type: 'Question of the week', title: 'What do you check before you say “looks good”?', text: 'Write down the three things you actually read in a pull request. Then ask a teammate for theirs and compare.' },
  { id: 'k06', type: 'Try this', title: 'Read one paper backwards.', text: 'Start with the limitations section, then the results, then the abstract. Notice how differently the abstract reads.' },
  { id: 'k07', type: 'Try this', title: 'Break your own prompt.', text: 'Take the prompt you use most and feed it an empty input, a rude one and a very long one. Fix whichever answer embarrasses you.' },
  { id: 'k08', type: 'Question of the week', title: 'Is your backup real?', text: 'A backup you have never restored is a hope with a cron job. When did you last test yours?' },
  { id: 'k09', type: 'Try this', title: 'One hour without autocomplete.', text: 'Solve one small problem from scratch this week. Not for nostalgia. It shows you exactly which skills have gone rusty.' },
  { id: 'k10', type: 'Try this', title: 'Put a price on your side project.', text: 'Add up hosting, domains and API calls for one month. Then decide whether it is a hobby, a product or a subscription to yourself.' },
  { id: 'k11', type: 'Question of the week', title: 'Which error message taught you the most?', text: 'Reply with yours. The best teachers rarely have good formatting.' },
  { id: 'k12', type: 'Try this', title: 'Write the README first.', text: 'For your next small tool, describe how it will be used before writing any code. If the README is confusing, the tool will be too.' }
];
/** Least-used first, in library order. `used` is the list of ids printed in frozen issues. */
function rotate_(pool, used) {
  const n = id => used.filter(u => u === id).length;
  return pool.slice().sort((a, b) => n(a.id) - n(b.id) || pool.indexOf(a) - pool.indexOf(b))[0];
}

// ---------- One issue object, used by the email, web and plain-text renderers ----------
const SMALL = new Set('a an and as at by for from in is of on or the to with its it be are was'.split(' '));
function shortTitle_(title, max) {
  let s = clean_(title).replace(/^\[(update|exclusive|video|pdf)\]\s*/i, '').replace(/^(exclusive|tell hn|ask hn|show hn|update):\s*/i, '').replace(/\s*\[(pdf|video)\]$/i, '').replace(/^(?:introducing|announcing)\s+/i, 'Meet ');
  if (s.length > (max || 64)) {
    const cut = s.split(/\s+[–—|-]\s+|[:;]\s+|,\s+(?=but|as|with|after|warns|and|developed)|\s+(?=with improved|amid|after|as it|following|under proposed)/i)[0];
    if (cut.length >= 14 && words_(cut) >= 3) s = cut;
  }
  return s.replace(/[.\s]+$/, '');
}
const IMPACT = { A: 51, B: 55, C: 55, D: 55, E: 42, F: 40, G: 55, H: 56, I: 29, J: 33, K: 54, L: 38, M: 72, N: 54, O: 55, P: 50, Q: 55, R: 54, S: 52, T: 46, U: 55, V: 52, W: 81, X: 48, Y: 47, Z: 40, '0': 54, '1': 38, '2': 50, '3': 53, '4': 50, '5': 54, '6': 54, '7': 39, '8': 53, '9': 54, ' ': 18, '.': 18, ',': 17, '-': 29, $: 55, '&': 58, '%': 69, '₹': 75 };
function impactWidth_(s) { return Array.from(s).reduce((n, c) => n + (IMPACT[c] || (/[^\u0000-\u024f]/.test(c) ? 90 : 25)), 0) / 100; }
function headTitle_(title) { const h = shortTitle_(title), c = h.split(', ')[0]; return h.length > 44 && words_(c) >= 4 ? c : h; }
/** Balanced lines, each with its own size so every line fills the page. One emphasis word goes red. */
function headline_(title) {
  const w = headTitle_(title).toUpperCase().split(' '), full = impactWidth_(w.join(' ')), want = full < 6 ? 1 : full < 17 ? 2 : full < 26 ? 3 : 4;
  const lines = []; let best = null;
  (function split(i, acc) {
    if (acc.length === want - 1 || i === w.length) {
      const all = i < w.length ? acc.concat([w.slice(i).join(' ')]) : acc, ws = all.map(impactWidth_), cost = Math.max.apply(null, ws) / Math.min.apply(null, ws) + (all.length < want ? 9 : 0);
      if (all[0] && (!best || cost < best.cost)) best = { cost: cost, all: all }; return;
    }
    for (let j = i + 1; j <= w.length; j++) split(j, acc.concat([w.slice(i, j).join(' ')]));
  })(0, []);
  best.all.forEach(t => lines.push({ text: t, width: impactWidth_(t) }));
  const last = lines[lines.length - 1].text.split(' ');
  let r = last.length - 1; while (r > 0 && (SMALL.has(last[r].toLowerCase()) || last[r].length < 3)) r--;
  lines[lines.length - 1].red = r; return lines;
}
function by_(x) {
  if (x.dateNote === 'undated') return x.publisher + ', editor’s pick, date not checked';
  return x.publisher + ', ' + (x.dateNote === 'shared' ? 'shared on Hacker News ' : '') + shortDate_(x.published);
}
/** Attributed extract. `from` names the publication when it is not the item's own source. */
function said_(x, max) {
  if (words_(x.excerpt) >= 8) return { text: excerpt_(x.excerpt, max), from: '' };
  const o = (x.also || []).filter(a => words_(a.excerpt) >= 8)[0];
  return o ? { text: excerpt_(o.excerpt, max), from: o.publisher } : null;
}
function blurb_(x, max) {
  const s = said_(x, max);
  if (s) return (s.from ? s.from + ': ' : '') + quote_(s.text);
  if (x.hn) return 'The Hacker News thread had ' + plural_(x.hn.comments, 'comment') + ' at collection. The full story is at the source.';
  return x.publisher + ' has the details at the link.';
}
const MONEY_RE = /(?:₹|\$|€|£|Rs\.?\s?)\s?\d[\d,.]*\d?\s?(?:billion|million|trillion|crore|lakh|bn|mn|cr|[BMK])\b/i;
/** The amount must be in a headline of the cluster, and that headline is the one we print and link. */
function money_(x) {
  const src = [x].concat(x.also).filter(s => MONEY_RE.test(s.title))[0];
  if (!src) return null;
  const m = MONEY_RE.exec(src.title), t = src.title;
  const kind = /\b(settlement|fine[ds]?|penalty|pay)\b/i.test(t) ? 'A settlement or penalty figure. Not an investment.'
    : /\b(plans?|to invest|target|proposes?|to raise|in talks|files|seeks?|could|to close)\b/i.test(t) ? 'A plan, not a receipt.'
    : /\b(raises?|bags?|nets|secures?|funding|round|fund)\b/i.test(t) ? 'Announced funding. Not money already spent.'
    : /\b(spent|spends|loss|revenue|profit)\b/i.test(t) ? 'A reported business figure.' : 'As reported. Check the source for what is committed and what is spent.';
  return { big: m[0].replace(/\s?billion/i, 'B').replace(/\s?bn\b/i, 'B').replace(/\s?million/i, 'M').replace(/\s?mn\b/i, 'M').replace(/\s?trillion/i, 'T').replace(/\s?crore/i, ' Cr').replace(/\s?cr\b/i, ' Cr').replace(/\s+/g, ' ').trim(), kind: kind, src: src };
}
function enrich_(list, w, log, hosts) {
  const need = list.filter(x => words_(x.excerpt) < 12 || x.dateNote === 'shared').filter(x => allowHost_(x.url, hosts)).slice(0, 24);
  // When the original page may say nothing useful, one independent report is checked too.
  list.slice(0, 15).forEach(x => { const a = x.also.filter(o => allowHost_(o.url, hosts))[0]; if (words_(x.excerpt) < 12 && a && words_(a.excerpt) < 12) need.push(a); });
  if (!need.length) return list;
  fetchMany_(need.map(x => x.url), { hosts: hosts, once: true }).forEach((r, i) => {
    if (!r.ok) { log.push({ source: 'Page check ' + host_(need[i].url), error: r.error }); return; }
    const m = pageMeta_(r.text), x = need[i], t = tokens_(x.title);
    // Ignore site-wide boilerplate: the description must share a word with the headline.
    if (words_(x.excerpt) < 12 && words_(m.excerpt) >= 8 && tokens_(m.excerpt).some(k => t.indexOf(k) >= 0)) x.excerpt = m.excerpt;
    if (x.dateNote === 'shared' && m.published !== null) { if (inWeek_(m.published, w)) { x.published = m.published; x.dateNote = ''; } else x.stale = !x.pinned; }
  });
  return list.filter(x => !x.stale);
}
/** Prefer a headline that says what happened. Always a real headline from the cluster, never an invented one. */
function newsyTitle_(x) {
  const verb = /\b(launch|releas|unveil|introduc|announc|meet|open[- ]sourc|acquir|agree|pay|sue|ban|halt|delay|shut|go(?:es)? down|roll|suffer|hit|raise|warn|find|get|see|bring)\w*/i;
  if (verb.test(x.title)) return x.title;
  const o = x.also.filter(a => verb.test(a.title) && !NOISE.test(a.title))[0];
  return o ? o.title : x.title;
}
function lead_(x, picks) {
  const t = topic_(x.title + ' ' + x.excerpt.slice(0, 160)), own = a => (picks.filter(p => p.action === a && p.text)[0] || {}).text;
  const s = said_(x, 42), p = [], custom = own('story');
  const when = 'on ' + longDate_(x.published).replace(/ \d{4}$/, '');
  if (custom) custom.split(/\n+/).filter(Boolean).slice(0, 6).forEach(c => p.push({ text: clean_(c, 900) }));
  else {
    p.push({ text: x.publisher + (x.dateNote ? '’s announcement did the rounds this week. ' : (x.kind === 'press' ? ' reported this ' : ' published this ') + when + '. ') + (s ? (s.from ? s.from + ' summed it up: ' : x.kind === 'press' ? 'The key passage: ' : 'In its own words: ') + quote_(s.text) : 'The headline: ' + quote_(x.title)) });
    const o = x.also.filter(a => !(s && s.from === a.publisher))[0];
    if (o) p.push({ text: 'It was not alone. ' + o.publisher + ' ran it as ' + quote_(shortTitle_(o.title, 110)) + (words_(o.excerpt) >= 10 ? ', noting: ' + quote_(excerpt_(o.excerpt, 28)) : '.') });
    if (x.hn) p.push({ text: 'Developers noticed too. The Hacker News thread had ' + plural_(x.hn.points, 'point') + ' and ' + plural_(x.hn.comments, 'comment') + ' when we collected it.' });
    p.push({ head: 'Who should care', text: t.who.charAt(0).toUpperCase() + t.who.slice(1) + '. ' + t.eg });
    p.push({ head: 'The catch', text: x.kind === 'press' ? 'We are working from a news report, not the underlying documents, and details can change. Read the full piece before you quote it, and look for a follow-up before you act on it.'
      : 'This is ' + x.publisher + ' describing its own work. Treat performance claims as company claims until someone outside runs the tests.' + (x.publishers.length < 2 ? ' None of our other sources had covered it at collection.' : '') + ' Check price, licence and availability in India before you plan a project around it.' });
  }
  return { url: x.url, title: x.title, lines: headline_(own('headline') || newsyTitle_(x)), deck: clean_(own('deck'), 140) || deck_(x), paras: p, by: by_(x), cta: x.kind === 'press' ? 'Read the report' : 'Read the source', art: 'lead_' + t.id, topic: t.id, hn: x.hn, also: x.also, edited: !!custom };
}
function deck_(x) {
  const o = x.also.filter(a => shortTitle_(a.title, 200) !== shortTitle_(x.title, 200))[0];
  if (x.publishers.length > 1 && o) return x.publishers.length > 2 ? plural_(x.publishers.length, 'newsroom') + ' in our source list covered it.' : x.publisher + ' and ' + o.publisher + ' both had something to say.';
  return x.hn && x.hn.comments > 100 ? num_(x.hn.comments) + ' comments later, developers are still talking.' : 'Straight from ' + x.publisher + ', with the small print attached.';
}
function abstract_(p) {
  const s = sentences_(p.excerpt.replace(/\^\{?\\?circ\}?/g, '°').replace(/\s*---?\s*/g, ' – ').replace(/\\[a-z]+\{([^}]*)\}/g, '$1').replace(/[$~]/g, ' ')), find = (re, skip) => s.filter(x => re.test(x) && x !== skip)[0];
  const name = p.title.split(/[:\s]/)[0].replace(/[^\w°.-]/g, '');
  const what = s.filter(x => name.length > 3 && x.indexOf(name) >= 0 && !/^finally/i.test(x))[0] || s.filter(x => /\bwe (propose|introduce|present|develop|study|investigate|release)\b/i.test(x) && !/^finally/i.test(x))[0] || find(/\b(we (?:propose|introduce|present|develop|study|investigate|release|describe)|this (?:paper|work|report) (?:proposes|introduces|presents|studies)|introduces?|presents?)\b/i) || s[0] || '';
  const shown = find(/\b(outperform\w*|achiev\w*|results? (?:show|demonstrate)|we (?:show|find|demonstrate)|experiments|improv\w*|reduc\w*|surpass\w*)\b/i, what) || '';
  const limit = s.filter(x => x !== what && x !== shown && /\b(limitations?|remains? (?:challenging|open|difficult|unclear)|does not|do not|only on|however|fails? to|future work)\b/i.test(x))[0] || '';
  return { what: excerpt_(what, 34), shown: shown ? excerpt_(shown, 26) : '', limit: limit && s.indexOf(limit) > s.indexOf(what) ? excerpt_(limit, 30) : '' };
}
function papers_(records, w, log, now) {
  let list = records.filter(r => r.type === 'paper' && r.metrics.week === w.key && words_(r.excerpt) > 20 && !RUDE.test(r.title)).sort((a, b) => b.metrics.upvotes - a.metrics.upvotes);
  const fresh = list.filter(r => inWeek_(r.published, w)), main = fresh[0] || list[0];
  if (!main) return [];
  const chosen = [main].concat(list.filter(r => r !== main && r.metrics.upvotes > 0).slice(0, 1).length ? list.filter(r => r !== main).slice(0, 1) : fresh.slice(1, 2));
  const check = attempt_('arXiv check', log, () => arxiv_('id_list=' + chosen.map(p => p.metrics.id).join(','), now), []);
  return chosen.map(p => {
    const v = check.filter(c => c.metrics.id === p.metrics.id)[0], pub = v ? v.published : p.published, a = abstract_(p);
    const age = (w.end - pub) / DAY, title = v ? v.title : p.title;
    return { id: p.metrics.id, url: p.url, title: title, short: title.split(/:\s/)[0].length <= 46 ? title.split(/:\s/)[0] : excerpt_(title, 9), what: a.what, shown: a.shown, limit: a.limit, code: p.metrics.code, upvotes: p.metrics.upvotes, date: longDate_(pub).replace(/^\w+, /, ''), verified: !!v, status: inWeek_(pub, w) ? 'New preprint' : age > 60 ? 'Older preprint, renewed attention' : 'Recent preprint' };
  });
}
const REPO_BAN = /\b(crack\w*|cheats?|keygen|activator|aimbot|unlocker|bypass\w*|free download|lossless[- ]scaling|nsfw|hentai|mod menu|exploit\w*|zero-day|0-?day|jailbreak\w*|PoC|macOS[- ]Release)\b/i;
function repoCard_(r, hn, ranked) {
  const name = r.title.split('/')[1].toLowerCase(), press = r.excerpt ? null : ranked.filter(x => name.length > 4 && tokens_(x.title).indexOf(name) >= 0 && x.kind === 'press')[0];
  let t = topic_((r.excerpt || '') + ' ' + r.title); if (t.id === 'general') t = TOPICS.filter(x => x.id === 'coding')[0];
  const m = r.metrics, text = r.excerpt || (press ? press.publisher + ' covers it under the headline ' + quote_(press.title) : hn ? hn.title : '');
  return { name: r.title, url: r.url, what: text ? excerpt_(text, 26) : 'No description on GitHub yet.', who: t.who, why: num_(m.stars) + ' total stars at collection, created ' + shortDate_(r.published), stars: m.stars, meta: [m.language, m.license].filter(Boolean).join(', '), hn: hn ? { points: hn.metrics.points, url: hn.url } : null };
}
function github_(records, w, log, ranked) {
  const all = records.filter(r => r.type === 'repo' && inWeek_(r.published, w)).sort((a, b) => b.metrics.stars - a.metrics.stars);
  const hnOf = r => records.filter(h => h.type === 'hn' && urlKey_(h.metrics.target) === urlKey_(r.url)).sort((a, b) => b.metrics.points - a.metrics.points)[0];
  const ok = all.filter(r => !REPO_BAN.test(r.title + ' ' + r.excerpt) && !RUDE.test(r.title + ' ' + r.excerpt) && (r.excerpt || hnOf(r)));
  const fresh = ok.slice(0, 2).map(r => repoCard_(r, hnOf(r), ranked));
  const leaders = attempt_('GitHub weekly events', log, () => weeklyLeaders_(w, all), null);
  // Established projects developers were discussing. Ranked by HN points, and labelled that way.
  const talked = leaders ? [] : records.filter(r => r.type === 'hn' && inWeek_(r.published, w) && /^github\.com\/[\w.-]+\/[\w.-]+$/.test(urlKey_(r.metrics.target)) && !all.some(a => urlKey_(a.url) === urlKey_(r.metrics.target)) && !REPO_BAN.test(r.title) && !RUDE.test(r.title)).sort((a, b) => b.metrics.points - a.metrics.points).slice(0, 1).map(r => ({ name: urlKey_(r.metrics.target).replace('github.com/', ''), url: r.metrics.target, title: shortTitle_(r.title, 90), points: r.metrics.points, thread: r.url }));
  return { fresh: fresh, leaders: leaders, talked: talked, trending: 'https://github.com/trending?since=weekly', collected: all.length ? all[0].last : null };
}
const SOCIAL_RE = [['X', /^x\.com\/\w+\/status\/\d+/i], ['LinkedIn', /(^|\.)linkedin\.com\/(posts|feed\/update|pulse)\//i]];
function socialSite_(url) { const k = urlKey_(url); return (SOCIAL_RE.filter(s => s[1].test(k))[0] || [''])[0]; }
function social_(records, w, picks) {
  const out = [];
  picks.filter(p => p.action === 'social' && socialSite_(p.url) && p.title).slice(0, 2).forEach(p => out.push({ site: socialSite_(p.url), title: clean_(p.title, 140), url: p.url, found: 'Found by the editor. No engagement count checked.' }));
  SOCIAL_RE.forEach(s => {
    if (out.some(o => o.site === s[0])) return;
    const h = records.filter(r => r.type === 'hn' && inWeek_(r.published, w) && r.metrics.points >= 20 && socialSite_(r.metrics.target) === s[0] && (isAI_(r) || isTech_(r)) && !RUDE.test(r.title)).sort((a, b) => b.metrics.points - a.metrics.points)[0];
    if (h) out.push({ site: s[0], title: clean_(h.title, 140), url: h.metrics.target, thread: h.url, found: 'Post on ' + s[0] + ', found via Hacker News: ' + plural_(h.metrics.points, 'HN point') + ', ' + plural_(h.metrics.comments, 'HN comment') + '.' });
  });
  return out;
}
function debate_(records, w, taken, log) {
  const list = records.filter(r => r.type === 'hn' && inWeek_(r.published, w) && r.metrics.comments >= 40 && (isAI_(r) || isTech_(r)) && !RUDE.test(r.title) && !taken.some(k => k === r.url || k === urlKey_(r.metrics.target))).map(r => ({ r: r, s: Math.log(r.metrics.comments) + (/\?|\b(why|should|too|against|not|don['’]t|undermines|principles|ask hn|threat)\b/i.test(r.title) ? 0.7 : 0) - (/^tell hn/i.test(r.title) ? 0.5 : 0) })).sort((a, b) => b.s - a.s).map(x => x.r);
  for (let i = 0; i < Math.min(3, list.length); i++) {
    const v = attempt_('HN thread', log, () => threadViews_(list[i].metrics.id), { views: [], sampled: 0 });
    if (v.views.length || i === Math.min(3, list.length) - 1) return { title: shortTitle_(list[i].title, 110), url: list[i].url, target: list[i].metrics.target, count: list[i].metrics.comments, points: list[i].metrics.points, views: v.views, sampled: v.sampled, date: shortDate_(list[i].published) };
  }
  return null;
}
/** Chooses with limits: two items per publisher, three per topic, and a seat for Indian and non-AI tech. */
function choose_(ranked, n, state) {
  const out = [], ok = x => !state.ids.has(x.id) && (x.pinned || ((state.pub[x.publisher] || 0) < 2 && (state.topic[topic_(x.title).id] || 0) < 3));
  const take = x => { state.ids.add(x.id); state.pub[x.publisher] = (state.pub[x.publisher] || 0) + 1; const t = topic_(x.title).id; state.topic[t] = (state.topic[t] || 0) + 1; out.push(x); };
  const good = ranked.filter(x => x.score >= 32 && said_(x, 20));
  const seat = (test, want) => { for (let i = 0; i < good.length && out.filter(test).length < want && out.length < n; i++) if (test(good[i]) && ok(good[i])) take(good[i]); };
  good.filter(x => x.pinned).forEach(x => { if (out.length < n && ok(x)) take(x); });
  if (n > 3) { seat(x => x.category === 'india', 1); seat(x => !isAI_(x), 2); }
  good.forEach(x => { if (out.length < n && ok(x)) take(x); });
  return out.sort((a, b) => b.score - a.score);
}
function gate_(issue, cfg, health) {
  const p = [], s = issue.news, pubs = new Set(s.map(x => x.publisher));
  if (!issue.lead) p.push('No verified lead story');
  if (s.length < cfg.MIN_STORIES) p.push('Only ' + s.length + ' timely stories (minimum ' + cfg.MIN_STORIES + ')');
  if (pubs.size < cfg.MIN_PUBLISHERS) p.push('Only ' + pubs.size + ' independent publishers (minimum ' + cfg.MIN_PUBLISHERS + ')');
  if (!s.some(x => x.ai)) p.push('No AI story');
  if (!s.some(x => !x.ai)) p.push('No non-AI tech story');
  if (health.total && health.ok / health.total < 0.5) p.push('Only ' + health.ok + ' of ' + health.total + ' feeds worked at the last refresh');
  if (health.ageHours > 14) p.push('Stories were last refreshed ' + Math.round(health.ageHours) + ' hours ago');
  if (health.fixture) p.push('Fixture data');
  return p;
}
/** ctx: {now, picks, used, number, cfg, health, hosts} */
function compose_(records, w, ctx) {
  const log = [], picks = ctx.picks || [], now = ctx.now;
  let ranked = rankStories_(records, w, picks);
  ranked = enrich_(ranked.slice(0, 60), w, log, ctx.hosts).concat(ranked.slice(60));
  const state = { ids: new Set(), pub: {}, topic: {} };
  const leadable = ranked.filter(x => said_(x, 40) && !NOISE.test(x.title) && x.kind !== 'blog' && x.score >= 40), top = (leadable.filter(x => x.pinned)[0] || leadable[0]);
  const news = [], mark = x => { state.ids.add(x.id); state.pub[x.publisher] = (state.pub[x.publisher] || 0) + 1; const t = topic_(x.title).id; state.topic[t] = (state.topic[t] || 0) + 1; news.push(x); };
  let lead = null;
  if (top) { mark(top); lead = lead_(top, picks); }
  const free = f => ranked.filter(x => !state.ids.has(x.id) && x.score >= 32 && said_(x, 20) && x.kind !== 'blog' && f(x));
  const cols = [], cash = free(x => money_(x) && !/\b(shares|IPO|revenue|M-Cap)\b/i.test(x.title))[0];
  if (cash) mark(cash);
  const first = free(x => isAI_(x) && (!top || (topic_(x.title).id !== lead.topic && x.publisher !== top.publisher)))[0] || free(x => true)[0];
  if (first) { mark(first); const t = topic_(first.title + ' ' + first.excerpt.slice(0, 120)); cols.push({ kicker: t.label, title: shortTitle_(first.title, 70), text: blurb_(first, 24), url: first.url, by: by_(first), art: t.id === 'agents' ? 'spot_agents' : 'lead_' + t.id }); }
  if (cash) { const m = money_(cash); cols.push({ kicker: 'The Money Page', big: m.big, title: shortTitle_(m.src.title, 90), text: m.kind, url: m.src.url, by: m.src.publisher + ', ' + shortDate_(cash.published) }); }
  const gh = github_(records, w, log, ranked);
  if (gh.fresh[0]) cols.push({ kicker: 'GitHub Pick', title: gh.fresh[0].name.split('/')[1], text: gh.fresh[0].what, url: gh.fresh[0].url, by: 'New repo. ' + num_(gh.fresh[0].stars) + ' total stars', art: 'spot_github', repo: true });
  if (cols.length < 3) free(x => !isAI_(x)).slice(0, 3 - cols.length).forEach(x => { mark(x); cols.push({ kicker: topic_(x.title).label, title: shortTitle_(x.title, 80), text: blurb_(x, 24), url: x.url, by: by_(x) }); });
  const wire = choose_(ranked.filter(x => x.kind !== 'blog'), 5, state); wire.forEach(x => news.push(x));
  const seenBlog = {}, notes = ranked.filter(x => (x.category === 'read' || x.kind === 'blog') && !state.ids.has(x.id) && words_(x.excerpt) >= 12 && !NOISE.test(x.title) && !/^[\w.-]+ v?\d+\.\d|Advent Day/.test(x.title)).filter(x => { if (seenBlog[x.publisher]) return false; seenBlog[x.publisher] = 1; return true; }).slice(0, 2);
  const taken = [].concat.apply([], news.map(x => [x.id].concat(x.hn ? [x.hn.url] : []))), papers = papers_(records, w, log, now);
  const pick = (pool) => rotate_(pool, ctx.used || []), comic = pick(COMICS), puzzle = pick(PUZZLES), ad = pick(CLASSIFIEDS), own = picks.filter(p => p.action === 'corner' && p.text)[0], corner = own ? { id: 'own', type: 'Akshit writes', title: clean_(own.title, 120), text: clean_(own.text, 900) } : pick(CORNERS);
  const issue = {
    key: w.key, start: w.start, end: w.end, label: w.label, number: ctx.number, volume: Math.floor((ctx.number - 1) / 52) + 1, collected: now, collectedText: stamp_(now),
    lead: lead, cols: cols.slice(0, 3), comic: comic, papers: papers, debate: debate_(records, w, taken, log), social: social_(records, w, picks),
    notes: notes.map(x => ({ title: shortTitle_(x.title, 90), url: x.url, by: by_(x), text: blurb_(x, 27), who: topic_(x.title + ' ' + x.excerpt.slice(0, 200)).who, access: x.paywall ? 'Medium members-only story.' : /(^|\.)medium\.com$/.test(host_(x.url)) ? 'Medium may ask you to sign in.' : '' })),
    wire: wire.map(x => ({ kicker: x.category === 'india' && /India|₹|\bCr\b|MeitY|UPI|SEBI|RBI|Delhi|Bengaluru|Mumbai/.test(x.title + ' ' + x.excerpt) ? 'India' : topic_(x.title).label, title: shortTitle_(x.title, 96), url: x.url, by: by_(x), text: blurb_(x, 18) })),
    github: gh, trends: trends_(records, w), corner: corner, puzzle: puzzle, classified: ad, library: [comic.id, puzzle.id, ad.id].concat(own ? [] : [corner.id]),
    news: news.map(x => ({ title: x.title, url: x.url, publisher: x.publisher, ai: isAI_(x), score: x.score, published: x.published })), degraded: log
  };
  issue.notes.forEach((n, i) => { if (i && n.who === issue.notes[0].who) n.who = ''; });
  const second = cols.filter(c => !c.repo)[0] || wire[0];
  issue.subject = clean_(lead ? headTitle_((picks.filter(p => p.action === 'headline' && p.text)[0] || {}).text || newsyTitle_(top)) + (second ? ' + ' + (second.big ? second.big + ' on the money page' : shortTitle_(second.title, 40)) : '') : 'This week in tech', 100);
  issue.preheader = clean_([issue.debate && num_(issue.debate.count) + ' comments on one thread', papers[0] && 'a paper worth your chai break', 'and a bug to hunt'].filter(Boolean).join(', ').replace(/^./, c => c.toUpperCase()) + '.', 140);
  issue.problems = gate_(issue, ctx.cfg, ctx.health || {});
  issue.words = words_(plain_(issue).replace(/https?:\S+|[=*|]{1,}/g, ' '));
  return issue;
}

// ---------- Plain-text edition ----------
function plain_(d) {
  const L = [], rule = '='.repeat(60), add = (...a) => a.forEach(x => { if (x) L.push(x); }), gap = () => L.push('');
  const head = t => { gap(); L.push(rule, t.toUpperCase(), rule); };
  add(BRAND, 'Vol. ' + String(d.volume).padStart(2, '0') + ' | No. ' + String(d.number).padStart(2, '0') + ' | ' + d.label + ' | THE WEEKLY EDITION');
  if (d.lead) { head('The Big Story'); add(d.lead.lines.map(l => l.text).join(' '), d.lead.deck); gap(); d.lead.paras.forEach(p => { add((p.head ? p.head + ': ' : '') + p.text); gap(); }); add(d.lead.by, d.lead.cta + ': ' + d.lead.url); d.lead.also.slice(0, 2).forEach(a => add('Also: ' + a.publisher + ', ' + a.url)); }
  d.cols.forEach(c => { gap(); add('[' + c.kicker + ']', (c.big ? c.big + ' | ' : '') + c.title, c.text, c.by, c.url); });
  if (d.wire.length) { head('More from the wire'); d.wire.forEach(x => { add('* ' + x.title, '  ' + x.text, '  ' + x.by + ': ' + x.url); gap(); }); }
  head('The Daily Bug'); d.comic.panels.forEach((p, i) => add((i + 1) + '. ' + p[1]));
  d.papers.forEach((p, i) => { head(i ? 'Runner-up paper' : 'Paper of the week'); add(p.title, p.status + ' (arXiv does not peer review) | arXiv ' + p.id + ' | submitted ' + p.date + votes_(p), p.what && 'The idea, from the abstract: ' + quote_(p.what), !i && p.shown && 'What they report: ' + quote_(p.shown), !i && 'Limitation: ' + limit_(p), p.url, p.code && 'Code: ' + p.code); });
  if (d.debate) { head('Across the internet: Hacker News'); add(plural_(d.debate.count, 'comment') + ' on: ' + d.debate.title, d.debate.url); d.debate.views.forEach((v, i) => add((i ? 'Another view, ' : 'One view, ') + v.by + ': ' + quote_(v.text))); if (d.debate.views.length) add(takeaway_(d.debate)); }
  d.social.forEach(s => add('', '[' + s.site + '] ' + quote_(s.title) + ' (one user’s post)', s.found, s.url));
  if (d.notes.length) { head('Field notes'); d.notes.forEach(n => { add(n.title, n.text, n.who && 'Worth a click for ' + n.who + '.', n.access, n.by + ': ' + n.url); gap(); }); }
  head('The repo rack');
  if (d.github.leaders) { d.github.leaders.stars.forEach((r, i) => add('#' + (i + 1) + ' by weekly star events: ' + r.repo + ', ' + num_(r.count) + ' | https://github.com/' + r.repo)); d.github.leaders.forks.forEach(r => add('Most forked: ' + r.repo + ', ' + num_(r.count) + ' fork events | https://github.com/' + r.repo)); add(leaderNote_(d.github)); }
  d.github.fresh.forEach(r => { add(r.name, r.what, 'For ' + r.who + '.', 'Why it stood out: ' + r.why + '.', r.url); gap(); });
  d.github.talked.forEach(r => { add(r.name + ': ' + r.title, 'Not new, but discussed: ' + plural_(r.points, 'point') + ' on Hacker News.', r.url); gap(); });
  if (!d.github.leaders) add(noBoard_());
  add('Official weekly Trending: ' + d.github.trending);
  if (d.trends.topics.length) { gap(); add(trendLine_(d.trends)); }
  head("Akshit's Corner: " + d.corner.type); add(d.corner.title, d.corner.text);
  head('The Bug Hunt'); add(d.puzzle.q, '', d.puzzle.code);
  head(d.classified.head + ' (classifieds, satire)'); add(d.classified.title, d.classified.text);
  gap(); add('ANSWER: ' + d.puzzle.a.replace(/\n/g, ' then ') + '. ' + d.puzzle.why); gap(); L.push(rule);
  add('That is the paper. Fold it, forward it, or line a drawer with it. Reply to this email and tell me what I missed.', colophon_(d), 'Stop getting this paper: {{OPTOUT}}');
  return L.join('\n').replace(/\n{3,}/g, '\n\n');
}
function limit_(p) { return p.limit ? 'the abstract says ' + quote_(p.limit) : 'this is a preprint and we have read only the abstract, which names no limitation. Check the paper’s own section before you build on it.'; }
function takeaway_(x) { return 'Two voices from ' + x.sampled + ' top replies we read, not a poll. The rest are in the thread.'; }
function noBoard_() { return 'No weekly star or fork leaderboard this time: the free public event data missed too much of the week for a fair ranking.'; }
function leaderNote_(g) { return 'Gross public WatchEvent and ForkEvent counts for the week. The dataset caught about ' + Math.min(100, Math.round(g.leaders.coverage * 100)) + '% of known stars, so read these as minimums.'; }
function trendLine_(t) { return 'Counting headlines: ' + t.topics.map(x => x.label + ' ' + x.count + (x.before !== null ? ' (last week ' + x.before + ')' : '')).join(', ') + '. Sample: ' + num_(t.sample) + ' deduplicated headlines from ' + t.sources + ' sources' + (t.comparable ? ', against ' + num_(t.previous) + ' the week before.' : '. No growth claim, because last week was not sampled the same way.'); }
function colophon_(d) { return 'Counts and star totals collected ' + d.collectedText + '. Short quotes belong to their publishers. Illustrations are drawings, not news photos.'; }
function votes_(p) { return p.upvotes ? '. ' + plural_(p.upvotes, 'upvote') + ' on Hugging Face at collection.' : '. Found through arXiv.'; }

// ---------- Inbox edition: tables, inline CSS, system fonts, CID images. Works without images or media queries. ----------
const F_HEAD = "Impact,'HelveticaNeue-CondensedBlack','Arial Narrow Bold','Roboto Condensed',sans-serif-condensed,Arial,sans-serif";
const F_SLAB = "Rockwell,'Rockwell Extra Bold','Roboto Slab',Georgia,serif";
const F_BODY = "Georgia,'Times New Roman',Times,serif";
const F_CODE = "'Courier New',Courier,monospace";

/** Which illustrations this issue needs. The email attaches only these. */
function artFor_(d) {
  const a = ['masthead', 'masthead_small', 'corner', 'corner_title'].concat(d.lead ? [d.lead.art] : [], d.cols.map(c => c.art), d.comic.panels.map(p => p[0]), d.papers.length ? ['lead_research'] : [], d.notes.length ? ['field_notes'] : [], [d.classified.art]);
  return Array.from(new Set(a.filter(Boolean)));
}
function leadUsesResearch_(d) { return !!(d.lead && d.lead.art === 'lead_research'); }
function renderEmail_(d, opt) {
  opt = opt || {};
  const have = opt.have || artFor_(d);   // artwork that is actually installed
  const P = (t, s) => '<p style="margin:0 0 12px;font:16px/1.5 ' + F_BODY + ';color:' + INK + ';' + (s || '') + '">' + t + '</p>';
  const A = (u, t, s) => '<a href="' + esc_(u) + '" style="color:' + INK + ';text-decoration:underline;' + (s || '') + '">' + t + '</a>';
  const more = (u, t) => '<p style="margin:0 0 12px;font:bold 15px/1.4 ' + F_SLAB + '">' + A(u, esc_(t) + ' &#8599;', 'color:' + RED + ';') + '</p>';
  const K = (t, s) => '<p style="margin:0 0 4px;font:bold 15px/1.2 ' + F_SLAB + ';letter-spacing:.5px;text-transform:uppercase;color:' + RED + ';' + (s || '') + '">' + esc_(t) + '</p>';
  const H = (t, size, u) => '<h2 style="margin:0 0 8px;font:bold ' + size + 'px/1.12 ' + F_BODY + ';color:' + INK + ';word-break:break-word">' + (u ? A(u, esc_(t), 'text-decoration:none;') : esc_(t)) + '</h2>';
  const by = t => '<p style="margin:0 0 12px;font:italic 14px/1.4 ' + F_BODY + ';color:#5a4c42">' + esc_(t) + '</p>';
  const img = (name, w, cls, style) => have.indexOf(name) < 0 ? '' : '<img src="cid:' + name + '" width="' + w + '" alt="' + esc_(ART_ALT[name] || '') + '" class="' + (cls || 'fl') + '" style="display:block;width:100%;max-width:' + w + 'px;height:auto;border:0;font:italic 14px/1.4 ' + F_BODY + ';color:' + INK + ';' + (style || '') + '">';
  const row = (html, pad) => '<tr><td class="pad" style="padding:' + (pad || '14px 20px') + '">' + html + '</td></tr>';
  const rule = dbl => '<tr><td class="pad" style="padding:0 20px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="border-top:2px solid ' + INK + ';' + (dbl ? 'border-bottom:1px solid ' + INK + ';height:3px;' : '') + 'font-size:0;line-height:0">&nbsp;</td></tr></table></td></tr>';
  // Fluid columns: inline-block for phones, a ghost table for Outlook on Windows.
  const columns = list => '<!--[if mso]><table role="presentation" width="640" cellpadding="0" cellspacing="0"><tr><![endif]-->' + list.map((c, i) => '<!--[if mso]><td width="' + c.w + '" valign="top"' + (i ? ' style="border-left:1px solid ' + INK + '"' : '') + '><![endif]--><div class="col' + (i ? ' next' : '') + '" style="display:inline-block;width:100%;max-width:' + c.w + 'px;vertical-align:top;font-size:16px"><div class="in' + (i ? ' line' : '') + '" style="' + (i ? 'padding-left:14px;border-left:1px solid ' + INK + ';' : '') + (i < list.length - 1 ? 'padding-right:14px;' : '') + '">' + c.html + '</div></div><!--[if mso]></td><![endif]-->').join('') + '<!--[if mso]></tr></table><![endif]-->';
  const wide = h => row('<div style="font-size:0;line-height:0;text-align:left"><div style="font-size:16px;line-height:1.5">' + h.replace(/<\/div><\/div>(<!--\[if mso\]><\/td><!\[endif\]-->)\s*/g, '</div></div>$1') + '</div></div>');
  const dropcap = t => { const s = esc_(t), m = /^([A-Za-z])/.exec(t); return m ? '<span style="float:left;font:bold 58px/46px ' + F_SLAB + ';color:' + RED + ';padding:5px 8px 0 0">' + m[1] + '</span>' + s.slice(1) : s; };
  const out = [];

  // Masthead and dateline
  out.push(row(have.indexOf('masthead') >= 0 ? '<h1 style="margin:0">' + img('masthead', 640, 'fl', "font:bold 34px/1.1 'Old English Text MT'," + F_BODY + ';') + '</h1>' : "<h1 style=\"margin:0;font:bold 44px/1 'Old English Text MT','Blackadder ITC'," + F_BODY + '">AI shit <span style="font:italic 30px/1 \'Segoe Script\',\'Brush Script MT\',cursive;color:' + RED + ';text-decoration:underline">By Akshit</span></h1>', '14px 20px 8px'));
  out.push(rule(true));
  const nn = n => String(n).padStart(2, '0');
  out.push(row('<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>' + [['left', 'VOL. ' + nn(d.volume) + '&nbsp; NO. ' + nn(d.number)], ['center', esc_(d.label.toUpperCase())], ['right', 'THE WEEKLY EDITION']].map(c => '<td align="' + c[0] + '" class="date' + (c[0] === 'center' ? '' : ' nw') + '" style="font:bold 13px/1.3 ' + F_BODY + ';color:' + INK + '">' + c[1] + '</td>').join('') + '</tr></table>', '5px 20px'));
  out.push(rule(true));
  if (opt.banner) out.push(row('<p style="margin:0;padding:8px;border:2px solid ' + RED + ';font:bold 15px/1.4 ' + F_BODY + ';color:' + RED + '">' + esc_(opt.banner) + '</p>'));

  // Big story. Sizes are phone-safe inline and scale up through CSS where it is supported.
  const css = [];
  if (d.lead) {
    const L = d.lead;
    const lines = L.lines.map((l, i) => {
      const big = Math.min(112, Math.floor(632 / Math.max(3, l.width))), base = Math.min(44, Math.floor(300 / Math.max(3, l.width)));
      css.push('.h' + i + '{font-size:' + big + 'px!important;line-height:' + Math.round(big * 1.02) + 'px!important}');
      const w = l.text.split(' ').map((t, j) => j === l.red ? '<span style="color:' + RED + '">' + esc_(t) + '</span>' : esc_(t)).join(' ');
      return '<!--[if mso]><span style="font-size:' + Math.floor(big * 0.9) + 'px"><![endif]--><span class="h' + i + '" style="display:block;font-size:' + Math.max(22, base) + 'px;line-height:' + Math.round(Math.max(22, base) * 1.06) + 'px">' + w + '</span><!--[if mso]></span><![endif]-->';
    }).join(' ');
    out.push(row(K('The Big Story') + '<h2 style="margin:0;font-family:' + F_HEAD + ';font-weight:900;text-transform:uppercase;letter-spacing:-.3px;color:' + INK + ';word-break:break-word"><a href="' + esc_(L.url) + '" style="color:' + INK + ';text-decoration:none">' + lines + '</a></h2><p style="margin:8px 0 0;font:italic 21px/1.3 ' + F_BODY + ';color:' + INK + '">' + esc_(L.deck) + '</p>', '10px 20px 6px'));
    const rest = L.paras.slice(1).map(p => P((p.head ? '<b style="color:' + RED + '">' + esc_(p.head) + '.</b> ' : '') + esc_(p.text)));
    const heads = L.paras.slice(1).findIndex(p => p.head), cut = heads >= 0 ? heads : Math.ceil(rest.length / 2);
    out.push(wide(columns([
      { w: 410, html: img(L.art, 396, 'fl', 'margin:0 0 12px;') + P(dropcap(L.paras[0].text)) + rest.slice(0, cut).join('') + more(L.url, L.cta) },
      { w: 228, html: rest.slice(cut).join('') + by(L.by) + (L.also.length ? '<p style="margin:0;font:14px/1.4 ' + F_BODY + '">Also: ' + L.also.slice(0, 2).map(a => A(a.url, esc_(a.publisher))).join(', ') + '</p>' : '') }
    ])));
    out.push(rule(true));
  }

  // Three short columns, each with its own shape
  if (d.cols.length) {
    const w = Math.floor(638 / d.cols.length);
    out.push(wide(columns(d.cols.map((c, i) => ({ w: w, html: K(c.kicker)
      + (c.art && c.art !== (d.lead || {}).art ? img(c.art, /^spot/.test(c.art) ? 92 : w - 30, 'spot', (/^spot/.test(c.art) ? 'width:92px;' : '') + 'margin:0 0 8px;') : '')
      + (c.big ? '<p style="margin:0 0 4px;font:bold 56px/1 ' + F_SLAB + ';color:' + RED + '">' + esc_(c.big) + '</p>' : '')
      + H(c.title, c.big ? 18 : 23, c.url) + P(esc_(c.text), 'margin-bottom:6px;font-size:16px;') + by(c.by) })))));
    out.push(rule(true));
  }

  // Comic: dialogue is live text above each picture
  const panel = p => '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:2px solid ' + INK + '"><tr><td class="say" height="56" valign="middle" align="center" style="height:56px;padding:6px 8px;font:bold italic 16px/1.25 ' + F_BODY + ';color:' + INK + ';background:#FFF8EC;border-bottom:2px solid ' + INK + '">' + quote_(esc_(p[1])) + '</td></tr><tr><td style="font-size:0;line-height:0">' + (img(p[0], 208) || '&nbsp;') + '</td></tr></table>';
  out.push(row(K('The Daily Bug', 'font-style:italic;font-size:20px;margin:0;'), '10px 20px 4px'));
  out.push(row('<div style="font-size:0;line-height:0">' + '<!--[if mso]><table role="presentation" width="640"><tr><![endif]-->' + d.comic.panels.map((p, i) => '<!--[if mso]><td width="213" valign="top"><![endif]--><div class="col" style="display:inline-block;width:100%;max-width:213px;vertical-align:top"><div class="panel" style="padding:0 ' + (i < 2 ? 6 : 0) + 'px 8px 0">' + panel(p) + '</div></div><!--[if mso]></td><![endif]-->').join('') + '<!--[if mso]></tr></table><![endif]--></div>', '0 20px 8px'));
  out.push(row('<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="border-top:1px solid ' + INK + ';border-bottom:1px solid ' + INK + ';padding:5px 0;font:italic 14px/1.3 ' + F_BODY + ';color:' + INK + '" align="center">' + BRAND + ' &#10022; PAGE 1</td></tr></table>', '2px 20px 14px'));

  // Second section: asymmetrical
  out.push(row('<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td width="60%">' + (img('masthead_small', 250) || '<b style="font:bold 20px/1.2 ' + F_BODY + '">' + BRAND + '</b>') + '</td><td align="right" style="font:bold 13px/1.3 ' + F_BODY + ';color:' + INK + '">' + esc_(d.label.toUpperCase()) + '<br>PAGE 2</td></tr></table>', '6px 20px 4px'));
  out.push(rule(true));
  const pm = p => '<p style="margin:0 0 10px;font:italic 14px/1.45 ' + F_BODY + ';color:#5a4c42">' + esc_(p.status + ', not peer reviewed by arXiv. Submitted ' + p.date + votes_(p)) + '</p>';
  const links = p => '<p style="margin:0 0 12px;font:bold 15px/1.5 ' + F_SLAB + '">' + A(p.url, 'arXiv &middot; ' + p.id + ' &#8599;', 'color:' + RED + ';') + (p.code ? ' &nbsp; ' + A(p.code, 'Code &#8599;', 'color:' + RED + ';') : '') + '</p>';
  let left = '', right = '';
  if (d.papers[0]) {
    const p = d.papers[0];
    left += K('Paper of the week', 'font-size:18px;') + H(p.short, 32, p.url) + (leadUsesResearch_(d) ? '' : img('lead_research', 396, 'fl', 'margin:0 0 10px;')) + (p.title !== p.short ? P('<b>' + esc_(p.title) + '</b>', 'margin-bottom:6px;') : '') + pm(p)
      + P(dropcap('The idea, from the abstract: ' + quote_(p.what))) + (p.shown ? P('<b>What they report.</b> ' + quote_(esc_(p.shown))) : '') + P('<b style="color:' + RED + '">The limitation.</b> ' + esc_(limit_(p).replace(/^./, c => c.toUpperCase()))) + links(p);
  }
  if (d.papers[1]) { const p = d.papers[1]; left += '<div style="border-top:1px solid ' + INK + ';padding-top:10px">' + K('Runner-up') + H(p.title, 20, p.url) + pm(p) + P(quote_(esc_(p.what))) + links(p) + '</div>'; }
  if (d.debate) {
    const b = d.debate;
    right += K('Hacker News') + '<p style="margin:0;font:bold 66px/1 ' + F_SLAB + ';color:' + RED + '">' + num_(b.count) + '</p>' + '<p style="margin:0 0 8px;font:bold 20px/1.2 ' + F_BODY + '">comments on ' + A(b.url, quote_(esc_(b.title))) + '</p>'
      + b.views.map((v, i) => P((i ? 'Another view: ' : 'One view: ') + quote_(esc_(v.text)) + ' ' + A(v.url, esc_(v.by), 'font-style:italic;'))).join('') + (b.views.length ? by(takeaway_(b)) : '');
  }
  if (d.social.length) left += '<div style="border-top:1px solid ' + INK + ';padding-top:10px">' + K('Across the internet') + d.social.map(s => P('<b>' + s.site + '.</b> ' + A(s.url, quote_(esc_(s.title))) + ' One user’s post, not our reporting.', 'margin-bottom:4px;') + by(s.found)).join('') + '</div>';
  if (d.notes.length) right += '<div style="border-top:3px double ' + INK + ';padding-top:10px">' + K('Field notes') + img('field_notes', 224, 'fl', 'margin:0 0 8px;') + d.notes.map(n => H(n.title, 20, n.url) + P(esc_(n.text), 'margin-bottom:6px;') + P((n.who ? 'Worth a click for ' + esc_(n.who) + '.' : '') + (n.access ? ' <i>' + esc_(n.access) + '</i>' : ''), 'margin-bottom:4px;') + by(n.by)).join('') + '</div>';
  if (left || right) { out.push(wide(columns(left && right ? [{ w: 398, html: left }, { w: 240, html: right }] : [{ w: 638, html: left || right }]))); out.push(rule(true)); }

  // Wire: a running list, not cards
  if (d.wire.length) {
    const li = x => P('<b style="font-family:' + F_SLAB + ';font-size:13px;text-transform:uppercase;color:' + RED + '">' + esc_(x.kicker) + '</b> &nbsp;' + A(x.url, '<b>' + esc_(x.title) + '</b>') + '. ' + esc_(x.text) + ' <i style="color:#5a4c42;font-size:14px">' + esc_(x.by) + '</i>', 'margin-bottom:10px;');
    out.push(row(K('More from the wire', 'font-size:18px;margin-bottom:8px;') + d.wire.map(li).join('')));
    out.push(rule(false));
  }
  const g = d.github, rr = [];
  if (g.leaders) { rr.push(P(g.leaders.stars.map((r, i) => (i + 1) + '. ' + A('https://github.com/' + r.repo, '<b>' + esc_(r.repo) + '</b>') + ', ' + num_(r.count) + ' star events').join('<br>') + g.leaders.forks.map(r => '<br>Most forked: ' + A('https://github.com/' + r.repo, '<b>' + esc_(r.repo) + '</b>') + ', ' + num_(r.count) + ' fork events').join(''))); rr.push(by(leaderNote_(g))); }
  g.fresh.forEach(r => rr.push(P(A(r.url, '<b style="font-family:' + F_CODE + ';word-break:break-all">' + esc_(r.name) + '</b>') + '<br>' + esc_(r.what) + ' For ' + esc_(r.who) + '. <i style="color:#5a4c42;font-size:14px">Why it stood out: ' + esc_(r.why) + (r.meta ? '. ' + esc_(r.meta) : '') + '.</i>')));
  g.talked.forEach(r => rr.push(P(A(r.url, '<b style="font-family:' + F_CODE + ';word-break:break-all">' + esc_(r.name) + '</b>') + '<br>' + quote_(esc_(r.title)) + ' <i style="color:#5a4c42;font-size:14px">Not new this week, but ' + A(r.thread, 'discussed on Hacker News') + ' with ' + plural_(r.points, 'point') + '.</i>')));
  rr.push(P((g.leaders ? '' : esc_(noBoard_()) + ' ') + A(g.trending, 'See GitHub’s own weekly Trending page') + '.', 'font-size:15px;margin-bottom:4px;'));
  out.push(row(K('The repo rack', 'font-size:18px;margin-bottom:8px;') + rr.join('') + (d.trends.topics.length ? by(trendLine_(d.trends)) : '')));
  out.push(rule(true));

  // Akshit's Corner
  const c = d.corner;
  out.push(wide(columns([{ w: 398, html: (img('corner_title', 230, 'fl', "margin:0 0 10px;font:italic 26px/1.2 'Segoe Script',cursive;color:" + RED + ';') || '<p style="margin:0 0 6px;font:italic 28px/1.2 \'Segoe Script\',\'Brush Script MT\',cursive;color:' + RED + '">Akshit’s Corner</p>') + K(c.type) + '<p style="margin:0 0 8px;font:italic bold 26px/1.2 ' + F_BODY + ';color:' + INK + '">' + esc_(c.title) + '</p>' + P(esc_(c.text)) }].concat(have.indexOf('corner') >= 0 ? [{ w: 240, html: img('corner', 226) }] : [])).replace(/(class="in) line(" style=")padding-left:14px;border-left:1px solid #18130F;/, '$1$2padding-left:14px;')));
  out.push(rule(true));

  // Puzzle and classified
  const z = d.puzzle, ad = d.classified;
  out.push(wide(columns([
    { w: 300, html: K('The Bug Hunt', 'font-size:18px;') + H(z.q, 21) + '<pre style="margin:0 0 12px;padding:12px;border:2px solid ' + INK + ';font:bold 14px/1.5 ' + F_CODE + ';color:' + INK + ';white-space:pre-wrap;word-break:break-word">' + esc_(z.code) + '</pre>' },
    { w: 338, html: '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:4px double ' + INK + '"><tr><td align="center" style="padding:12px"><p style="margin:0;font:bold 42px/1 ' + F_SLAB + ';color:' + RED + '">' + esc_(ad.head) + '</p><p style="margin:6px 0;font:italic bold 21px/1.2 ' + F_BODY + ';color:' + INK + '">' + esc_(ad.title) + '</p>' + (ad.art ? '<div style="max-width:190px;margin:0 auto">' + img(ad.art, 190) + '</div>' : '') + P(esc_(ad.text), 'margin:6px 0;') + '<p style="margin:0;font:italic bold 13px/1.3 ' + F_BODY + ';letter-spacing:1px;color:' + INK + '">CLASSIFIEDS &middot; SATIRE</p></td></tr></table>' }
  ])));
  out.push(rule(true));
  out.push(row('<p style="margin:0;font:14px/1.5 ' + F_BODY + ';color:' + INK + '"><b style="font-family:' + F_SLAB + ';color:' + RED + '">ANSWER</b> &nbsp;<span style="font-family:' + F_CODE + '">' + esc_(z.a).replace(/\n/g, ' &middot; ') + '</span>. ' + esc_(z.why) + '</p>', '8px 20px'));
  out.push(rule(false));
  out.push(row(P('That is the paper. Fold it, forward it, or line a drawer with it. <b>Reply to this email</b> and tell me what I missed.') + '<p style="margin:0 0 10px;font:italic 24px/1.2 \'Segoe Script\',\'Brush Script MT\',cursive;color:' + RED + '">Akshit</p>'
    + '<p style="margin:0;font:13px/1.5 ' + F_BODY + ';color:#5a4c42">' + esc_(colophon_(d)) + '<br>You get this because you said yes to it. ' + A('{{OPTOUT}}', 'Unsubscribe', 'color:#5a4c42;') + '. {{OPTOUT_NOTE}}</p>', '14px 20px 24px'));

  const style = 'body{margin:0;padding:0}a{color:' + INK + '}@media screen and (min-width:600px){' + css.join('') + '}'
    + '@media screen and (max-width:599px){.pad{padding-left:16px!important;padding-right:16px!important}.col{display:block!important;max-width:100%!important}.line{border-left:0!important;padding-left:0!important}.in{padding-right:0!important}.next{border-top:1px solid ' + INK + ';padding-top:14px;margin-top:8px}.panel{padding-right:0!important}.panel img,.fl{max-width:100%!important}.say{height:auto!important;font-size:18px!important}.date{font-size:10px!important}.nw{white-space:nowrap}}';
  return '<!doctype html><html lang="en-IN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>' + esc_(d.subject) + '</title><style>' + style + '</style></head><body style="margin:0;padding:0;background:#E9D9C0">'
    + '<div style="display:none;max-height:0;overflow:hidden;mso-hide:all">' + esc_(d.preheader) + '&#847;&zwnj;&nbsp;'.repeat(20) + '</div>'
    + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#E9D9C0" style="background:#E9D9C0"><tr><td align="center"><!--[if mso]><table role="presentation" width="680" cellpadding="0" cellspacing="0"><tr><td><![endif]--><table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="' + PAPER + '" style="max-width:680px;background:' + PAPER + ';color:' + INK + '">' + out.join('') + '</table><!--[if mso]></td></tr></table><![endif]--></td></tr></table></body></html>';
}

// ---------- Standalone browser edition. Same issue object; newspaper and reader modes. ----------
const FONT_LINK = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Alfa+Slab+One&family=Anton&family=Source+Serif+4:ital,wght@0,400;0,700;1,400;1,700&display=swap">';
/** img: {name: dataUri}. fonts: a <style> or <link>. banner: optional watermark text. */
function renderWeb_(d, img, fonts, banner) {
  const e = esc_, nn = n => String(n).padStart(2, '0'), a = (u, t, c) => '<a href="' + e(u) + '"' + (c ? ' class="' + c + '"' : '') + ' rel="noopener">' + t + '</a>';
  const pic = (n, c) => img[n] ? '<img src="' + img[n] + '" alt="' + e(ART_ALT[n] || '') + '" class="' + (c || '') + '">' : '';
  const k = t => '<p class="k">' + e(t) + '</p>', by = t => '<p class="by">' + e(t) + '</p>', p = (t, c) => '<p' + (c ? ' class="' + c + '"' : '') + '>' + t + '</p>';
  const L = d.lead, g = d.github, b = d.debate, z = d.puzzle, ad = d.classified, h = [];
  h.push('<header>' + '<h1>' + (pic('masthead', 'mast') || '<span class="bl">AI shit</span> <span class="sig">By Akshit</span>') + '</h1><div class="date"><span>VOL. ' + nn(d.volume) + ' &ensp; NO. ' + nn(d.number) + '</span><span>' + e(d.label.toUpperCase()) + '</span><span>THE WEEKLY EDITION</span></div></header>');
  if (banner) h.push('<p class="banner">' + e(banner) + '</p>');
  const at = L ? L.paras.findIndex(x => x.head) : -1, cut = at > 0 ? at : L ? Math.ceil(L.paras.length / 2) : 0;
  const para = (from, to) => L.paras.slice(from, to).map((x, i) => p((x.head ? '<b class="r">' + e(x.head) + '.</b> ' : '') + e(x.text), from + i ? '' : 'drop')).join('');
  if (L) h.push('<section class="lead">' + k('The Big Story') + '<h2 class="head">' + a(L.url, L.lines.map(l => '<span class="ln" style="--w:' + l.width.toFixed(2) + '"><span>' + l.text.split(' ').map((t, i) => i === l.red ? '<em>' + e(t) + '</em>' : e(t)).join(' ') + '</span></span>').join(' ')) + '</h2><p class="deck">' + e(L.deck) + '</p><div class="leadgrid"><div>' + pic(L.art, 'art') + para(0, cut) + p(a(L.url, e(L.cta) + ' ↗', 'go')) + '</div><div class="story">' + para(cut) + by(L.by) + (L.also.length ? p('Also: ' + L.also.slice(0, 2).map(x => a(x.url, e(x.publisher))).join(', '), 'by') : '') + '</div></div></section>');
  h.push('<section class="cols n' + d.cols.length + '">' + d.cols.map(c => '<article class="' + (/^spot/.test(c.art || '') ? 'spot' : '') + '">' + (c.art && (!L || c.art !== L.art) ? pic(c.art, 'ic') : '') + '<div>' + k(c.kicker) + (c.big ? '<p class="big">' + e(c.big) + '</p>' : '') + '<h3>' + a(c.url, e(c.title)) + '</h3>' + p(e(c.text)) + by(c.by) + '</div></article>').join('') + '</section>');
  h.push('<section class="comic"><p class="k it">The Daily Bug</p><div class="panels">' + d.comic.panels.map(x => '<figure><figcaption>' + e(x[1]) + '</figcaption>' + pic(x[0]) + '</figure>').join('') + '</div></section><p class="folio"><span>' + BRAND + ' ✦ PAGE 1</span></p>');
  const paper = (x, first) => x ? '<article class="' + (first ? 'paper' : 'runner') + '">' + k(first ? 'Paper of the Week' : 'Runner-up') + '<h2>' + a(x.url, e(first ? x.short : x.title)) + '</h2>' + (first && (!L || L.art !== 'lead_research') ? pic('lead_research', 'art') : '') + (first && x.short !== x.title ? p('<b>' + e(x.title) + '</b>') : '') + by(x.status + ', not peer reviewed by arXiv. Submitted ' + x.date + votes_(x)) + p((first ? 'The idea, from the abstract: ' : '') + quote_(e(x.what)), first ? 'drop' : '') + (first && x.shown ? p('<b>What they report.</b> ' + quote_(e(x.shown))) : '') + (first ? p('<b class="r">The limitation.</b> ' + e(limit_(x).replace(/^./, c => c.toUpperCase()))) : '') + p(a(x.url, 'arXiv · ' + x.id + ' ↗', 'go') + (x.code ? ' &ensp; ' + a(x.code, 'Code ↗', 'go') : '')) + '</article>' : '';
  h.push('<header class="p2">' + (pic('masthead_small') || '<b>' + BRAND + '</b>') + '<span>' + e(d.label.toUpperCase()) + '</span><span>PAGE 2</span></header>');
  const notes = d.notes.length ? '<article class="rule notes">' + k('Field Notes') + pic('field_notes', 'art') + d.notes.map(n => '<h3>' + a(n.url, e(n.title)) + '</h3>' + p(e(n.text)) + (n.who || n.access ? p((n.who ? 'Worth a click for ' + e(n.who) + '. ' : '') + '<i>' + e(n.access) + '</i>') : '') + by(n.by)).join('') + '</article>' : '';
  const seen = d.social.length ? '<article class="rule">' + k('Across the internet') + d.social.map(s => p('<b>' + s.site + '.</b> ' + a(s.url, quote_(e(s.title))) + ' One user’s post, not our reporting.') + by(s.found)).join('') + '</article>' : '';
  h.push('<section class="two"><div>' + paper(d.papers[0], true) + paper(d.papers[1]) + seen + '</div><div>' + (b ? '<article>' + k('Hacker News') + '<p class="count">' + num_(b.count) + '</p><h3>comments on ' + a(b.url, quote_(e(b.title))) + '</h3>' + b.views.map((v, i) => p((i ? 'Another view: ' : 'One view: ') + quote_(e(v.text)) + ' <i>' + a(v.url, e(v.by)) + '</i>')).join('') + (b.views.length ? by(takeaway_(b)) : '') + '</article>' : '') + notes + '</div></section>');
  if (d.wire.length) h.push('<section class="wire">' + k('More from the wire') + '<div class="in">' + d.wire.map(x => p('<span class="tag">' + e(x.kicker) + '</span> ' + a(x.url, '<b>' + e(x.title) + '</b>') + '. ' + e(x.text) + ' <span class="by">' + e(x.by) + '</span>')).join('') + '</div></section>');
  h.push('<section class="rack">' + k('The Repo Rack') + '<div>' + (g.leaders ? '<article><ol>' + g.leaders.stars.map(r => '<li>' + a('https://github.com/' + r.repo, e(r.repo)) + ', ' + num_(r.count) + ' star events</li>').join('') + '</ol>' + g.leaders.forks.map(r => p('Most forked: ' + a('https://github.com/' + r.repo, e(r.repo)) + ', ' + num_(r.count) + ' fork events')).join('') + by(leaderNote_(g)) + '</article>' : '') + g.fresh.map(r => '<article><h4>' + a(r.url, e(r.name)) + '</h4>' + p(e(r.what) + ' For ' + e(r.who) + '.') + by('Why it stood out: ' + r.why + (r.meta ? '. ' + r.meta : '') + '.') + '</article>').join('') + g.talked.map(r => '<article><h4>' + a(r.url, e(r.name)) + '</h4>' + p(quote_(e(r.title))) + '<p class="by">Not new this week, but ' + a(r.thread, 'discussed on Hacker News') + ' with ' + plural_(r.points, 'point') + '.</p></article>').join('') + '</div>' + p((g.leaders ? '' : e(noBoard_()) + ' ') + a(g.trending, 'See GitHub’s own weekly Trending page') + '.') + (d.trends.topics.length ? by(trendLine_(d.trends)) : '') + '</section>');
  h.push('<section class="corner"><div>' + (pic('corner_title', 'ct') || '<p class="sig">Akshit’s Corner</p>') + k(d.corner.type) + '<h2>' + e(d.corner.title) + '</h2>' + p(e(d.corner.text)) + '</div>' + pic('corner', 'me') + '</section>');
  h.push('<section class="end"><div>' + k('The Bug Hunt') + '<h3>' + e(z.q) + '</h3><pre>' + e(z.code) + '</pre></div><div class="ad"><p class="big">' + e(ad.head) + '</p><h3>' + e(ad.title) + '</h3><div class="adin">' + pic(ad.art) + p(e(ad.text)) + '</div><p class="sat">CLASSIFIEDS · SATIRE</p></div></section>');
  h.push('<p class="ans"><b class="r">ANSWER</b> <code>' + e(z.a).replace(/\n/g, ' · ') + '</code>. ' + e(z.why) + '</p><footer>' + p('That is the paper. Fold it, forward it, or line a drawer with it.') + by(colophon_(d)) + '</footer>');
  const css = ':root{--p:' + PAPER + ';--k:' + INK + ';--r:' + RED + '}*{box-sizing:border-box}body{margin:0;background:#E9D9C0;color:var(--k);font:17px/1.48 "Source Serif 4",Georgia,serif}main{max-width:1040px;margin:0 auto;background:var(--p);padding:18px 26px 40px;container-type:inline-size}img{display:block;max-width:100%;height:auto}a{color:inherit;text-underline-offset:3px}h1,h2,h3,h4{margin:0 0 8px;overflow-wrap:anywhere;text-wrap:balance}h2 a,h3 a{text-decoration:none}a:hover{color:var(--r)}a:focus-visible,button:focus-visible{outline:3px solid var(--r);outline-offset:2px}p{margin:0 0 12px}.mast{width:100%}.bl{font:700 clamp(44px,12cqw,120px)/1 "Old English Text MT","UnifrakturCook",Georgia,serif}.sig{font:italic clamp(28px,6cqw,60px)/1.1 "Segoe Script","Brush Script MT",cursive;color:var(--r)}'
    + '.date,.p2{display:flex;justify-content:space-between;align-items:center;gap:12px;font-weight:700;font-size:clamp(10px,2cqw,18px);border-block:4px double var(--k);padding:5px 2px}.p2{border-top:0;margin:6px 0 14px}.p2 img{width:min(46%,330px)}.k{font:16px/1.2 "Alfa Slab One",Rockwell,serif;letter-spacing:.4px;text-transform:uppercase;color:var(--r);margin:0 0 6px}.lead>.k,.two .paper>.k{font-size:24px}.it{font-style:italic;font-size:26px}.lead{padding-top:12px}'
    + '.head{font-family:Anton,Impact,"Arial Narrow",sans-serif;font-weight:400;text-transform:uppercase;margin:0}.ln{display:block;white-space:nowrap;overflow:hidden;font-size:min(calc(100cqw / var(--w) * .98),230px);line-height:1.13}.ln>span{display:inline-block;transform-origin:0 50%}.head em{font-style:normal;color:var(--r)}.deck{font:italic clamp(20px,3.6cqw,36px)/1.2 "Source Serif 4",Georgia,serif;margin:6px 0 14px}.leadgrid{display:grid;grid-template-columns:minmax(0,1.62fr) minmax(0,1fr);gap:18px}.leadgrid>div+div{border-left:2px solid var(--k);padding-left:18px}.art{width:100%;margin-bottom:12px}.drop::first-letter{float:left;font:74px/58px "Alfa Slab One",Rockwell,serif;color:var(--r);padding:6px 8px 0 0}.r{color:var(--r)}.go{font:16px/1.3 "Alfa Slab One",Rockwell,serif;color:var(--r)}.by{font-style:italic;font-size:15px;color:#5a4c42}'
    + 'section{border-bottom:4px double var(--k);padding-bottom:12px;margin-bottom:14px}.cols{display:grid;grid-template-columns:1.1fr .9fr 1.1fr}.cols.n2{grid-template-columns:1fr 1fr}.cols.n1{grid-template-columns:1fr}.cols article{padding:0 16px}.cols article:first-child{padding-left:0}.cols article:last-child{padding-right:0}.cols article+article{border-left:2px solid var(--k)}.cols .spot{display:grid;grid-template-columns:104px 1fr;gap:12px;align-items:start}h3{font:700 25px/1.12 "Source Serif 4",Georgia,serif}.big,.count{font:62px/1 "Alfa Slab One",Rockwell,serif;color:var(--r);margin:0 0 6px}.count{font-size:clamp(70px,12cqw,116px)}.comic{border:0;margin:0}.panels{display:grid;grid-template-columns:repeat(3,1fr);gap:9px}figure{margin:0;border:3px solid var(--k);position:relative;display:flex;flex-direction:column;justify-content:flex-end;background:radial-gradient(#18130F 0.8px,transparent 1.1px) 0 0/7px 7px}figure img{width:100%}figcaption{font:italic 700 18px/1.2 "Source Serif 4",Georgia,serif;text-align:center;background:var(--p);border:3px solid var(--k);border-radius:28px;padding:9px 14px;margin:9px 12px 4px;align-self:center}'
    + '.folio{text-align:center;font-style:italic;border-bottom:2px solid var(--k);line-height:0;margin:22px 0 26px}.folio span{background:var(--p);padding:0 14px}.two{display:grid;grid-template-columns:minmax(0,1.58fr) minmax(0,1fr)}.two>div:first-child{padding-right:18px}.two>div+div{border-left:2px solid var(--k);padding-left:18px}.paper h2{font:700 clamp(34px,6.4cqw,66px)/1 "Source Serif 4",Georgia,serif;letter-spacing:-1px}.runner{border-top:2px solid var(--k);padding-top:10px}.runner h2{font:700 25px/1.15 "Source Serif 4",Georgia,serif}.rule{border-top:4px double var(--k);padding-top:10px}.wire .in{columns:2;column-gap:28px;column-rule:2px solid var(--k)}.wire .in p{break-inside:avoid}.tag{font:13px/1 "Alfa Slab One",Rockwell,serif;color:var(--r);text-transform:uppercase}.rack>div{display:grid;grid-template-columns:repeat(3,1fr);gap:20px}.rack h4{font:700 17px/1.25 Consolas,"Courier New",monospace}.corner{display:grid;grid-template-columns:1.3fr 1fr;gap:18px;align-items:end;padding-bottom:0}.corner h2{font:italic 700 clamp(28px,4.4cqw,44px)/1.08 "Source Serif 4",Georgia,serif}.ct{width:min(100%,380px);margin-bottom:12px}.me{width:100%}'
    + '.end{display:grid;grid-template-columns:.85fr 1fr;gap:20px}pre{border:2px solid var(--k);border-radius:4px;padding:16px 20px;font:700 17px/1.55 Consolas,"Courier New",monospace;white-space:pre-wrap;overflow-wrap:anywhere;margin:0}.ad{border:6px double var(--k);padding:14px 18px;text-align:center}.ad h3{font-style:italic}.adin{display:flex;gap:14px;align-items:center;justify-content:center;text-align:left}.adin img{width:54%}.sat{font-style:italic;font-weight:700;letter-spacing:1px;margin:0;font-size:14px}.ans{border-bottom:2px solid var(--k);padding-bottom:10px}.banner{border:3px solid var(--r);color:var(--r);font-weight:700;padding:8px 12px;margin-top:10px}.modes{max-width:1040px;margin:0 auto;padding:8px 26px;display:flex;gap:18px;justify-content:flex-end}.modes button{font:italic 16px "Source Serif 4",Georgia,serif;background:none;border:0;border-bottom:2px solid transparent;color:var(--k);cursor:pointer;padding:6px 2px}.modes [aria-pressed=true]{border-color:var(--r);font-weight:700}'
    + '.reader main{max-width:680px;font-size:20px}.reader :is(.leadgrid,.cols,.two,.rack>div,.corner,.end){display:block}.reader :is(.leadgrid>div+div,.two>div+div,.cols article+article){border-left:0;padding-left:0}.reader .cols article{padding:12px 0;border-top:1px solid var(--k)}.reader .cols article:first-child{border-top:0}.reader .two>div{padding-right:0}.reader .ad{margin-top:16px}'
    + '.reader .wire .in{columns:1}@media(max-width:900px){.cols .spot{display:block}.cols .ic{max-width:104px;margin-bottom:8px}}@media(max-width:720px){.wire .in{columns:1}.cols .spot{display:grid}main{padding:12px 16px 30px}.modes{padding:4px 16px}.leadgrid,.cols,.cols.n2,.two,.rack>div,.corner,.end,.panels{display:block}.leadgrid>div+div,.two>div+div,.cols article+article{border-left:0;padding-left:0}.two>div,.x{padding-right:0!important}.two>div+div{border-top:4px double var(--k);padding-top:12px}.cols article{padding:12px 0}.cols article+article{border-top:2px solid var(--k)}figure{margin-bottom:10px}.ad{margin-top:16px}.date{gap:6px}.date span:nth-child(2){text-align:center}.p2 span:last-child{display:none}}@media print{.modes{display:none}body{background:none}}';
  const js = "(function(){var B=document.body,bs=document.querySelectorAll('.modes button');function set(m){B.className=m;bs.forEach(function(b){b.setAttribute('aria-pressed',String(b.dataset.m===m))});fit()}function fit(){document.querySelectorAll('.ln').forEach(function(l){var s=l.firstChild;l.style.fontSize='';var f=parseFloat(getComputedStyle(l).fontSize),r=l.clientWidth/s.offsetWidth;l.style.fontSize=Math.min(230,f*r*.995)+'px'})}bs.forEach(function(b){b.onclick=function(){set(b.dataset.m);try{localStorage.setItem('mode',b.dataset.m)}catch(e){}}});var m='news';try{m=localStorage.getItem('mode')||m}catch(e){}set(m==='reader'?'reader':'news');addEventListener('resize',fit);if(document.fonts)document.fonts.ready.then(fit)})()";
  return '<!doctype html><html lang="en-IN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + BRAND + ' | ' + e(d.label) + '</title><meta name="description" content="' + e(d.preheader) + '">' + (fonts || '') + '<style>' + css + '</style></head><body class="news"><nav class="modes" aria-label="Reading mode"><button data-m="news" aria-pressed="true">Newspaper</button><button data-m="reader" aria-pressed="false">Reader</button></nav><main>' + h.join('') + '</main><script>' + js + '</script></body></html>';
}

// ---------- Sheet storage. All text is written as literal text, so nothing fetched can become a formula. ----------
function book_() { const b = SpreadsheetApp.getActiveSpreadsheet(); if (!b) throw new Error('Open the newsletter Sheet and use its menu. This script must be bound to a Sheet.'); return b; }
function tab_(id) { const s = book_().getSheetByName(TABS[id][0]); if (!s) throw new Error('Tab “' + TABS[id][0] + '” is missing. Run Setup from the menu.'); return s; }
function cell_(v) { return typeof v === 'string' && v !== '' ? "'" + v : v === null || v === undefined ? '' : v; }
function rows_(id) {
  const s = tab_(id), n = s.getLastRow(), w = TABS[id][1].length;
  return n < 2 ? [] : s.getRange(2, 1, n - 1, w).getValues().map((v, i) => ({ row: i + 2, v: v })).filter(r => r.v.some(x => x !== '' && x !== false));
}
function append_(id, list) {
  if (!list.length) return 0;
  const s = tab_(id), w = TABS[id][1].length, all = rows_(id), at = (all.length ? all[all.length - 1].row : 1) + 1, max = s.getMaxRows();
  if (at + list.length > max) s.insertRowsAfter(max, at + list.length - max);
  s.getRange(at, 1, list.length, w).setValues(list.map(r => { const o = r.map(cell_); while (o.length < w) o.push(''); return o; }));
  return at;
}
function put_(id, row, col, value) { tab_(id).getRange(row, col).setValue(cell_(value)); }
function overwrite_(id, list) {
  const s = tab_(id), w = TABS[id][1].length, old = s.getLastRow() - 1, max = s.getMaxRows();
  if (list.length + 1 > max) s.insertRowsAfter(max, list.length + 1 - max);
  if (list.length) s.getRange(2, 1, list.length, w).setValues(list.map(r => r.map(cell_)));
  if (old > list.length) s.getRange(list.length + 2, 1, old - list.length, w).clearContent();
}
function props_() { return PropertiesService.getScriptProperties(); }
function say_(task, level, msg) { try { append_('runs', [[stamp_(Date.now()), task, level, redact_(msg).slice(0, 900)]]); const s = tab_('runs'), n = s.getLastRow(); if (n > 600) s.deleteRows(2, n - 500); } catch (e) { console.log(task + ' ' + level); } }
/** Run History never contains an address. */
function redact_(s) { return String(s).replace(/[^\s<>"'(),;:]+@[^\s<>"'(),;:]+/g, '[address]'); }
function lock_(fn, wait) {
  const l = LockService.getScriptLock();
  if (!l.tryLock(wait || 20000)) throw new Error('Another run is active. Wait a few minutes and try again.');
  try { return fn(); } finally { try { SpreadsheetApp.flush(); } finally { l.releaseLock(); } }
}

/** Every public function starts here. Accepts the owner in person, or one of our own triggers. */
function guard_(e) {
  const me = String(Session.getEffectiveUser().getEmail() || '').toLowerCase(), who = String(Session.getActiveUser().getEmail() || '').toLowerCase();
  if (me !== OWNER) throw new Error('Wrong Google account. This paper runs only from its owner’s account.');
  if (who === OWNER) return;
  if (e && e.triggerUid && ScriptApp.getProjectTriggers().some(t => String(t.getUniqueId()) === String(e.triggerUid))) return;
  throw new Error('Not allowed.');
}

// ---------- Settings ----------
function settings_() {
  const o = {}, rows = rows_('settings');
  DEFAULTS.forEach(d => { const r = rows.filter(x => x.v[0] === d[0])[0]; o[d[0]] = r ? r.v[1] : d[1]; });
  const whole = (k, lo, hi) => { const n = Number(o[k]); if (o[k] === '' || Math.floor(n) !== n || n < lo || n > hi) throw new Error('Settings: ' + k + ' must be a whole number from ' + lo + ' to ' + hi + '.'); o[k] = n; };
  whole('COLLECT_HOUR', 0, 23); whole('PREPARE_HOUR', 1, 21); whole('SEND_HOUR', 2, 22); whole('MIN_STORIES', 5, 30); whole('MIN_PUBLISHERS', 3, 15); whole('RETENTION_DAYS', 16, 60);
  if (o.PREPARE_HOUR >= o.SEND_HOUR) throw new Error('Settings: PREPARE_HOUR must be earlier than SEND_HOUR.');
  o.OPTOUT_WEBAPP_URL = String(o.OPTOUT_WEBAPP_URL || '').trim();
  if (o.OPTOUT_WEBAPP_URL && !/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(o.OPTOUT_WEBAPP_URL)) throw new Error('Settings: OPTOUT_WEBAPP_URL must be the https://script.google.com/…/exec address, or blank.');
  return o;
}

// ---------- Readers and suppression ----------
const EMAIL_RE = /^[a-z0-9](?:[a-z0-9._%+'-]*[a-z0-9_+-])?@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,24}$/i;
function readerKey_(s) { return String(s || '').trim().toLowerCase(); }
function code_() { return (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''); }
function suppressed_() { return new Set(rows_('suppression').map(r => readerKey_(r.v[0]))); }
function readers_() { return rows_('readers').map(r => ({ row: r.row, email: String(r.v[0]).trim(), key: readerKey_(r.v[0]), status: String(r.v[1]).trim().toLowerCase(), confirmed: r.v[2] === true, code: String(r.v[6] || '') })).filter(r => r.key); }
/** Accepts one address per line or CSV. New rows are always pending. Returns counts only. */
function importReaders_(text, source) {
  const found = String(text).split(/[\s,;"<>]+/).map(s => s.trim()).filter(s => s.indexOf('@') > 0);
  const have = new Set(readers_().map(r => r.key)), off = suppressed_(), add = [], n = { added: 0, duplicate: 0, optedOut: 0, invalid: 0, owner: 0 };
  found.forEach(a => {
    const k = readerKey_(a);
    if (!EMAIL_RE.test(a)) n.invalid++; else if (k === OWNER) n.owner++; else if (off.has(k)) n.optedOut++; else if (have.has(k)) n.duplicate++;
    else { have.add(k); add.push([a, 'pending', false, stamp_(Date.now()), '', source, code_()]); n.added++; }
  });
  const at = append_('readers', add);
  if (add.length) tab_('readers').getRange(at, 3, add.length, 1).insertCheckboxes();
  return n;
}
/** Active, confirmed, not suppressed, unique and never the owner. */
function activeReaders_() {
  const off = suppressed_(), seen = new Set();
  return readers_().filter(r => r.status === 'active' && EMAIL_RE.test(r.email) && r.key !== OWNER && !off.has(r.key) && !seen.has(r.key) && seen.add(r.key));
}
function suppress_(key, how) {
  key = readerKey_(key);
  if (!suppressed_().has(key)) append_('suppression', [[key, stamp_(Date.now()), how]]);
  readers_().filter(r => r.key === key).forEach(r => { put_('readers', r.row, 2, 'unsubscribed'); put_('readers', r.row, 3, false); });
}

// ---------- Stories ----------
function rowToRecord_(v) { let m = {}; try { m = JSON.parse(v[11] || '{}'); } catch (e) { m = {}; } return { url: link_(v[0]), type: v[1], source: v[2], publisher: v[3], category: v[4], kind: v[5], title: clean_(v[6], 240), excerpt: clean_(v[7], 2400), published: Number(v[8]), first: Number(v[9]), last: Number(v[10]), metrics: m }; }
function loadStories_() { return rows_('stories').map(r => rowToRecord_(r.v)).filter(r => r.url && r.title && isFinite(r.published)); }
/** Keeps first-seen time, refreshes metrics, drops anything beyond the retention window. */
function mergeStories_(old, fresh, now, days) {
  const map = {}, id = r => r.type + '|' + (r.type === 'paper' ? r.metrics.week : '') + '|' + urlKey_(r.url);
  old.concat(fresh).forEach(r => { const k = id(r), p = map[k]; if (!p) map[k] = r; else map[k] = Object.assign({}, p, r, { first: Math.min(p.first || r.first, r.first), excerpt: r.excerpt || p.excerpt }); });
  return Object.keys(map).map(k => map[k]).filter(r => (r.type === 'paper' ? r.last : r.published) >= now - days * DAY && r.published <= now + HOUR).sort((a, b) => b.published - a.published).slice(0, 4000);
}
function collect_() {
  const now = Date.now(), cfg = settings_(), log = [], done = issueWeek_(now), current = weekFrom_(done.end);
  DEADLINE_ = now + 200000;
  const src = rows_('sources').filter(r => r.v[4] === true && link_(r.v[3])).map(r => ({ row: r.row, id: String(r.v[0]), name: clean_(r.v[1], 60), publisher: clean_(r.v[2], 60) || clean_(r.v[1], 60), url: link_(r.v[3]), category: String(r.v[5]), kind: String(r.v[6]), lastSuccess: r.v[7] ? Date.parse(String(r.v[7]).replace(' IST', ':00+05:30').replace(' ', 'T')) || 0 : 0 }));
  const feeds = collectFeeds_(src, now, done.start), records = feeds.records;
  src.forEach(s => { const h = feeds.health[s.id]; tab_('sources').getRange(s.row, 8, 1, 2).setValues([[h.ok ? cell_(stamp_(now)) : s.lastSuccess ? cell_(stamp_(s.lastSuccess)) : '', cell_((h.ok ? 'OK. ' : 'FAILED. ') + h.message)]]); if (!h.ok) log.push({ source: s.name, error: h.message }); });
  [done, current].forEach(w => {
    const end = Math.min(w.end, now), span = { start: w.start, end: end, key: w.key };
    if (end - w.start < HOUR) return;
    records.push.apply(records, attempt_('Hacker News', log, () => collectHN_(span, now), []));
    records.push.apply(records, attempt_('GitHub search', log, () => collectRepos_(span, now), []));
    const papers = attempt_('Hugging Face Papers', log, () => collectPapers_(w, now), []);
    records.push.apply(records, papers.length || w !== done ? papers : attempt_('arXiv', log, () => arxivRecent_(w, now), []));
  });
  const all = mergeStories_(loadStories_(), records, now, cfg.RETENTION_DAYS);
  overwrite_('stories', all.map(r => [r.url, r.type, r.source, r.publisher, r.category, r.kind, r.title, r.excerpt, r.published, r.first, r.last, JSON.stringify(r.metrics)]));
  const ok = src.filter(s => feeds.health[s.id].ok).length;
  props_().setProperty('LAST_COLLECT', JSON.stringify({ at: now, ok: ok, total: src.length }));
  say_('Refresh', log.length ? 'WARN' : 'OK', ok + '/' + src.length + ' feeds. ' + records.length + ' items read, ' + all.length + ' kept.' + (log.length ? ' Degraded: ' + log.map(l => l.source + ' (' + l.error + ')').join('; ') : ''));
  return { ok: ok, total: src.length, kept: all.length, degraded: log };
}
function health_(now) { let h = null; try { h = JSON.parse(props_().getProperty('LAST_COLLECT') || 'null'); } catch (e) { h = null; } return h ? { ok: h.ok, total: h.total, ageHours: (now - h.at) / HOUR } : { ok: 0, total: 1, ageHours: 999 }; }
function picksFor_(w) {
  return rows_('picks').map(r => ({ week: isDate_(r.v[0]) ? dayKey_(r.v[0].getTime()) : String(r.v[0]).trim(), action: String(r.v[1]).trim().toLowerCase(), url: link_(r.v[2]), key: urlKey_(r.v[2]), title: clean_(r.v[3], 240), text: String(r.v[4]).split('\n').map(t => clean_(t, 1200)).join('\n').trim() })).filter(p => p.action && (!p.week || p.week === w.key));
}

// ---------- Artwork ----------
function artwork_(names) {
  const rows = rows_('artwork'), out = {};
  names.forEach(n => { const c = rows.filter(r => r.v[0] === n).sort((a, b) => a.v[1] - b.v[1]).map(r => String(r.v[2]).slice(1)).join(''); if (c) out[n] = c; });
  return out;
}

// ---------- Immutable snapshots ----------
function saveSnapshot_(issue, status) {
  const have = Object.keys(artwork_(artFor_(issue))), html = renderEmail_(issue, { have: have }), text = plain_(issue), json = JSON.stringify(issue);
  const id = issue.key + '-' + hash_(html + '\u0000' + text + '\u0000' + json).slice(0, 16), rows = [];
  if (html.length > 90000) throw new Error('Issue HTML is ' + html.length + ' characters, above the 90,000 limit.');
  [['html', html], ['text', text], ['json', json]].forEach(p => { for (let i = 0; i * 40000 < p[1].length; i++) rows.push([id, p[0], i, '~' + p[1].slice(i * 40000, (i + 1) * 40000)]); });
  if (!rows_('snapshots').some(r => r.v[0] === id)) append_('snapshots', rows);
  append_('issues', [[issue.key, issue.number, status, issue.subject, id, stamp_(Date.now()), issue.library.join(','), issue.problems.join('; ')]]);
  return id;
}
function loadSnapshot_(id) {
  const rows = rows_('snapshots').filter(r => r.v[0] === id), part = n => rows.filter(r => r.v[1] === n).sort((a, b) => a.v[2] - b.v[2]).map(r => String(r.v[3]).slice(1)).join('');
  const s = { id: id, html: part('html'), text: part('text'), json: part('json') };
  if (id.slice(-16) !== hash_(s.html + '\u0000' + s.text + '\u0000' + s.json).slice(0, 16)) throw new Error('Snapshot check failed for ' + id + '. It was edited or is incomplete, so nothing was sent.');
  s.issue = JSON.parse(s.json); return s;
}
/** Only frozen rows count. Drafts live nowhere but in the preview. */
function issueRow_(key) { const r = rows_('issues').filter(x => issueKey_(x.v[0]) === key); return r.length ? { row: r[r.length - 1].row, key: key, number: Number(r[r.length - 1].v[1]), status: String(r[r.length - 1].v[2]), snapshot: String(r[r.length - 1].v[4]) } : null; }
function isDate_(v) { return Object.prototype.toString.call(v) === '[object Date]'; }
function issueKey_(v) { return isDate_(v) ? dayKey_(v.getTime()) : String(v); }
function nextNumber_(key) { const r = issueRow_(key); if (r && r.number) return r.number; return rows_('issues').reduce((m, x) => Math.max(m, Number(x.v[1]) || 0), 0) + 1; }
function usedLibrary_() { const o = []; rows_('issues').filter(r => r.v[2] !== 'held').forEach(r => o.push.apply(o, String(r.v[6]).split(',').filter(Boolean))); return o; }
function pruneSnapshots_() {
  const keep = rows_('issues').map(r => String(r.v[4])).filter(Boolean).slice(-8), rows = rows_('snapshots');
  if (rows.some(r => keep.indexOf(r.v[0]) < 0)) overwrite_('snapshots', rows.filter(r => keep.indexOf(r.v[0]) >= 0).map(r => r.v));
}

// ---------- Issue building and delivery ----------
function build_(now) {
  const w = issueWeek_(now), cfg = settings_(), recs = loadStories_();
  const hosts = rows_('sources').map(r => host_(r.v[3])).filter(Boolean);
  DEADLINE_ = Date.now() + 120000;
  return compose_(recs, w, { now: now, picks: picksFor_(w), used: usedLibrary_(), number: nextNumber_(w.key), cfg: cfg, health: health_(now), hosts: hosts });
}
function optOut_(reader, cfg) {
  if (cfg.OPTOUT_WEBAPP_URL && reader.code) return { url: cfg.OPTOUT_WEBAPP_URL + '?t=' + reader.code, note: 'The link opens a page with one button. Press it and the paper stops.' };
  return { url: 'mailto:' + OWNER + '?subject=' + encodeURIComponent('STOP ' + BRAND) + '&body=' + encodeURIComponent('Please stop sending me the paper. Code: ' + String(reader.code).slice(0, 12)), note: 'Unsubscribe opens an email that says STOP. Send it and Akshit removes you before the next issue.' };
}
function message_(snap, reader, cfg, images, preview) {
  const o = optOut_(reader, cfg), blobs = {};
  Object.keys(images).forEach(n => { blobs[n] = Utilities.newBlob(Utilities.base64Decode(images[n]), 'image/png', n + '.png'); });
  return { to: reader.email, name: SENDER, replyTo: OWNER, subject: (preview ? '[PREVIEW] ' : '') + snap.issue.subject, htmlBody: snap.html.split('{{OPTOUT}}').join(esc_(o.url)).split('{{OPTOUT_NOTE}}').join(esc_(o.note)), body: snap.text.split('{{OPTOUT}}').join(o.url + '\n' + o.note), inlineImages: blobs };
}
function imagesFor_(html, issue) { const all = artwork_(artFor_(issue)), out = {}; Object.keys(all).forEach(n => { if (html.indexOf('cid:' + n + '"') >= 0) out[n] = all[n]; }); return out; }
/** Private note to the owner, at most once per reason. */
function alertOwner_(id, subject, body) {
  const p = props_(), k = 'ALERT_' + id;
  if (p.getProperty(k)) return;
  try { MailApp.sendEmail({ to: OWNER, name: BRAND, subject: '[ALERT] ' + subject, body: body + '\n\nOpen the newsletter Sheet and check Run History.' }); p.setProperty(k, String(Date.now())); } catch (e) { say_('Alert', 'ERROR', 'Could not email the owner: ' + e.message); }
}
/** Freezes this week's issue once. Later calls return the same snapshot. */
function prepare_(now) {
  const w = issueWeek_(now), old = issueRow_(w.key);
  if (old && old.status !== 'held') return old;
  let fresh = null;
  if (health_(now).ageHours > 1) { fresh = collect_(); }
  const issue = build_(now);
  if (issue.problems.length) {
    if (old) { put_('issues', old.row, 8, issue.problems.join('; ')); put_('issues', old.row, 6, stamp_(now)); } else append_('issues', [[w.key, issue.number, 'held', issue.subject, '', stamp_(now), '', issue.problems.join('; ')]]);
    say_('Prepare', 'HELD', issue.problems.join('; '));
    return { key: w.key, status: 'held', problems: issue.problems };
  }
  if (old) tab_('issues').deleteRow(old.row);
  const id = saveSnapshot_(issue, 'ready');
  loadSnapshot_(id); pruneSnapshots_();
  say_('Prepare', issue.degraded.length ? 'WARN' : 'OK', 'Issue ' + issue.number + ' frozen as ' + id + '. ' + issue.words + ' words.' + (issue.degraded.length ? ' Degraded: ' + issue.degraded.map(l => l.source + ' (' + l.error + ')').join('; ') : ''));
  return issueRow_(w.key);
}

/** reserved -> sending -> accepted | failed | uncertain. "uncertain" is never retried automatically. */
function ledger_(key) { const o = {}; rows_('delivery').filter(r => issueKey_(r.v[0]) === key).forEach(r => { o[r.v[1]] = { row: r.row, status: String(r.v[2]), attempts: Number(r.v[3]) || 0 }; }); return o; }
function mark_(row, status, attempts, detail) { tab_('delivery').getRange(row, 3, 1, 4).setValues([[status, attempts, cell_(stamp_(Date.now())), cell_(redact_(detail || '').slice(0, 200))]]); SpreadsheetApp.flush(); }
/** Errors that prove Google refused the message before accepting it. Anything else is ambiguous. */
function refused_(msg) { return /invalid (?:email|recipient|argument)|invalid to|no recipient|too many times|quota|limit exceeded|not authori[sz]ed|authori[sz]ation|permission|exceeds? (?:the )?(?:maximum|size)|too large/i.test(msg); }
function deliver_(now, retryFailed) {
  const started = Date.now(), cfg = settings_(), w = issueWeek_(now);
  if (props_().getProperty('LIVE') !== 'yes') { say_('Delivery', 'SKIP', 'Weekly delivery is not enabled. Nothing sent.'); return { status: 'disabled', sent: 0 }; }
  const issue = prepare_(now);
  if (issue.status === 'held') { alertOwner_('held_' + w.key, 'This week’s issue is on hold', 'Nothing was sent to readers.\n\nReasons:\n- ' + issue.problems.join('\n- ') + '\n\nFix: refresh stories or add pins in Editor Picks, then use “Retry held issue or verified failures”.'); return { status: 'held', sent: 0, problems: issue.problems }; }
  const snap = loadSnapshot_(issue.snapshot), led = ledger_(w.key);
  // A row left in "sending" means an earlier run died mid-call. Gmail may have accepted it, so do not repeat it.
  Object.keys(led).forEach(k => { if (led[k].status === 'sending') { led[k].status = 'uncertain'; mark_(led[k].row, 'uncertain', led[k].attempts, 'Run stopped during the call. Check Sent mail.'); } });
  const people = activeReaders_(), due = people.filter(r => { const l = led[r.key]; return !l || l.status === 'reserved' || (retryFailed && l.status === 'failed'); });
  const remaining = MailApp.getRemainingDailyQuota();
  if (due.length && remaining < due.length + 1) {
    say_('Delivery', 'HELD', 'Quota ' + remaining + ', needed ' + (due.length + 1) + '. Nothing sent.');
    if (remaining > 0) alertOwner_('quota_' + w.key + '_' + dayKey_(now), 'Not enough Gmail quota', 'Needed ' + (due.length + 1) + ' sends, Google allows ' + remaining + ' right now. Nothing was sent. Quota resets about 24 hours after first use. Then use “Retry held issue or verified failures”.');
    return { status: 'quota', sent: 0, needed: due.length + 1, remaining: remaining };
  }
  const fresh = due.filter(r => !led[r.key]);
  if (fresh.length) { const at = append_('delivery', fresh.map(r => [w.key, r.key, 'reserved', 0, stamp_(Date.now()), ''])); fresh.forEach((r, i) => { led[r.key] = { row: at + i, status: 'reserved', attempts: 0 }; }); SpreadsheetApp.flush(); }
  const images = imagesFor_(snap.html, snap.issue), n = { sent: 0, failed: 0, uncertain: 0, skipped: 0, left: 0 };
  for (let i = 0; i < due.length; i++) {
    const r = due[i], l = led[r.key];
    if (Date.now() - started > 270000 || props_().getProperty('LIVE') !== 'yes') { n.left = due.length - i; break; }
    if (!activeReaders_().some(x => x.key === r.key)) { mark_(l.row, 'skipped', l.attempts, 'Opted out or inactive before sending.'); n.skipped++; continue; }
    const msg = message_(snap, r, cfg, images, false);
    l.attempts++; mark_(l.row, 'sending', l.attempts, '');
    try { MailApp.sendEmail(msg); mark_(l.row, 'accepted', l.attempts, 'Accepted by Google. Not proof of inbox delivery.'); n.sent++; } catch (e) {
      const sure = refused_(String(e.message || e)); mark_(l.row, sure ? 'failed' : 'uncertain', l.attempts, e.message || e); if (sure) n.failed++; else n.uncertain++;
      if (/too many times|quota|limit exceeded/i.test(e.message)) { n.left = due.length - i - 1; break; }
    }
  }
  const after = ledger_(w.key), open = people.filter(r => !after[r.key] || ['reserved', 'failed', 'uncertain'].indexOf(after[r.key].status) >= 0).length;
  put_('issues', issue.row, 3, open ? 'partial' : people.length ? 'sent' : 'ready');
  const line = n.sent + ' accepted, ' + n.failed + ' failed, ' + n.uncertain + ' uncertain, ' + n.skipped + ' skipped, ' + n.left + ' not started.';
  say_('Delivery', open ? 'WARN' : 'OK', 'Issue ' + issue.number + ': ' + line);
  if (n.failed || n.uncertain || n.left) alertOwner_('partial_' + w.key, 'Some copies did not go out cleanly', line + '\nFailed and not-started copies can be retried from the menu. For uncertain ones, check Gmail Sent first. If the copy is not there, change its status to failed in Delivery Status and retry.');
  return Object.assign({ status: open ? 'partial' : 'sent' }, n);
}

// ---------- Menu, triggers and web opt-out. Everything without a trailing underscore is reachable, so everything is guarded. ----------
function onOpen() {
  SpreadsheetApp.getUi().createMenu('AI shit By Akshit')
    .addItem('1. Setup or repair', 'setup').addItem('2. Install artwork…', 'openArtworkDialog').addItem('3. Import readers…', 'openReaderDialog').addSeparator()
    .addItem('Refresh stories now', 'refreshNow').addItem('Build preview (on screen)', 'buildPreview').addItem('Send preview to owner', 'sendPreview').addItem('Rehearse delivery (no mail)', 'rehearse').addItem('Test live sources', 'diagnose').addSeparator()
    .addItem('Approve ticked pending readers', 'approveReaders').addItem('Unsubscribe a reader…', 'unsubscribeReader').addSeparator()
    .addItem('ENABLE weekly delivery / apply new timing', 'enableWeekly').addItem('Send this week’s issue NOW', 'sendNow').addItem('Pause delivery', 'pauseDelivery').addItem('Retry held issue or verified failures', 'retryDelivery').addItem('Status', 'showStatus').addToUi();
}
function tell_(title, msg) { try { SpreadsheetApp.getUi().alert(title, msg, SpreadsheetApp.getUi().ButtonSet.OK); } catch (e) { console.log(title + '\n' + msg); } }
function ask_(title, msg) { const u = SpreadsheetApp.getUi(); return u.alert(title, msg, u.ButtonSet.YES_NO) === u.Button.YES; }
/** Runs a menu action, records errors and shows them in plain language. */
function act_(task, fn) { try { return fn(); } catch (e) { say_(task, 'ERROR', e.message); tell_(task + ' did not finish', String(e.message)); return null; } }

function setup() {
  guard_();
  lock_(() => {
    const b = book_(); b.setSpreadsheetTimeZone(ZONE);
    Object.keys(TABS).forEach(id => {
      const name = TABS[id][0], head = TABS[id][1]; if (b.getSheetByName(name)) return;
      const s = b.insertSheet(name); s.getRange(1, 1, 1, head.length).setValues([head.map(cell_)]).setFontWeight('bold').setBackground(INK).setFontColor(PAPER); s.setFrozenRows(1); s.setColumnWidths(1, head.length, 170);
      if (name[0] === '_') s.hideSheet();
    });
    const have = rows_('settings').map(r => r.v[0]); append_('settings', DEFAULTS.filter(d => have.indexOf(d[0]) < 0));
    const ids = rows_('sources').map(r => String(r.v[0])), add = SOURCES.filter(s => ids.indexOf(s[0]) < 0), at = append_('sources', add.map(s => s.concat(['', ''])));
    if (add.length) tab_('sources').getRange(at, 5, add.length, 1).insertCheckboxes();
    const rule = list => SpreadsheetApp.newDataValidation().requireValueInList(list, true).setAllowInvalid(false).build();
    tab_('picks').getRange(2, 2, 300, 1).setDataValidation(rule(['pin', 'exclude', 'social', 'headline', 'deck', 'story', 'corner']));
    tab_('delivery').getRange(2, 3, 2000, 1).setDataValidation(rule(['reserved', 'sending', 'accepted', 'failed', 'uncertain', 'skipped']));
    trigger_('collectDaily', t => t.everyDays(1).atHour(settings_().COLLECT_HOUR));
    say_('Setup', 'OK', 'Tabs and daily collection are ready. No reader mail is enabled by setup.');
  });
  tell_('Setup is ready', 'Tabs created. Stories will now be collected every evening.\n\nNothing can go to readers yet. Next: Install artwork, then Import readers, then Send preview to owner.');
}
/** Exactly one trigger per handler. */
function trigger_(fn, schedule) { dropTriggers_([fn]); schedule(ScriptApp.newTrigger(fn).timeBased().inTimezone(ZONE)).create(); }
function dropTriggers_(names) { ScriptApp.getProjectTriggers().filter(t => names.indexOf(t.getHandlerFunction()) >= 0).forEach(t => ScriptApp.deleteTrigger(t)); }

// Scheduled entry points
function collectDaily(e) { guard_(e); lock_(collect_, 60000); }
function prepareWeekly(e) { guard_(e); if (props_().getProperty('LIVE') !== 'yes') return; lock_(() => { collect_(); prepare_(Date.now()); }, 60000); }
function deliverWeekly(e) {
  guard_(e);
  try { lock_(() => deliver_(Date.now(), false), 120000); } catch (err) { say_('Delivery', 'ERROR', err.message); alertOwner_('error_' + issueWeek_(Date.now()).key, 'Weekly delivery stopped', 'Reason: ' + redact_(err.message) + '\n\nCheck Delivery Status, then use the retry menu item. Accepted copies are never sent twice.'); }
}

function refreshNow() { guard_(); act_('Refresh', () => { const r = lock_(collect_); tell_('Stories refreshed', r.ok + ' of ' + r.total + ' feeds worked. ' + r.kept + ' items stored.' + (r.degraded.length ? '\n\nDegraded:\n' + r.degraded.map(d => d.source + ': ' + d.error).join('\n') : '')); }); }
/** Frozen issue if this week has one, otherwise a fresh draft that is not saved. */
function current_() {
  const now = Date.now(), row = issueRow_(issueWeek_(now).key);
  if (row && row.snapshot) return loadSnapshot_(row.snapshot);
  if (health_(now).ageHours > 6) collect_();
  const issue = build_(now), have = Object.keys(artwork_(artFor_(issue)));
  return { id: 'draft', issue: issue, html: renderEmail_(issue, { have: have, banner: issue.problems.length ? 'HELD: ' + issue.problems.join('; ') : '' }), text: plain_(issue) };
}
function buildPreview() {
  guard_();
  act_('Preview', () => {
    const s = lock_(current_), art = artwork_(Object.keys(ART_ALT)), img = {}; Object.keys(art).forEach(n => { img[n] = 'data:image/png;base64,' + art[n]; });
    const web = renderWeb_(s.issue, img, FONT_LINK, s.issue.problems.length ? 'HELD: ' + s.issue.problems.join('; ') : ''), b64 = Utilities.base64Encode(web, Utilities.Charset.UTF_8);
    const page = '<style>body{margin:0;font:15px Georgia}iframe{width:100%;height:620px;border:1px solid #18130F}a{display:inline-block;margin:0 0 8px;color:#D62412;font-weight:bold}</style><a id="d" download="AI-shit-By-Akshit-' + s.issue.key + '.html">Download this edition as one HTML file</a><iframe id="f" sandbox="allow-scripts allow-popups" title="Preview"></iframe><script>var b=Uint8Array.from(atob("' + b64 + '"),function(c){return c.charCodeAt(0)}),u=URL.createObjectURL(new Blob([b],{type:"text/html"}));document.getElementById("d").href=u;document.getElementById("f").srcdoc=new TextDecoder().decode(b);</script>';
    say_('Preview', s.issue.problems.length ? 'HELD' : 'OK', 'Built on screen. ' + s.issue.words + ' words.');
    SpreadsheetApp.getUi().showModalDialog(HtmlService.createHtmlOutput(page).setWidth(1100).setHeight(690), 'Preview: ' + s.issue.label);
  });
}
/** Goes to the owner constant and nowhere else. */
function sendPreview() {
  guard_();
  act_('Preview email', () => {
    if (MailApp.getRemainingDailyQuota() < 1) throw new Error('Gmail quota is used up for now. Try again tomorrow.');
    const s = lock_(current_), images = imagesFor_(s.html, s.issue), m = message_(s, { email: OWNER, code: '' }, { OPTOUT_WEBAPP_URL: '' }, images, true);
    MailApp.sendEmail(m);
    if (!s.issue.problems.length) props_().setProperty('PREVIEW_OK', String(Date.now()));
    say_('Preview email', s.issue.problems.length ? 'HELD' : 'OK', 'Sent to owner only.' + (s.issue.problems.length ? ' Problems: ' + s.issue.problems.join('; ') : ''));
    tell_('Preview sent to you', (s.issue.problems.length ? 'This issue would be HELD: ' + s.issue.problems.join('; ') : 'All quality checks passed.') + (Object.keys(images).length ? '' : '\n\nArtwork is not installed yet, so the preview has no pictures.') + '\n\nNo reader received anything.');
  });
}
/** Everything a real run would check, without calling MailApp.sendEmail. */
function rehearse() {
  guard_();
  act_('Rehearsal', () => {
    const now = Date.now(), cfg = settings_(), s = lock_(current_), led = ledger_(issueWeek_(now).key), due = activeReaders_().filter(r => !led[r.key] || led[r.key].status === 'reserved').length, quota = MailApp.getRemainingDailyQuota(), images = imagesFor_(s.html, s.issue);
    const kb = n => Math.round(n / 1024) + ' KB', pics = Object.keys(images).reduce((n, k) => n + images[k].length * 0.75, 0);
    const out = ['Issue: ' + s.issue.label + (s.id === 'draft' ? ' (draft)' : ' (frozen)'), 'Quality checks: ' + (s.issue.problems.length ? 'HELD, ' + s.issue.problems.join('; ') : 'passed'), 'Would mail: ' + due + ' readers', 'Gmail quota: ' + quota + (quota < due + 1 ? ' (NOT enough)' : ' (enough)'), 'HTML ' + kb(s.html.length) + ', pictures ' + kb(pics), 'Opt-out: ' + (cfg.OPTOUT_WEBAPP_URL ? 'web page' : 'STOP email')];
    say_('Rehearsal', 'DRY RUN', out.join('; ')); tell_('Rehearsal only. No mail was sent.', out.join('\n'));
  });
}
function diagnose() {
  guard_();
  act_('Source test', () => {
    const w = issueWeek_(Date.now()), log = [], now = Date.now(); DEADLINE_ = now + 150000;
    const src = rows_('sources').filter(r => r.v[4] === true).map(r => ({ id: String(r.v[0]), name: r.v[1], publisher: r.v[2], url: link_(r.v[3]), category: r.v[5], kind: r.v[6], lastSuccess: now })), f = collectFeeds_(src, now, now);
    src.forEach(s => log.push({ source: s.name, error: (f.health[s.id].ok ? 'OK, ' : 'FAILED, ') + f.health[s.id].message }));
    const t = (n, fn) => { const l = [], r = attempt_(n, l, fn, null); log.push({ source: n, error: l.length ? 'FAILED, ' + l[0].error : 'OK' + (Array.isArray(r) ? ', ' + r.length + ' items' : '') }); return r; };
    t('Hacker News', () => collectHN_(w, now)); const repos = t('GitHub search', () => collectRepos_(w, now)) || []; t('Hugging Face Papers', () => collectPapers_(w, now)); t('arXiv', () => arxivRecent_(w, now)); t('GitHub weekly events', () => weeklyLeaders_(w, repos));
    say_('Source test', 'OK', log.map(l => l.source + ': ' + l.error).join('; ')); tell_('Live source test', log.map(l => l.source + ': ' + l.error).join('\n'));
  });
}

// ---------- Readers ----------
function approveReaders() {
  guard_();
  act_('Approve readers', () => {
    const off = suppressed_(), list = readers_().filter(r => r.status === 'pending' && r.confirmed && !off.has(r.key));
    if (!list.length) { tell_('Nobody to approve', 'Tick “Opt-in confirmed” beside each pending reader who has said yes, then run this again.'); return; }
    if (!ask_('Approve ' + plural_(list.length, 'reader') + '?', 'Only continue if each ticked person has personally agreed to get this newsletter.')) return;
    lock_(() => list.forEach(r => { put_('readers', r.row, 2, 'active'); put_('readers', r.row, 5, stamp_(Date.now())); }));
    say_('Approve readers', 'OK', list.length + ' activated.'); tell_('Done', plural_(list.length, 'reader') + ' activated. This does not send anything.');
  });
}
function unsubscribeReader() {
  guard_();
  act_('Unsubscribe', () => {
    const u = SpreadsheetApp.getUi(), r = u.prompt('Unsubscribe a reader', 'Paste the email address, or the code from the STOP email:', u.ButtonSet.OK_CANCEL);
    if (r.getSelectedButton() !== u.Button.OK) return;
    const q = readerKey_(r.getResponseText()), hit = readers_().filter(x => x.key === q || (q.length >= 12 && x.code.indexOf(q) === 0))[0], key = hit ? hit.key : EMAIL_RE.test(q) ? q : '';
    if (!key) { tell_('Not found', 'No reader matches that address or code.'); return; }
    lock_(() => suppress_(key, 'Owner, on request')); say_('Unsubscribe', 'OK', 'One reader suppressed.'); tell_('Unsubscribed', 'This reader will not be mailed again, even if imported later.');
  });
}
function openReaderDialog() {
  guard_();
  SpreadsheetApp.getUi().showModalDialog(HtmlService.createHtmlOutput('<style>body{font:15px Georgia;color:#18130F}textarea{width:100%;height:190px;box-sizing:border-box}button{padding:8px 16px}</style><p>Choose your private CSV, or paste addresses, one per line. New readers stay pending.</p><input type="file" id="f" accept=".csv,.txt" aria-label="CSV file"><p><textarea id="t" aria-label="Addresses"></textarea></p><button id="b">Import</button> <span id="s" role="status"></span><script>var $=function(i){return document.getElementById(i)};$("f").onchange=function(){this.files[0].text().then(function(x){$("t").value=x})};$("b").onclick=function(){$("b").disabled=true;google.script.run.withSuccessHandler(function(m){$("s").textContent=m;$("t").value=""}).withFailureHandler(function(e){$("s").textContent=e.message;$("b").disabled=false}).importReaders($("t").value)}</script>').setWidth(480).setHeight(390), 'Import readers');
}
function importReaders(text) {
  guard_();
  const n = lock_(() => importReaders_(String(text).slice(0, 200000), 'Import'));
  say_('Import', 'OK', JSON.stringify(n));
  return n.added + ' added as pending. ' + n.duplicate + ' already there, ' + n.optedOut + ' opted out earlier (left alone), ' + n.invalid + ' invalid' + (n.owner ? ', owner address skipped' : '') + '.';
}
function openArtworkDialog() {
  guard_();
  SpreadsheetApp.getUi().showModalDialog(HtmlService.createHtmlOutput('<style>body{font:15px Georgia;color:#18130F}</style><p>Choose <b>artwork-pack.json</b> from the project folder.</p><input type="file" id="f" accept=".json" aria-label="Artwork pack"><p id="s" role="status"></p><script>var s=document.getElementById("s");document.getElementById("f").onchange=function(){this.files[0].text().then(function(t){var p=JSON.parse(t),n=Object.keys(p),i=0;(function go(){if(i>=n.length){s.textContent="Done. "+n.length+" pictures installed. You can close this.";return}s.textContent="Installing "+(i+1)+" of "+n.length;google.script.run.withSuccessHandler(function(){i++;go()}).withFailureHandler(function(e){s.textContent=e.message}).installArtwork(n[i],p[n[i]])})()}).catch(function(){s.textContent="That file is not the artwork pack."})}</script>').setWidth(430).setHeight(190), 'Install artwork');
}
function installArtwork(name, data) {
  guard_();
  if (!Object.prototype.hasOwnProperty.call(ART_ALT, name) || !/^iVBORw0KGgo[A-Za-z0-9+/=]+$/.test(data) || data.length > 400000) throw new Error('Unexpected picture: ' + clean_(name, 40));
  lock_(() => { const keep = rows_('artwork').filter(r => r.v[0] !== name).map(r => r.v), add = []; for (let i = 0; i * 40000 < data.length; i++) add.push([name, i, '~' + data.slice(i * 40000, (i + 1) * 40000)]); overwrite_('artwork', keep.concat(add)); });
  return name;
}

// ---------- Launch controls ----------
function enableWeekly() {
  guard_();
  act_('Enable', () => {
    const cfg = settings_(), n = activeReaders_().length;
    if (!props_().getProperty('PREVIEW_OK')) throw new Error('Send yourself a preview that passes all checks first.');
    if (!n) throw new Error('No active readers yet. Approve at least one confirmed reader first.');
    const when = nextSend_(Date.now(), cfg.SEND_HOUR);
    if (!ask_('Start weekly delivery?', 'This is the launch switch. ' + plural_(n, 'active reader') + ' will get the paper every Wednesday without asking you again.\n\nNext window: ' + when + '\n\nStart?')) return;
    lock_(() => {
      trigger_('collectDaily', t => t.everyDays(1).atHour(cfg.COLLECT_HOUR));
      trigger_('prepareWeekly', t => t.onWeekDay(ScriptApp.WeekDay.WEDNESDAY).atHour(cfg.PREPARE_HOUR));
      trigger_('deliverWeekly', t => t.onWeekDay(ScriptApp.WeekDay.WEDNESDAY).atHour(cfg.SEND_HOUR));
      props_().setProperty('LIVE', 'yes');
    });
    say_('Enable', 'OK', 'Weekly delivery is on. Next window: ' + when); tell_('Weekly delivery is ON', 'Next window: ' + when + '\n\nUse Pause delivery to stop at any time.');
  });
}
function pauseDelivery() {
  guard_();
  props_().deleteProperty('LIVE'); dropTriggers_(['prepareWeekly', 'deliverWeekly']);
  say_('Pause', 'OK', 'Weekly delivery is off. Evening collection continues.'); tell_('Delivery paused', 'No reader will be mailed. Evening collection continues so you can resume without a gap.');
}
/** For a launch day or a missed window. Same ledger, so nobody gets a second copy. */
function sendNow() { guard_(); sendCurrent_('Send now', 'Send this week’s issue now?'); }
function retryDelivery() { guard_(); sendCurrent_('Retry', 'Retry this week’s issue?'); }
function sendCurrent_(task, title) {
  act_(task, () => {
    if (props_().getProperty('LIVE') !== 'yes') throw new Error('Weekly delivery is off. Enable it first.');
    const w = issueWeek_(Date.now());
    if (!ask_(title, 'Issue week: ' + w.label + '\nActive readers: ' + activeReaders_().length + '\n\nThis sends real mail to active readers who have not received this issue: held, not started or verified failed. Accepted and uncertain copies are left alone.')) return;
    const r = lock_(() => deliver_(Date.now(), true));
    tell_(task + ' finished', r.status === 'held' ? 'Still on hold: ' + r.problems.join('; ') : r.status === 'quota' ? 'Quota is too low: ' + r.remaining + ' left, ' + r.needed + ' needed.' : r.sent + ' accepted, ' + r.failed + ' failed, ' + r.uncertain + ' uncertain, ' + r.left + ' not started.');
  });
}
function showStatus() {
  guard_();
  act_('Status', () => {
    const now = Date.now(), cfg = settings_(), all = readers_(), h = health_(now), w = issueWeek_(now), row = issueRow_(w.key), led = ledger_(w.key), c = s => Object.keys(led).filter(k => led[k].status === s).length;
    const live = props_().getProperty('LIVE') === 'yes', trg = ScriptApp.getProjectTriggers().map(t => t.getHandlerFunction()).sort().join(', ') || 'none';
    tell_('Status', ['Weekly delivery: ' + (live ? 'ON' : 'OFF (nothing will be sent)'), 'Next window: ' + (live ? nextSend_(now, cfg.SEND_HOUR) : 'after you enable delivery'), 'Readers: ' + activeReaders_().length + ' active, ' + all.filter(r => r.status === 'pending').length + ' pending, ' + suppressed_().size + ' opted out', 'Last refresh: ' + (h.ageHours > 900 ? 'never' : Math.round(h.ageHours) + ' hours ago, ' + h.ok + '/' + h.total + ' feeds'), 'Issue ' + w.label + ': ' + (row ? 'No. ' + row.number + ', ' + row.status : 'not frozen yet'), 'Copies: ' + c('accepted') + ' accepted, ' + c('failed') + ' failed, ' + c('uncertain') + ' uncertain', 'Gmail quota left: ' + MailApp.getRemainingDailyQuota(), 'Artwork: ' + new Set(rows_('artwork').map(r => r.v[0])).size + ' of ' + Object.keys(ART_ALT).length, 'Schedules: ' + trg, 'Opt-out: ' + (cfg.OPTOUT_WEBAPP_URL ? 'automatic web page' : 'STOP email, you process it from the menu')].join('\n'));
  });
}

// ---------- Optional opt-out page. Works only if the owner deploys it. GET never changes anything. ----------
function page_(html) { return HtmlService.createHtmlOutput('<!doctype html><html lang="en"><head><base target="_top"><style>body{margin:0;background:' + PAPER + ';color:' + INK + ';font:19px/1.5 Georgia,serif}main{max-width:520px;margin:12vh auto;padding:0 20px}h1{font-size:34px;line-height:1.1}button{font:bold 18px Georgia,serif;background:' + RED + ';color:#fff;border:0;padding:14px 22px;cursor:pointer}</style></head><body><main>' + html + '</main></body></html>').setTitle(BRAND).addMetaTag('viewport', 'width=device-width, initial-scale=1'); }
function token_(e) { const t = String(e && e.parameter && e.parameter.t || ''); return /^[0-9a-f]{64}$/.test(t) ? t : ''; }
function doGet(e) {
  const t = token_(e);
  return page_(t ? '<h1>Stop the paper?</h1><p>Press the button and ' + BRAND + ' will not be mailed to you again.</p><form method="post" action="' + esc_(ScriptApp.getService().getUrl()) + '"><input type="hidden" name="t" value="' + t + '"><button>Yes, unsubscribe me</button></form>' : '<h1>That link is incomplete</h1><p>Please use the unsubscribe link in your latest issue, or reply to it with STOP.</p>');
}
function doPost(e) {
  const t = token_(e);
  try { if (t) lock_(() => { const r = readers_().filter(x => x.code === t)[0]; if (r) { suppress_(r.key, 'Reader, web page'); say_('Opt-out', 'OK', 'One reader opted out on the web page.'); } }); } catch (x) { return page_('<h1>Please try once more</h1><p>The office is busy. If it fails again, reply to any issue with STOP.</p>'); }
  // The same answer for valid and unknown codes, so the page reveals nothing.
  return page_('<h1>Done.</h1><p>If that link belonged to a subscription, it is now switched off. Thanks for reading.</p>');
}
