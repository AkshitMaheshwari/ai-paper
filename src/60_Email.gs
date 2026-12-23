// ---------- Inbox edition: tables, inline CSS, system fonts, CID images. Works without images or media queries. ----------
const F_HEAD = "Impact,'HelveticaNeue-CondensedBlack','Arial Narrow Bold','Roboto Condensed',sans-serif-condensed,Arial,sans-serif";
const F_SLAB = "Rockwell,'Rockwell Extra Bold','Roboto Slab',Georgia,serif";
const F_BODY = "Georgia,'Times New Roman',Times,serif";
const F_CODE = "'Courier New',Courier,monospace";

/** Which illustrations this issue needs. The email attaches only these. */
function artFor_(d) {
  const a = ['masthead', 'masthead_small', 'corner', 'corner_title'].concat(d.lead ? [d.lead.art] : [], d.cols.map(c => c.art), d.comic.panels.map(p => p[0]), d.papers.length ? ['lead_research'] : [], d.notes.length ? ['field_notes'] : [], [d.classified.art]);
  return Array.from(new Set(a.filter(Boolean)));
}
function leadUsesResearch_(d) { return !!(d.lead && d.lead.art === 'lead_research'); }
function renderEmail_(d, opt) {
  opt = opt || {};
  const have = opt.have || artFor_(d);   // artwork that is actually installed
  const P = (t, s) => '<p style="margin:0 0 12px;font:16px/1.5 ' + F_BODY + ';color:' + INK + ';' + (s || '') + '">' + t + '</p>';
  const A = (u, t, s) => '<a href="' + esc_(u) + '" style="color:' + INK + ';text-decoration:underline;' + (s || '') + '">' + t + '</a>';
  const more = (u, t) => '<p style="margin:0 0 12px;font:bold 15px/1.4 ' + F_SLAB + '">' + A(u, esc_(t) + ' &#8599;', 'color:' + RED + ';') + '</p>';
  const K = (t, s) => '<p style="margin:0 0 4px;font:bold 15px/1.2 ' + F_SLAB + ';letter-spacing:.5px;text-transform:uppercase;color:' + RED + ';' + (s || '') + '">' + esc_(t) + '</p>';
  const H = (t, size, u) => '<h2 style="margin:0 0 8px;font:bold ' + size + 'px/1.12 ' + F_BODY + ';color:' + INK + ';word-break:break-word">' + (u ? A(u, esc_(t), 'text-decoration:none;') : esc_(t)) + '</h2>';
  const by = t => '<p style="margin:0 0 12px;font:italic 14px/1.4 ' + F_BODY + ';color:#5a4c42">' + esc_(t) + '</p>';
  const img = (name, w, cls, style) => have.indexOf(name) < 0 ? '' : '<img src="cid:' + name + '" width="' + w + '" alt="' + esc_(ART_ALT[name] || '') + '" class="' + (cls || 'fl') + '" style="display:block;width:100%;max-width:' + w + 'px;height:auto;border:0;font:italic 14px/1.4 ' + F_BODY + ';color:' + INK + ';' + (style || '') + '">';
  const row = (html, pad) => '<tr><td class="pad" style="padding:' + (pad || '14px 20px') + '">' + html + '</td></tr>';
  const rule = dbl => '<tr><td class="pad" style="padding:0 20px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="border-top:2px solid ' + INK + ';' + (dbl ? 'border-bottom:1px solid ' + INK + ';height:3px;' : '') + 'font-size:0;line-height:0">&nbsp;</td></tr></table></td></tr>';
  // Fluid columns: inline-block for phones, a ghost table for Outlook on Windows.
  const columns = list => '<!--[if mso]><table role="presentation" width="640" cellpadding="0" cellspacing="0"><tr><![endif]-->' + list.map((c, i) => '<!--[if mso]><td width="' + c.w + '" valign="top"' + (i ? ' style="border-left:1px solid ' + INK + '"' : '') + '><![endif]--><div class="col' + (i ? ' next' : '') + '" style="display:inline-block;width:100%;max-width:' + c.w + 'px;vertical-align:top;font-size:16px"><div class="in' + (i ? ' line' : '') + '" style="' + (i ? 'padding-left:14px;border-left:1px solid ' + INK + ';' : '') + (i < list.length - 1 ? 'padding-right:14px;' : '') + '">' + c.html + '</div></div><!--[if mso]></td><![endif]-->').join('') + '<!--[if mso]></tr></table><![endif]-->';
  const wide = h => row('<div style="font-size:0;line-height:0;text-align:left"><div style="font-size:16px;line-height:1.5">' + h.replace(/<\/div><\/div>(<!--\[if mso\]><\/td><!\[endif\]-->)\s*/g, '</div></div>$1') + '</div></div>');
  const dropcap = t => { const s = esc_(t), m = /^([A-Za-z])/.exec(t); return m ? '<span style="float:left;font:bold 58px/46px ' + F_SLAB + ';color:' + RED + ';padding:5px 8px 0 0">' + m[1] + '</span>' + s.slice(1) : s; };
  const out = [];

  // Masthead and dateline
  out.push(row(have.indexOf('masthead') >= 0 ? '<h1 style="margin:0">' + img('masthead', 640, 'fl', "font:bold 34px/1.1 'Old English Text MT'," + F_BODY + ';') + '</h1>' : "<h1 style=\"margin:0;font:bold 44px/1 'Old English Text MT','Blackadder ITC'," + F_BODY + '">AI shit <span style="font:italic 30px/1 \'Segoe Script\',\'Brush Script MT\',cursive;color:' + RED + ';text-decoration:underline">By Akshit</span></h1>', '14px 20px 8px'));
  out.push(rule(true));
  const nn = n => String(n).padStart(2, '0');
  out.push(row('<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>' + [['left', 'VOL. ' + nn(d.volume) + '&nbsp; NO. ' + nn(d.number)], ['center', esc_(d.label.toUpperCase())], ['right', 'THE WEEKLY EDITION']].map(c => '<td align="' + c[0] + '" class="date' + (c[0] === 'center' ? '' : ' nw') + '" style="font:bold 13px/1.3 ' + F_BODY + ';color:' + INK + '">' + c[1] + '</td>').join('') + '</tr></table>', '5px 20px'));
  out.push(rule(true));
  if (opt.banner) out.push(row('<p style="margin:0;padding:8px;border:2px solid ' + RED + ';font:bold 15px/1.4 ' + F_BODY + ';color:' + RED + '">' + esc_(opt.banner) + '</p>'));

  // Big story. Sizes are phone-safe inline and scale up through CSS where it is supported.
  const css = [];
  if (d.lead) {
    const L = d.lead;
    const lines = L.lines.map((l, i) => {
      const big = Math.min(112, Math.floor(632 / Math.max(3, l.width))), base = Math.min(44, Math.floor(300 / Math.max(3, l.width)));
      css.push('.h' + i + '{font-size:' + big + 'px!important;line-height:' + Math.round(big * 1.02) + 'px!important}');
      const w = l.text.split(' ').map((t, j) => j === l.red ? '<span style="color:' + RED + '">' + esc_(t) + '</span>' : esc_(t)).join(' ');
      return '<!--[if mso]><span style="font-size:' + Math.floor(big * 0.9) + 'px"><![endif]--><span class="h' + i + '" style="display:block;font-size:' + Math.max(22, base) + 'px;line-height:' + Math.round(Math.max(22, base) * 1.06) + 'px">' + w + '</span><!--[if mso]></span><![endif]-->';
    }).join(' ');
    out.push(row(K('The Big Story') + '<h2 style="margin:0;font-family:' + F_HEAD + ';font-weight:900;text-transform:uppercase;letter-spacing:-.3px;color:' + INK + ';word-break:break-word"><a href="' + esc_(L.url) + '" style="color:' + INK + ';text-decoration:none">' + lines + '</a></h2><p style="margin:8px 0 0;font:italic 21px/1.3 ' + F_BODY + ';color:' + INK + '">' + esc_(L.deck) + '</p>', '10px 20px 6px'));
    const rest = L.paras.slice(1).map(p => P((p.head ? '<b style="color:' + RED + '">' + esc_(p.head) + '.</b> ' : '') + esc_(p.text)));
    const heads = L.paras.slice(1).findIndex(p => p.head), cut = heads >= 0 ? heads : Math.ceil(rest.length / 2);
    out.push(wide(columns([
      { w: 410, html: img(L.art, 396, 'fl', 'margin:0 0 12px;') + P(dropcap(L.paras[0].text)) + rest.slice(0, cut).join('') + more(L.url, L.cta) },
      { w: 228, html: rest.slice(cut).join('') + by(L.by) + (L.also.length ? '<p style="margin:0;font:14px/1.4 ' + F_BODY + '">Also: ' + L.also.slice(0, 2).map(a => A(a.url, esc_(a.publisher))).join(', ') + '</p>' : '') }
    ])));
    out.push(rule(true));
  }

  // Three short columns, each with its own shape
  if (d.cols.length) {
    const w = Math.floor(638 / d.cols.length);
    out.push(wide(columns(d.cols.map((c, i) => ({ w: w, html: K(c.kicker)
      + (c.art && c.art !== (d.lead || {}).art ? img(c.art, /^spot/.test(c.art) ? 92 : w - 30, 'spot', (/^spot/.test(c.art) ? 'width:92px;' : '') + 'margin:0 0 8px;') : '')
      + (c.big ? '<p style="margin:0 0 4px;font:bold 56px/1 ' + F_SLAB + ';color:' + RED + '">' + esc_(c.big) + '</p>' : '')
      + H(c.title, c.big ? 18 : 23, c.url) + P(esc_(c.text), 'margin-bottom:6px;font-size:16px;') + by(c.by) })))));
    out.push(rule(true));
  }

  // Comic: dialogue is live text above each picture
  const panel = p => '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:2px solid ' + INK + '"><tr><td class="say" height="56" valign="middle" align="center" style="height:56px;padding:6px 8px;font:bold italic 16px/1.25 ' + F_BODY + ';color:' + INK + ';background:#FFF8EC;border-bottom:2px solid ' + INK + '">' + quote_(esc_(p[1])) + '</td></tr><tr><td style="font-size:0;line-height:0">' + (img(p[0], 208) || '&nbsp;') + '</td></tr></table>';
  out.push(row(K('The Daily Bug', 'font-style:italic;font-size:20px;margin:0;'), '10px 20px 4px'));
  out.push(row('<div style="font-size:0;line-height:0">' + '<!--[if mso]><table role="presentation" width="640"><tr><![endif]-->' + d.comic.panels.map((p, i) => '<!--[if mso]><td width="213" valign="top"><![endif]--><div class="col" style="display:inline-block;width:100%;max-width:213px;vertical-align:top"><div class="panel" style="padding:0 ' + (i < 2 ? 6 : 0) + 'px 8px 0">' + panel(p) + '</div></div><!--[if mso]></td><![endif]-->').join('') + '<!--[if mso]></tr></table><![endif]--></div>', '0 20px 8px'));
  out.push(row('<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="border-top:1px solid ' + INK + ';border-bottom:1px solid ' + INK + ';padding:5px 0;font:italic 14px/1.3 ' + F_BODY + ';color:' + INK + '" align="center">' + BRAND + ' &#10022; PAGE 1</td></tr></table>', '2px 20px 14px'));

  // Second section: asymmetrical
  out.push(row('<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td width="60%">' + (img('masthead_small', 250) || '<b style="font:bold 20px/1.2 ' + F_BODY + '">' + BRAND + '</b>') + '</td><td align="right" style="font:bold 13px/1.3 ' + F_BODY + ';color:' + INK + '">' + esc_(d.label.toUpperCase()) + '<br>PAGE 2</td></tr></table>', '6px 20px 4px'));
  out.push(rule(true));
  const pm = p => '<p style="margin:0 0 10px;font:italic 14px/1.45 ' + F_BODY + ';color:#5a4c42">' + esc_(p.status + ', not peer reviewed by arXiv. Submitted ' + p.date + votes_(p)) + '</p>';
  const links = p => '<p style="margin:0 0 12px;font:bold 15px/1.5 ' + F_SLAB + '">' + A(p.url, 'arXiv &middot; ' + p.id + ' &#8599;', 'color:' + RED + ';') + (p.code ? ' &nbsp; ' + A(p.code, 'Code &#8599;', 'color:' + RED + ';') : '') + '</p>';
  let left = '', right = '';
  if (d.papers[0]) {
    const p = d.papers[0];
    left += K('Paper of the week', 'font-size:18px;') + H(p.short, 32, p.url) + (leadUsesResearch_(d) ? '' : img('lead_research', 396, 'fl', 'margin:0 0 10px;')) + (p.title !== p.short ? P('<b>' + esc_(p.title) + '</b>', 'margin-bottom:6px;') : '') + pm(p)
      + P(dropcap('The idea, from the abstract: ' + quote_(p.what))) + (p.shown ? P('<b>What they report.</b> ' + quote_(esc_(p.shown))) : '') + P('<b style="color:' + RED + '">The limitation.</b> ' + esc_(limit_(p).replace(/^./, c => c.toUpperCase()))) + links(p);
  }
  if (d.papers[1]) { const p = d.papers[1]; left += '<div style="border-top:1px solid ' + INK + ';padding-top:10px">' + K('Runner-up') + H(p.title, 20, p.url) + pm(p) + P(quote_(esc_(p.what))) + links(p) + '</div>'; }
  if (d.debate) {
    const b = d.debate;
    right += K('Hacker News') + '<p style="margin:0;font:bold 66px/1 ' + F_SLAB + ';color:' + RED + '">' + num_(b.count) + '</p>' + '<p style="margin:0 0 8px;font:bold 20px/1.2 ' + F_BODY + '">comments on ' + A(b.url, quote_(esc_(b.title))) + '</p>'
      + b.views.map((v, i) => P((i ? 'Another view: ' : 'One view: ') + quote_(esc_(v.text)) + ' ' + A(v.url, esc_(v.by), 'font-style:italic;'))).join('') + (b.views.length ? by(takeaway_(b)) : '');
  }
  if (d.social.length) left += '<div style="border-top:1px solid ' + INK + ';padding-top:10px">' + K('Across the internet') + d.social.map(s => P('<b>' + s.site + '.</b> ' + A(s.url, quote_(esc_(s.title))) + ' One user’s post, not our reporting.', 'margin-bottom:4px;') + by(s.found)).join('') + '</div>';
  if (d.notes.length) right += '<div style="border-top:3px double ' + INK + ';padding-top:10px">' + K('Field notes') + img('field_notes', 224, 'fl', 'margin:0 0 8px;') + d.notes.map(n => H(n.title, 20, n.url) + P(esc_(n.text), 'margin-bottom:6px;') + P((n.who ? 'Worth a click for ' + esc_(n.who) + '.' : '') + (n.access ? ' <i>' + esc_(n.access) + '</i>' : ''), 'margin-bottom:4px;') + by(n.by)).join('') + '</div>';
  if (left || right) { out.push(wide(columns(left && right ? [{ w: 398, html: left }, { w: 240, html: right }] : [{ w: 638, html: left || right }]))); out.push(rule(true)); }

  // Wire: a running list, not cards
  if (d.wire.length) {
    const li = x => P('<b style="font-family:' + F_SLAB + ';font-size:13px;text-transform:uppercase;color:' + RED + '">' + esc_(x.kicker) + '</b> &nbsp;' + A(x.url, '<b>' + esc_(x.title) + '</b>') + '. ' + esc_(x.text) + ' <i style="color:#5a4c42;font-size:14px">' + esc_(x.by) + '</i>', 'margin-bottom:10px;');
    out.push(row(K('More from the wire', 'font-size:18px;margin-bottom:8px;') + d.wire.map(li).join('')));
    out.push(rule(false));
  }
  const g = d.github, rr = [];
  if (g.leaders) { rr.push(P(g.leaders.stars.map((r, i) => (i + 1) + '. ' + A('https://github.com/' + r.repo, '<b>' + esc_(r.repo) + '</b>') + ', ' + num_(r.count) + ' star events').join('<br>') + g.leaders.forks.map(r => '<br>Most forked: ' + A('https://github.com/' + r.repo, '<b>' + esc_(r.repo) + '</b>') + ', ' + num_(r.count) + ' fork events').join(''))); rr.push(by(leaderNote_(g))); }
  g.fresh.forEach(r => rr.push(P(A(r.url, '<b style="font-family:' + F_CODE + ';word-break:break-all">' + esc_(r.name) + '</b>') + '<br>' + esc_(r.what) + ' For ' + esc_(r.who) + '. <i style="color:#5a4c42;font-size:14px">Why it stood out: ' + esc_(r.why) + (r.meta ? '. ' + esc_(r.meta) : '') + '.</i>')));
  g.talked.forEach(r => rr.push(P(A(r.url, '<b style="font-family:' + F_CODE + ';word-break:break-all">' + esc_(r.name) + '</b>') + '<br>' + quote_(esc_(r.title)) + ' <i style="color:#5a4c42;font-size:14px">Not new this week, but ' + A(r.thread, 'discussed on Hacker News') + ' with ' + plural_(r.points, 'point') + '.</i>')));
  rr.push(P((g.leaders ? '' : esc_(noBoard_()) + ' ') + A(g.trending, 'See GitHub’s own weekly Trending page') + '.', 'font-size:15px;margin-bottom:4px;'));
  out.push(row(K('The repo rack', 'font-size:18px;margin-bottom:8px;') + rr.join('') + (d.trends.topics.length ? by(trendLine_(d.trends)) : '')));
  out.push(rule(true));

  // Akshit's Corner
  const c = d.corner;
  out.push(wide(columns([{ w: 398, html: (img('corner_title', 230, 'fl', "margin:0 0 10px;font:italic 26px/1.2 'Segoe Script',cursive;color:" + RED + ';') || '<p style="margin:0 0 6px;font:italic 28px/1.2 \'Segoe Script\',\'Brush Script MT\',cursive;color:' + RED + '">Akshit’s Corner</p>') + K(c.type) + '<p style="margin:0 0 8px;font:italic bold 26px/1.2 ' + F_BODY + ';color:' + INK + '">' + esc_(c.title) + '</p>' + P(esc_(c.text)) }].concat(have.indexOf('corner') >= 0 ? [{ w: 240, html: img('corner', 226) }] : [])).replace(/(class="in) line(" style=")padding-left:14px;border-left:1px solid #18130F;/, '$1$2padding-left:14px;')));
  out.push(rule(true));

  // Puzzle and classified
  const z = d.puzzle, ad = d.classified;
  out.push(wide(columns([
    { w: 300, html: K('The Bug Hunt', 'font-size:18px;') + H(z.q, 21) + '<pre style="margin:0 0 12px;padding:12px;border:2px solid ' + INK + ';font:bold 14px/1.5 ' + F_CODE + ';color:' + INK + ';white-space:pre-wrap;word-break:break-word">' + esc_(z.code) + '</pre>' },
    { w: 338, html: '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:4px double ' + INK + '"><tr><td align="center" style="padding:12px"><p style="margin:0;font:bold 42px/1 ' + F_SLAB + ';color:' + RED + '">' + esc_(ad.head) + '</p><p style="margin:6px 0;font:italic bold 21px/1.2 ' + F_BODY + ';color:' + INK + '">' + esc_(ad.title) + '</p>' + (ad.art ? '<div style="max-width:190px;margin:0 auto">' + img(ad.art, 190) + '</div>' : '') + P(esc_(ad.text), 'margin:6px 0;') + '<p style="margin:0;font:italic bold 13px/1.3 ' + F_BODY + ';letter-spacing:1px;color:' + INK + '">CLASSIFIEDS &middot; SATIRE</p></td></tr></table>' }
  ])));
  out.push(rule(true));
  out.push(row('<p style="margin:0;font:14px/1.5 ' + F_BODY + ';color:' + INK + '"><b style="font-family:' + F_SLAB + ';color:' + RED + '">ANSWER</b> &nbsp;<span style="font-family:' + F_CODE + '">' + esc_(z.a).replace(/\n/g, ' &middot; ') + '</span>. ' + esc_(z.why) + '</p>', '8px 20px'));
  out.push(rule(false));
  out.push(row(P('That is the paper. Fold it, forward it, or line a drawer with it. <b>Reply to this email</b> and tell me what I missed.') + '<p style="margin:0 0 10px;font:italic 24px/1.2 \'Segoe Script\',\'Brush Script MT\',cursive;color:' + RED + '">Akshit</p>'
    + '<p style="margin:0;font:13px/1.5 ' + F_BODY + ';color:#5a4c42">' + esc_(colophon_(d)) + '<br>You get this because you said yes to it. ' + A('{{OPTOUT}}', 'Unsubscribe', 'color:#5a4c42;') + '. {{OPTOUT_NOTE}}</p>', '14px 20px 24px'));

  const style = 'body{margin:0;padding:0}a{color:' + INK + '}@media screen and (min-width:600px){' + css.join('') + '}'
    + '@media screen and (max-width:599px){.pad{padding-left:16px!important;padding-right:16px!important}.col{display:block!important;max-width:100%!important}.line{border-left:0!important;padding-left:0!important}.in{padding-right:0!important}.next{border-top:1px solid ' + INK + ';padding-top:14px;margin-top:8px}.panel{padding-right:0!important}.panel img,.fl{max-width:100%!important}.say{height:auto!important;font-size:18px!important}.date{font-size:10px!important}.nw{white-space:nowrap}}';
  return '<!doctype html><html lang="en-IN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>' + esc_(d.subject) + '</title><style>' + style + '</style></head><body style="margin:0;padding:0;background:#E9D9C0">'
    + '<div style="display:none;max-height:0;overflow:hidden;mso-hide:all">' + esc_(d.preheader) + '&#847;&zwnj;&nbsp;'.repeat(20) + '</div>'
    + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#E9D9C0" style="background:#E9D9C0"><tr><td align="center"><!--[if mso]><table role="presentation" width="680" cellpadding="0" cellspacing="0"><tr><td><![endif]--><table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="' + PAPER + '" style="max-width:680px;background:' + PAPER + ';color:' + INK + '">' + out.join('') + '</table><!--[if mso]></td></tr></table><![endif]--></td></tr></table></body></html>';
}
