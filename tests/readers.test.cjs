const t = require('node:test'), a = require('node:assert/strict'), fs = require('fs'), path = require('path'), { ready, launch, people, fire, states, create, http, NOW } = require('./helpers.cjs');
t('exactly eight readers import once, all pending, spelling kept', () => {
  const e = ready(), list = people(8); list[3] = 'MixedCase4@example.com'; const csv = 'email\n' + list.join('\n');
  a.match(e.run('importReaders')(csv), /^8 added/); a.match(e.run('importReaders')(csv.toUpperCase()), /^0 added as pending\. 8 already/); a.equal(e.rows('Readers').length, 8); a.ok(e.rows('Readers').every(r => r[1] === 'pending' && r[2] === false)); a.equal(e.rows('Readers')[3][0], 'MixedCase4@example.com');
});
t('the private import file holds eight unique valid addresses and not the owner', { skip: !fs.existsSync(path.join(__dirname, '../private/readers-import.csv')) }, () => {
  const e = ready(), m = e.run('importReaders')(fs.readFileSync(path.join(__dirname, '../private/readers-import.csv'), 'utf8')); a.match(m, /^8 added as pending\. 0 already there, 0 opted out earlier \(left alone\), 0 invalid\.$/);
});
t('owner, invalid and duplicate addresses are not added; 25 more is easy', () => { const e = ready(); const m = e.run('importReaders')([e.run('OWNER').toUpperCase(), 'bad@', 'a@b', ' x@example.com ', 'X@example.com', ...people(25)].join(', ')); a.match(m, /^26 added/); a.match(m, /owner address skipped/); });
t('only ticked pending readers are approved', () => { const e = ready(); e.run('importReaders')(people(3).join('\n')); e.sheets.Readers.d[1][2] = true; e.run('approveReaders()'); a.deepEqual(e.rows('Readers').map(r => r[1]), ['active', 'pending', 'pending']); });
t('opt-out survives setup, re-import, row deletion and manual re-activation', () => {
  const e = ready(); launch(e, 2); e.prompt = ' READER1@example.com'; e.run('unsubscribeReader()'); e.run('setup()'); e.run('importReaders')(people(2).join('\n')); a.equal(e.rows('Readers')[0][1], 'unsubscribed');
  e.sheets.Readers.d[1][1] = 'active'; a.equal(e.run('activeReaders_()').length, 1); e.sheets.Readers.d.splice(1, 1); a.match(e.run('importReaders')('reader1@example.com'), /^0 added.*1 opted out/); a.equal(e.run('activeReaders_()').length, 1);
});
t('opt-out page: GET changes nothing, POST stops one reader, unknown codes learn nothing', () => {
  const e = ready(); launch(e, 3); const code = e.rows('Readers')[1][6]; a.match(code, /^[0-9a-f]{64}$/); e.active = '';
  const g = e.run('doGet')({ parameter: { t: code } }); a.match(g.html, /<form method="post"/); a.doesNotMatch(g.html, /@example/); a.equal(e.rows('Suppression').length, 0);
  const bad = e.run('doPost')({ parameter: { t: 'f'.repeat(64) } }), ok = e.run('doPost')({ parameter: { t: code } }); a.equal(bad.html, ok.html); a.equal(e.rows('Suppression').length, 1); a.deepEqual(e.rows('Readers').map(r => r[1]), ['active', 'unsubscribed', 'active']);
  a.doesNotMatch(e.run('doGet')({ parameter: { t: '"><script>' } }).html, /<script>/);
});
t('a web visitor or another account cannot call any owner function', () => {
  const e = ready(); launch(e, 1); const src = require('../tools/gas.cjs').source(), pub = [...src.matchAll(/^function (\w*[a-zA-Z0-9])\(/gm)].map(m => m[1]).filter(n => !['onOpen', 'doGet', 'doPost'].includes(n)); a.ok(pub.length >= 18);
  e.active = ''; for (const n of pub) a.throws(() => e.run(n)({ triggerUid: 'guess' }), /Not allowed/, n); e.active = undefined; e.user = 'someone@example.com'; for (const n of pub) a.throws(() => e.run(n)(), /Wrong Google account/, n);
});
t('logs and alerts never contain an address', () => { const e = ready({ mailHook: m => { if (/reader1/.test(m.to)) throw new Error('Invalid email: ' + m.to); } }); launch(e, 2); fire(e, 'deliverWeekly'); a.doesNotMatch(JSON.stringify(e.rows('Run History')), /@example/); a.doesNotMatch(JSON.stringify(e.rows('Delivery Status').map(r => r[5])), /@example/); });
t('reader addresses never reach any request', () => { const e = ready(); launch(e, 3); fire(e, 'deliverWeekly'); a.ok(e.fetches.length > 20); a.doesNotMatch(decodeURIComponent(e.fetches.join(' ')), /@|reader\d/); });
