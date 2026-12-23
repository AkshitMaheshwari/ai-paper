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
