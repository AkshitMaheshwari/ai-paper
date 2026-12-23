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
