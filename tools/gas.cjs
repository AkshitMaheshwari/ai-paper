/** Minimal Apps Script simulator: in-memory Sheet with real-world coercion, simulated mail, fake or live HTTP. */
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto'), cp = require('child_process');
const ROOT = path.join(__dirname, '..');
const chain = () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : (...a) => chain(), apply: () => chain() });
class Sheet {
  constructor(name, env) { this.name = name; this.d = []; this.env = env; this.hidden = false; }
  cell(v) {
    if (v === null || v === undefined) return '';
    if (typeof v === 'string') {
      if (v.length > 50000) throw new Error('Your input contains more than the maximum of 50000 characters in a single cell.');
      if (v[0] === "'") return v.slice(1);
      if (/^[=+]/.test(v)) { this.env.formulas.push(this.name + ': ' + v.slice(0, 60)); return '#FORMULA'; }
      if (/^\d{4}-\d\d-\d\d$/.test(v)) return new Date(v + 'T00:00:00+05:30');
      if (/^-?\d+(\.\d+)?$/.test(v)) return Number(v);
      if (/^(true|false)$/i.test(v)) return /^t/i.test(v);
    }
    return v;
  }
  getName() { return this.name; }
  getLastRow() { let n = this.d.length; while (n && this.d[n - 1].every(v => v === '')) n--; return n; }
  getLastColumn() { return Math.max(0, ...this.d.map(r => r.length)); }
  getMaxRows() { return Math.max(1000, this.d.length); }
  insertRowsAfter() { return this; }
  appendRow(r) { this.d.length = this.getLastRow(); this.d.push(r.map(v => this.cell(v))); return this; }
  deleteRow(n) { this.d.splice(n - 1, 1); }
  deleteRows(n, c) { this.d.splice(n - 1, c); }
  hideSheet() { this.hidden = true; return this; }
  getDataRange() { return this.getRange(1, 1, Math.max(1, this.getLastRow()), Math.max(1, this.getLastColumn())); }
  getRange(r, c, nr = 1, nc = 1) {
    if (typeof r === 'string') return this.styled({});
    const S = this;
    const get = () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => { const v = (S.d[r - 1 + i] || [])[c - 1 + j]; return v === undefined ? '' : v; }));
    const set = f => { for (let i = 0; i < nr; i++) { while (S.d.length < r + i) S.d.push([]); const row = S.d[r - 1 + i]; while (row.length < c + nc - 1) row.push(''); for (let j = 0; j < nc; j++) row[c - 1 + j] = f(i, j); } };
    return this.styled({
      getValues: get, getValue: () => get()[0][0],
      setValues(v) { if (v.length !== nr || v.some(x => x.length !== nc)) throw new Error('The number of rows/columns in the data does not match the range'); set((i, j) => S.cell(v[i][j])); return this; },
      setValue(v) { set(() => S.cell(v)); return this; },
      clearContent() { set(() => ''); return this; },
      insertCheckboxes() { set((i, j) => { const v = (S.d[r - 1 + i] || [])[c - 1 + j]; return typeof v === 'boolean' ? v : false; }); return this; }
    });
  }
  styled(o) { return new Proxy(o, { get: (t, k, p) => k in t ? t[k] : () => p }); }
}
const wrap = s => new Proxy(s, { get: (t, k, p) => k in t ? (typeof t[k] === 'function' ? t[k].bind(t) : t[k]) : () => p });

