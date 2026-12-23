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
