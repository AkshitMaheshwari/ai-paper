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