function source() {
  return fs.readdirSync(path.join(ROOT, 'src')).filter(f => f.endsWith('.gs')).sort().map(f => fs.readFileSync(path.join(ROOT, 'src', f), 'utf8')).join('\n');
}
/** opt.user defaults to the OWNER constant of the script under test; it is only used by the fake Session service. */
function create(opt = {}) {
  const env = { mails: [], formulas: [], props: opt.props || {}, sheets: opt.sheets || {}, triggers: opt.triggers || [], quota: opt.quota === undefined ? 100 : opt.quota, user: opt.user, active: opt.active, fetches: [], alerts: [], locked: false, now: opt.now, answer: opt.answer || 'YES', prompt: opt.prompt || '', slept: 0, dialogs: [], mailHook: opt.mailHook };
  const resp = r => ({ getResponseCode: () => r.code, getContentText: () => r.text || '', getHeaders: () => r.headers || {} });
  const live = reqs => JSON.parse(cp.spawnSync(process.execPath, [path.join(__dirname, 'http-worker.cjs')], { input: JSON.stringify(reqs.map(r => ({ url: r.url, headers: r.headers }))), maxBuffer: 3e8, encoding: 'utf8' }).stdout).map(r => { if (r.headers && r.headers.location) r.headers.Location = r.headers.location; return r; });
  const http = reqs => { reqs.forEach(r => env.fetches.push(r.url)); return opt.http ? reqs.map(r => opt.http(r.url)) : live(reqs); };
  const cache = {};
  const book = {
    getSheetByName: n => env.sheets[n] ? wrap(env.sheets[n]) : null,
    insertSheet: n => wrap(env.sheets[n] = new Sheet(n, env)),
    getSheets: () => Object.values(env.sheets).map(wrap), setSpreadsheetTimeZone() {}, setActiveSheet() {}, getName: () => 'Sim', deleteSheet() {}
  };
  const RealDate = Date;
  class SimDate extends RealDate {
    constructor(...a) { if (a.length) super(...a); else super(SimDate.now()); }
    static now() { return env.now === undefined ? RealDate.now() : env.now; }
  }
  const trig = fn => {
    const spec = {};
    const b = new Proxy({}, { get: (_, k) => k === 'create' ? () => { const id = crypto.randomUUID(), o = { fn, spec, getHandlerFunction: () => fn, getUniqueId: () => id }; env.triggers.push(o); return o; } : (...a) => { spec[k] = a[0]; return b; } });
    return b;
  };
  const g = {
    console, Date: SimDate,
    SpreadsheetApp: {
      getActiveSpreadsheet: () => book, getActive: () => book, flush() {}, newDataValidation: chain,
      getUi: () => ({
        Button: { YES: 'YES', NO: 'NO', OK: 'OK', CANCEL: 'CANCEL' }, ButtonSet: { YES_NO: 1, OK: 2, OK_CANCEL: 3 },
        alert: (...a) => { env.alerts.push(a.slice(0, 2).join(' | ')); return env.answer; },
        prompt: () => ({ getSelectedButton: () => env.answer === 'YES' ? 'OK' : 'CANCEL', getResponseText: () => env.prompt }),
        showModalDialog: (h, t) => env.dialogs.push([t, h.html]),
        createMenu: () => { const m = { items: [], addItem(l, f) { this.items.push([l, f]); return this; }, addSeparator() { return this; }, addToUi() { env.menu = this.items; } }; return m; }
      })
    },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => k in env.props ? env.props[k] : null, setProperty: (k, v) => { if (String(v).length > 9000) throw new Error('Argument too large: value'); env.props[k] = String(v); }, deleteProperty: k => { delete env.props[k]; } }) },
    LockService: { getScriptLock: () => { let mine = false; return { tryLock: () => env.locked ? false : (env.locked = mine = true), releaseLock: () => { if (mine) env.locked = mine = false; }, hasLock: () => mine }; } },
    CacheService: { getScriptCache: () => ({ get: k => k in cache ? cache[k] : null, put: (k, v) => { cache[k] = v; } }) },
    Utilities: {
      sleep: n => { env.slept += n; if (!opt.http) cp.spawnSync(process.execPath, ['-e', `setTimeout(()=>{},${n})`]); },
      getUuid: () => crypto.randomUUID(), DigestAlgorithm: { SHA_256: 1 }, Charset: { UTF_8: 1 },
      computeDigest: (a, s) => Array.from(crypto.createHash('sha256').update(s, 'utf8').digest()).map(b => b > 127 ? b - 256 : b),
      base64Encode: s => Buffer.from(s, 'utf8').toString('base64'), base64Decode: s => Array.from(Buffer.from(s, 'base64')), newBlob: (b, t, n) => ({ bytes: b, type: t, getName: () => n })
    },
    UrlFetchApp: {
      fetchAll: rs => { const out = http(rs); if (out.some(r => r.error)) throw new Error('DNS error'); return out.map(resp); },
      fetch: (u, o) => { const r = http([{ url: u, headers: (o || {}).headers }])[0]; if (r.error) throw new Error(r.error); return resp(r); }
    },
    MailApp: { getRemainingDailyQuota: () => env.quota, sendEmail: m => { if (env.mailHook) env.mailHook(m, env); if (env.quota <= 0) throw new Error('Service invoked too many times for one day: email.'); env.quota--; env.mails.push(m); } },
    Session: { getEffectiveUser: () => ({ getEmail: () => env.user }), getActiveUser: () => ({ getEmail: () => env.active === undefined ? env.user : env.active }) },
    ScriptApp: { getProjectTriggers: () => env.triggers.slice(), deleteTrigger: t => { env.triggers.splice(env.triggers.findIndex(x => x.getUniqueId() === t.getUniqueId()), 1); }, newTrigger: trig, WeekDay: { WEDNESDAY: 'WEDNESDAY' }, getService: () => ({ getUrl: () => 'https://script.google.com/macros/s/TEST/exec' }) },
    HtmlService: { createHtmlOutput: h => { const o = { html: h, setWidth() { return o; }, setHeight() { return o; }, setTitle() { return o; }, addMetaTag() { return o; }, getContent: () => h }; return o; } }
  };
  const ctx = vm.createContext(g);
  vm.runInContext(source(), ctx, { filename: 'Code.gs' });
  env.run = expr => vm.runInContext(expr, ctx);
  if (env.user === undefined) env.user = env.run('OWNER');
  env.rows = n => env.sheets[n] ? env.sheets[n].d.slice(1) : [];
  return env;
}
module.exports = { create, source, ROOT };
