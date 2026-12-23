const t = require('node:test'), a = require('node:assert/strict'), h = require('./helpers.cjs'), { ready, http, NOW, START, DAY, d, hit } = h;
const J = x => JSON.parse(JSON.stringify(x));
const base = ready(); base.run('refreshNow()'); const issue = J(base.run('build_(Date.now())'));
const rec = (o) => ({ url: 'https://a.com/' + Math.abs(o.title.length * 7 + (o.n || 0)), type: 'story', source: 'S', publisher: 'S', category: 'tech', kind: 'press', excerpt: 'A plain fixture sentence about software that has more than twelve words inside it.', published: d(2), first: NOW, last: NOW, metrics: {}, ...o });
const W = () => base.run('issueWeek_(Date.now())');
t('a normal week passes the gate with varied, linked content', () => {
  a.deepEqual(issue.problems, []); a.ok(issue.news.length >= 5); a.ok(new Set(issue.news.map(x => x.publisher)).size >= 3); a.ok(issue.news.some(x => x.ai) && issue.news.some(x => !x.ai)); a.equal(issue.papers.length, 2); a.ok(issue.debate && issue.debate.views.length); a.equal(issue.comic.panels.length, 3);
});
t('stories never repeat across lead, columns and wire', () => { const u = issue.news.map(x => x.url); a.equal(new Set(u).size, u.length); });
t('same event merges; two rival launches with similar names do not', () => {
  const g = l => J(base.run('cluster_')(l)).map(c => c.map(r => r.title));
  a.equal(g([rec({ title: 'Google agrees to pay $1 billion in schools settlement', publisher: 'A' }), rec({ title: 'Google to pay $1B, let schools opt out in FTC settlement', publisher: 'B', n: 1 })]).length, 1);
  a.equal(g([rec({ title: 'Gemini Live 1 and Gemini Live Duplex 1', kind: 'official', publisher: 'Google' }), rec({ title: 'GPT-Live-1.2 with full-duplex live video duplex', kind: 'official', publisher: 'OpenAI', n: 1 }), rec({ title: 'Live duplex video arrives in Gemini Live and GPT-Live', n: 2 })]).filter(c => c.some(x => /Gemini Live 1/.test(x)) && c.some(x => /GPT-Live-1/.test(x))).length, 0);
});
t('weekly GitHub leaders: stale week, thin coverage and good data', () => {
  const run = (hours, seen) => { const e = ready({ over: u => { if (!/clickhouse/.test(u)) return; const q = decodeURIComponent(u); const j = data => ({ code: 200, text: JSON.stringify({ data }), headers: {} }); if (/uniqExact/.test(q)) return j([{ event_type: 'WatchEvent', hours, newest: 'n' }, { event_type: 'ForkEvent', hours, newest: 'n' }]); if (/countIf/.test(q)) return j([{ repo_name: 'fixture-org/tool1', n: seen }]); return j([{ event_type: 'WatchEvent', repo_name: 'big/star', n: 5000 }, { event_type: 'ForkEvent', repo_name: 'big/fork', n: 700 }]); } }); e.run('refreshNow()'); return e.run('build_(Date.now())'); };
  const stale = run(167, 9999), thin = run(168, 60), good = run(168, 5500);
  a.equal(stale.github.leaders, null); a.match(JSON.stringify(stale.degraded), /167\/168 hours/);
  a.equal(thin.github.leaders, null); a.match(JSON.stringify(thin.degraded), /recorded only 1\.\d%/);
  a.equal(good.github.leaders.stars[0].repo, 'big/star'); a.match(base.run('plain_')(good), /weekly star events: big\/star, 5,000/); a.match(base.run('plain_')(good), /Gross public WatchEvent/);
});
t('new repos show total stars, never a weekly gain; fallback links to Trending', () => {
  const s = base.run('plain_')(issue); a.match(s, /3,000 total stars at collection/); a.doesNotMatch(s, /stars this week|gained/i); a.match(s, /github\.com\/trending\?since=weekly/); a.match(s, /No weekly star or fork leaderboard/);
});
t('X posts are labelled with where the numbers came from', () => { a.equal(issue.social[0].site, 'X'); a.match(issue.social[0].found, /found via Hacker News: 210 HN points/); });
t('trend growth is claimed only with a comparable earlier week', () => {
  const mk = (w, n, first) => Array.from({ length: n }, (_, i) => rec({ title: `Security item number ${w}${i} from place${i}`, source: 'src' + i % 5, published: START - w * 7 * DAY + (i % 7) * DAY + 1e6, first: first(i), n: i }));
  const T = base.run('trends_'), thisW = mk(0, 80, () => NOW);
  a.equal(T(thisW.concat(mk(1, 80, () => NOW)), W()).comparable, false, 'backfilled week is not comparable');
  const ok = T(thisW.concat(mk(1, 80, i => START - 7 * DAY + (i % 7) * DAY + 2e6)), W()); a.equal(ok.comparable, true); a.equal(ok.topics[0].before, 80);
});
t('outage of most sources holds the issue; one outage only degrades it', () => {
  const bad = ready({ down: /./ }); bad.run('refreshNow()'); a.ok(bad.run('build_(Date.now())').problems.length >= 2);
  const one = ready({ down: /arxiv|clickhouse|krebs/ }); one.run('refreshNow()'); const i = one.run('build_(Date.now())'); a.equal(i.problems.length, 0); a.equal(i.papers[0].verified, false); a.ok(i.degraded.length);
});
t('Hugging Face down: arXiv takes over', () => { const e = ready({ down: /huggingface\.co\/api/ }); e.run('refreshNow()'); const i = e.run('build_(Date.now())'); a.equal(i.papers.length, 2); a.match(i.papers[0].id, /^2612\.0000[12]$/); a.doesNotMatch(e.run('plain_')(i), /0 upvotes/); a.match(e.run('plain_')(i), /Found through arXiv/); });
t('last month’s stories cannot fill a new issue', () => { const e = ready({ stories: { x: [] } }); e.run('refreshNow()'); a.match(e.run('build_(Date.now())').problems.join(), /timely stories|lead/); });
t('collection older than 14 hours is refused', () => { const e = ready(); e.run('refreshNow()'); e.now = NOW + 15 * 36e5; a.match(e.run('build_(Date.now())').problems.join(), /15 hours ago/); });
t('editor picks: pin leads, exclude removes, corner prints the owner’s words, blank stays labelled', () => {
  a.match(issue.corner.type, /Try this|Question of the week/);
  const e = ready(); e.run('refreshNow()'); const s = e.sheets['Editor Picks'];
  s.d.push([new Date(START), 'pin', 'https://www.theverge.com/fixture-chip', '', ''], ['', 'exclude', 'https://arstechnica.com/fixture-outage?utm_source=a', '', ''], ['', 'corner', '', 'My take', 'Written by the owner.'], [new Date(START - 7 * DAY), 'exclude', 'https://www.theverge.com/fixture-chip', '', '']);
  const i = e.run('build_(Date.now())'); a.equal(i.lead.url, 'https://www.theverge.com/fixture-chip'); a.ok(!i.news.some(x => /fixture-outage/.test(x.url))); a.equal(i.corner.type, 'Akshit writes');
});
t('comics, puzzles, satire and exercises do not repeat until the pool is used up', () => {
  const r = base.run('rotate_'); for (const p of ['COMICS', 'PUZZLES', 'CLASSIFIEDS', 'CORNERS']) { const pool = base.run(p), used = []; for (let i = 0; i < pool.length; i++) used.push(r(pool, used).id); a.equal(new Set(used).size, pool.length, p); a.ok(pool.length >= 12); }
});
t('money labels separate plans, funding and settlements', () => {
  const m = title => base.run('money_')({ title, excerpt: '', also: [] }); a.match(m('Firm plans $5 billion data centre').kind, /plan, not a receipt/); a.match(m('Startup raises ₹330 Cr').kind, /Announced funding/); a.equal(m('Startup raises ₹330 Cr').big, '₹330 Cr'); a.match(m('Google to pay $1 billion').kind, /settlement or penalty/); a.equal(m('No amount here'), null);
});
