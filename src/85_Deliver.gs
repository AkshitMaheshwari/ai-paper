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
