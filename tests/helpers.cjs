/** Offline fixtures. Everything here is invented; addresses are example.com only. */
const { create } = require('../tools/gas.cjs');
const DAY = 864e5, IST = 198e5, at = s => Date.parse(s + '+05:30');
const NOW = at('2026-12-23T09:20:00'), START = at('2026-12-16T00:00:00');
const x = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const rss = items => '<?xml version="1.0"?><rss version="2.0"><channel><title>Fixture</title>' + items.map(i => `<item><title>${x(i.t)}</title><link>${x(i.u)}</link><pubDate>${new Date(i.d).toUTCString()}</pubDate><description>${x(i.x || 'This fixture sentence explains the announcement in enough plain words to be quoted by the paper.')}</description></item>`).join('') + '</channel></rss>';
const d = n => START + n * DAY + 36e5;
const STORIES = {
  'openai.com/news': [{ t: 'Introducing Fixture Agent for desktop work', u: 'https://openai.com/index/fixture-agent', d: d(1) }],
  'research.google': [{ t: 'Gemini Fixture model launches with faster inference', u: 'https://research.google/blog/fixture-model', d: d(2) }],
  'blog.cloudflare': [{ t: 'Announcing zero-day protection for fixture servers', u: 'https://blog.cloudflare.com/fixture-zero-day', d: d(3) }],
  'feeds.arstechnica': [{ t: 'Browser security outage hits fixture network for hours', u: 'https://arstechnica.com/fixture-outage', d: d(4) }],
  'www.theverge': [{ t: 'Apple releases fixture chip for cheaper laptops', u: 'https://www.theverge.com/fixture-chip', d: d(5) }],
  'inc42.com': [{ t: 'Fixture Robotics raises $12 million for warehouse robots in India', u: 'https://inc42.com/buzz/fixture-robotics', d: d(5) }],
  'simonwillison': [{ t: 'Measuring fixture databases with Python on a small laptop', u: 'https://simonwillison.net/2026/fixture', d: d(3) }]
};
const hit = (id, t, u, p, c, day) => ({ objectID: String(id), title: t, url: u, points: p, num_comments: c, created_at_i: d(day) / 1000 });
/** o.down: regex of URLs that fail. o.over: fn(url) -> response or undefined. */
function http(o = {}) {
  return url => {
    const j = v => ({ code: 200, text: JSON.stringify(v), headers: {} });
    if (o.over) { const r = o.over(url); if (r) return r; }
    if (o.down && o.down.test(url)) return { code: 503, text: 'down', headers: {} };
    if (/hn\.algolia/.test(url)) return j({ hits: /restrictSearchable/.test(url) ? [] : [hit(101, 'Introducing Fixture Agent for desktop work', 'https://openai.com/index/fixture-agent?utm_source=hn', 900, 420, 1), hit(102, 'Why fixture developers should not trust AI code review', 'https://example.org/post', 300, 510, 2), hit(103, 'A fixture post about programming', 'https://twitter.com/someone/status/12345', 210, 80, 3)] });
    if (/hacker-news\.firebaseio/.test(url)) { const id = +/item\/(\d+)/.exec(url)[1]; return j(id < 1000 ? { id, kids: [id * 10 + 1000, id * 10 + 1001] } : { id, by: 'user' + (id % 10), text: id % 2 ? 'However, a second reviewer still catches problems that automated tools simply never notice.' : 'Automated review saves our small team several hours every single week without much trouble.' }); }
    if (/api\.github\.com/.test(url)) return j({ items: [1, 2, 3].map(n => ({ full_name: 'fixture-org/tool' + n, html_url: 'x', description: 'A command line tool that checks code number ' + n, stargazers_count: 4000 - n * 1000, forks_count: 9, language: 'Rust', license: { spdx_id: 'MIT' }, created_at: new Date(d(n)).toISOString() })) });
    if (/huggingface\.co\/api/.test(url)) return j([1, 2].map(n => ({ paper: { id: '2612.0000' + n, title: 'FixtureNet ' + n + ': A Test Paper', upvotes: 90 - n, publishedAt: new Date(d(n)).toISOString(), summary: 'Testing is hard for many modern systems. We propose FixtureNet, a method that checks pipelines without touching real data. Results show that FixtureNet improves reliability by a fixture amount. However, it remains unclear how it behaves on real traffic.', githubRepo: '' } })));
    if (/export\.arxiv/.test(url)) return { code: 200, headers: {}, text: '<feed xmlns="http://www.w3.org/2005/Atom">' + [1, 2].map(n => `<entry><id>http://arxiv.org/abs/2612.0000${n}v1</id><title>FixtureNet ${n}: A Test Paper</title><published>${new Date(d(n)).toISOString()}</published><updated>${new Date(d(6)).toISOString()}</updated><summary>We propose FixtureNet, a method that checks pipelines without touching any real data at all. Results show that it improves reliability across three small test systems.</summary><link href="http://arxiv.org/abs/2612.0000${n}v1" rel="alternate" type="text/html"/></entry>`).join('') + '</feed>' };
    if (/clickhouse/.test(url)) return j({ data: [{ event_type: 'WatchEvent', hours: '69', newest: '2026-12-18 14:59:58' }, { event_type: 'ForkEvent', hours: '69', newest: '2026-12-18 14:59:36' }] });
    const k = Object.keys(o.stories || STORIES).find(h => url.includes(h) && /feed|rss|index$|atom|xml/.test(url));
    return { code: 200, headers: {}, text: k ? rss((o.stories || STORIES)[k]) : rss([{ t: 'An old fixture item', u: 'https://openai.com/old', d: START - 40 * DAY }]) };
  };
}
const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
function ready(opt = {}) {
  const e = create({ now: NOW, http: http(opt), ...opt });
  e.run('setup()');
  e.run('Object.keys(ART_ALT)').forEach(n => { if (!opt.noArt) e.run('installArtwork')(n, PNG); });
  return e;
}
const people = n => Array.from({ length: n }, (_, i) => `reader${i + 1}@example.com`);
/** Ticks consent and approves, exactly as the owner would. */
function launch(e, n = 3) {
  e.run('importReaders')(people(n).join('\n'));
  e.sheets.Readers.d.slice(1).forEach(r => { r[2] = true; });
  e.run('approveReaders()'); e.run('sendPreview()'); e.run('enableWeekly()'); e.mails.length = 0; e.alerts.length = 0;
}
const fire = (e, fn) => e.run(fn)({ triggerUid: e.triggers.find(t => t.fn === fn).getUniqueId() });
const states = e => e.rows('Delivery Status').map(r => r[2]);
module.exports = { create, http, ready, launch, fire, states, people, rss, at, d, NOW, START, DAY, STORIES, hit };
