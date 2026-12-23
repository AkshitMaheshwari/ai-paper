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
