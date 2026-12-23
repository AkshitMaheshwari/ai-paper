const t = require('node:test'), a = require('node:assert/strict'), { create, http, at, rss, START, DAY } = require('./helpers.cjs');
const e = create({ http: http() }), f = n => e.run(n);
const week = s => JSON.parse(JSON.stringify(f('issueWeek_')(at(s))));
t('week is Wednesday 00:00 IST to next Wednesday 00:00 IST, exclusive', () => {
  a.equal(week('2026-12-23T00:00:00').key, '2026-12-16'); a.equal(week('2026-12-22T23:59:59').key, '2026-12-09'); a.equal(week('2026-12-29T12:00:00').key, '2026-12-16'); a.equal(week('2026-12-23T14:00:00').label, 'December 16–22, 2026');
  const w = week('2026-12-23T09:00:00'), i = f('inWeek_');
  a.equal(i(at('2026-12-16T00:00:00'), w), true); a.equal(i(at('2026-12-22T23:59:59'), w), true); a.equal(i(at('2026-12-23T00:00:00'), w), false); a.equal(i(at('2026-12-15T23:59:59'), w), false); a.equal(i(NaN, w), false);
});
t('New Year, leap year and ISO week 53', () => {
  const w = week('2027-01-06T09:00:00'), iso = f('isoWeek_'); a.equal(w.key, '2026-12-30'); a.equal(w.label, 'December 30, 2026 – January 5, 2027'); a.equal(iso(w.start), '2026-W53'); a.equal(iso(w.end - 1), '2027-W01');
  a.equal(week('2026-02-04T09:00:00').label, 'January 28 – February 3, 2026'); a.equal(week('2028-03-01T09:00:00').label, 'February 23–29, 2028'); a.equal(iso(at('2026-12-14T00:00:00')), '2026-W51'); a.equal(iso(at('2026-12-20T23:59:00')), '2026-W51'); a.equal(iso(at('2026-12-21T00:00:00')), '2026-W52');
});
t('next send window', () => {
  const n = f('nextSend_'); a.equal(n(at('2026-12-23T13:45:00'), 9), 'Wed, 30 December 2026, 09:00–10:00 IST'); a.equal(n(at('2026-12-30T08:00:00'), 9), 'Wed, 30 December 2026, 09:00–10:00 IST'); a.equal(n(at('2026-12-30T10:01:00'), 9), 'Wed, 6 January 2027, 09:00–10:00 IST');
});
t('URL cleaning keeps meaningful ids and drops tracking', () => {
  const l = f('link_'), k = f('urlKey_');
  a.equal(l('http://News.YCombinator.com/item?id=42&utm_source=x#top'), 'https://news.ycombinator.com/item?id=42');
  a.equal(k('https://www.site.com/a/?b=2&a=1&fbclid=z'), k('http://site.com/a?a=1&b=2')); a.notEqual(k('https://news.ycombinator.com/item?id=1'), k('https://news.ycombinator.com/item?id=2')); a.equal(k('https://twitter.com/x/status/1'), k('https://x.com/x/status/1'));
});
t('unsafe URLs are rejected', () => {
  for (const u of ['javascript:alert(1)', 'data:text/html,x', 'https://user:pw@site.com/', 'https://127.0.0.1/', 'https://localhost/', 'https://a.internal/', 'https://site.com:8080/', 'https://site.com/"onload=x', 'ftp://site.com/', '//site.com', '', null]) a.equal(f('link_')(u), '', String(u));
});
t('RSS, CDATA, Atom, entities, invalid dates', () => {
  const p = f('parseFeed_');
  const r = p('<rss><channel><item><title><![CDATA[Tom & <b>Jerry</b>]]></title><link>https://a.com/1?utm_medium=rss</link><pubDate>Tue, 15 Dec 2026 10:00:00 +0530</pubDate><description>&lt;p&gt;Hello&amp;#8217;s world&lt;/p&gt;</description></item><item><title>No date</title><link>https://a.com/2</link></item><item><title>Bad</title><link>https://a.com/3</link><pubDate>someday</pubDate></item></channel></rss>');
  a.equal(r.length, 1); a.equal(r[0].title, 'Tom & Jerry'); a.equal(r[0].url, 'https://a.com/1'); a.equal(r[0].published, at('2026-12-15T10:00:00')); a.equal(r[0].excerpt, 'Hello’s world');
  const m = p('<feed xmlns="http://www.w3.org/2005/Atom"><entry><title type="html">A</title><link rel="self" href="https://a.com/self"/><link rel="alternate" href="https://a.com/x"/><published>2026-12-15T00:00:00Z</published><updated>2026-12-19T00:00:00Z</updated><summary>S</summary></entry></feed>');
  a.equal(m[0].url, 'https://a.com/x'); a.equal(m[0].published, Date.parse('2026-12-15T00:00:00Z'));
  a.throws(() => p('<html><body>Login</body></html>'), /Not an RSS/);
});
t('entity bombs and external entities stay inert', () => {
  const r = f('parseFeed_')('<!DOCTYPE x [<!ENTITY lol "ha"><!ENTITY xxe SYSTEM "file:///etc/passwd">]><rss><channel><item><title>&xxe;&lol;</title><link>https://a.com/1</link><pubDate>Tue, 15 Dec 2026 10:00:00 GMT</pubDate></item></channel></rss>');
  a.ok(!/root:|haha/.test(JSON.stringify(r)));
});
t('excerpts keep decimals and whole sentences', () => {
  a.equal(f('excerpt_')('GPT-6.3 is here. It is fast. ' + 'word '.repeat(40), 8), 'GPT-6.3 is here. It is fast.'); a.match(f('excerpt_')('one two three four five six seven', 4), /^one two three four…$/);
});
t('fetching: approved hosts only, redirects re-checked, bounded retries', () => {
  let n = 0; const g = create({ http: u => { n++; return /hop/.test(u) ? { code: 302, headers: { Location: 'https://evil.example/x' }, text: '' } : /ok/.test(u) ? { code: 301, headers: { Location: 'https://huggingface.co/end' }, text: '' } : /end/.test(u) ? { code: 200, text: 'yes' } : { code: 503, text: '' }; } });
  const r = g.run('fetchMany_')(['https://evil.example/a', 'https://huggingface.co/hop', 'https://huggingface.co/ok', 'https://api.github.com/down']);
  a.match(r[0].error, /not approved/); a.match(r[1].error, /not approved/); a.equal(r[2].text, 'yes'); a.equal(r[3].error, 'HTTP 503'); a.ok(n <= 8, 'calls ' + n); a.ok(!g.fetches.some(u => u.includes('evil')));
});
