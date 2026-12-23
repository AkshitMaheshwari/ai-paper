// ---------- Topics, grouping and scoring ----------
const AI_RE = /\b(AI|A\.I\.|AGI|LLMs?|GPT[\w.-]*|ChatGPT|OpenAI|Anthropic|Claude|Gemini|Gemma|DeepSeek|Mistral|Qwen\d*|Llama|Copilot|Codex|agentic|AI agents?|chatbots?|language models?|foundation models?|machine learning|neural|deep learning|diffusion|transformers?|inference|text-to-speech|superintelligence|vLLM|LoRA)\b/i;
const TECH_RE = /\b(software|developers?|programming|code|coding|compiler|kernel|Linux|Rust|Python|JavaScript|TypeScript|GitHub|open[- ]source|databases?|SQL|cloud|servers?|data ?cent(?:er|re)s?|API|browser|Chrome|Safari|Android|iOS|iPhone|Apple|Google|Microsoft|Azure|AWS|Meta|WhatsApp|Nvidia|chips?|chipset|GPUs?|CPUs?|semiconductors?|security|vulnerabilit\w+|malware|ransomware|breach\w*|hack\w*|zero-day|encryption|privacy|robot\w*|satellites?|Starlink|5G|UPI|fintech|deeptech|internet|network|outage|BGP|cryptograph\w+)\b/i;
/** Order matters: the first match names the topic. */
const TOPICS = [
  { id: 'security', label: 'Security', re: /\b(securit\w*|vulnerab\w*|malware|ransomware|breach\w*|zero-day|exploit\w*|cyber\w*|hack(?:ed|ers?|ing)?|privilege escalation|phishing|cryptograph\w*)\b/i, who: 'anyone who runs a server, ships an app or has been postponing that update', eg: 'List every machine and package you maintain that this could touch. If the list takes more than five minutes to write, that is today’s first problem.' },
  { id: 'chips', label: 'Chips', re: /\b(chips?|GPUs?|CPUs?|TPUs?|Nvidia|semiconductor\w*|Broadcom|Etched|memory shortage|RAM)\b/i, who: 'teams renting accelerators by the hour, and anyone pricing a new laptop', eg: 'Before you blame your model for being slow, run the same job on two machine types and compare cost per finished task, not cost per hour.' },
  { id: 'agents', label: 'AI agents', re: /\b(agents?|agentic|operates? your|control of your computer|computer use|skydive)\b/i, who: 'anyone thinking of letting software click, type or run commands on their behalf', eg: 'Suppose you ask it to book a train ticket. Start with a test account that has no saved card, then read its action log before it goes anywhere near the real one.' },
  { id: 'opensource', label: 'Open source', re: /\b(open[- ](?:source\w*|weights?|models?)|licen[cs]e|GitHub Sponsors|maintainers?)\b/i, who: 'maintainers, students building a portfolio and teams that would rather read the code', eg: 'Open the licence file before the README. Two minutes there can save an awkward conversation with your company’s lawyers.' },
  { id: 'research', label: 'Research', re: /\b(research\w*|proofs?|scientists?|benchmarks?|paper|study|breakthroughs?)\b/i, who: 'students choosing a project topic and engineers who like their claims with a methods section', eg: 'Pick one claim, find the experiment behind it, and note the dataset size. That single number often tells you how excited to be.' },
  { id: 'models', label: 'AI models', re: /\b(models?|GPT[\w.-]*|Gemini|Gemma|Claude|Mistral|DeepSeek|Qwen\d*|Llama|LLMs?|Lyria|voice)\b/i, who: 'developers choosing the model behind their app, and students living on free credits', eg: 'Take ten prompts your project already handles badly. Run them on your current model and on this one, then compare failures and cost side by side.' },
  { id: 'money', label: 'Money', re: /(\b(raises?|funding|IPO|acqui\w+|valuation|invest\w*|unicorn|settlement|fund|startups?|billion|million)\b|₹|\$\d)/i, who: 'founders, job seekers and anybody who enjoys reading other people’s term sheets', eg: 'When you see a big number, ask one question first: is it raised, promised or already spent? They are three very different kinds of money.' },
  { id: 'coding', label: 'Developer tools', re: /\b(code|coding|developers?|programming|compiler|Rust|Python|JavaScript|CLI|GitHub|Copilot|Codex|databases?|SQL|kernel|Linux|API)\b/i, who: 'people who live in a terminal, and people who are trying to leave one', eg: 'Try it on a throwaway branch with one small, boring task. If it cannot manage boring, do not hand it exciting.' },
  { id: 'general', label: 'Tech', re: /./, who: 'anyone whose work or daily scroll depends on these companies', eg: 'Check whether a product you use every day is affected, then look for the settings page before you need it.' }
];
function topic_(text) { return TOPICS.filter(t => t.re.test(text))[0]; }
function isAI_(x) { return AI_RE.test(x.title) || AI_RE.test(String(x.excerpt).slice(0, 260)); }
function isTech_(x) { return TECH_RE.test(x.title) || (x.category !== 'india' && TECH_RE.test(String(x.excerpt).slice(0, 260))); }

const NOISE = /\b(deals?|coupons?|promo|discount|gift guide|how to watch|review:|webinar|podcast|sponsored|register now|tickets|newsletter|this week|weekly|top \d+ stories|holiday|santa|horoscope|recap|year in review|IPO tracker|share price|shares|listing day|debut session|cofounder|appoints|resigns|quits|deprecated on|IP ranges|usage metrics|quoting|xkcd|insolvency)\b|^How .{2,40}\b(uses?|turns?|puts?|builds?|is testing|lets)\b/i;
const NEWSY = /\b(launch\w*|releas\w*|introduc\w*|announc\w*|unveil\w*|open[- ]sourc\w+|meet|now (?:generally )?available|acquir\w*|raises?|sues?|settlement|pay|breach\w*|zero-day|outage|down|bans?|orders?|shuts?|halts?|delays?|vulnerab\w*|escalation)\b|\b\w+ \d(?:\.\d)?\b/i;
const STOP = new Set('the and for with from that this into your you are was were has have will its their our how why what who when can now not but out all new meet introducing announcing using use uses used via over under after before more most says say said report reports update launches launch launched release releases released unveils brings bring gets get here know about could would should may than they them his her first two three year years 2026 2027 india indian make makes making company companies tech technology week day days own just one'.split(' '));
function tokens_(s) {
  return Array.from(new Set(String(s).toLowerCase().replace(/[’']s\b/g, '').replace(/(\d)\s?(?:billion|bn)\b/g, '$1b').replace(/(\d)\s?(?:million|mn)\b/g, '$1m').split(/[^a-z0-9.₹$]+/).map(t => t.replace(/^\.+|\.+$/g, '')).filter(t => t.length > 1 && !STOP.has(t) && t !== 'ai').map(t => t.length > 4 ? t.replace(/(ies|s)$/, m => m === 'ies' ? 'y' : '') : t)));
}

/** Union of records about one event: same URL, near-identical title, or enough shared rare words. */
function cluster_(records) {
  const items = [], byUrl = {}, df = {};
  records.forEach(r => {
    const k = urlKey_(r.metrics.target || r.url);
    if (!k) return;
    if (byUrl[k]) { byUrl[k].members.push(r); return; }
    const it = { members: [r], tok: tokens_(r.title + ' ' + (r.type === 'hn' ? '' : r.publisher)), key: k };
    byUrl[k] = it; items.push(it);
  });
  items.forEach(i => i.tok.forEach(t => { df[t] = (df[t] || 0) + 1; }));
  const N = items.length || 1, idf = t => Math.log((N + 1) / df[t]), sum = a => a.reduce((n, t) => n + idf(t), 0);
  const root = items.map((x, i) => i), find = i => { while (root[i] !== i) i = root[i] = root[root[i]]; return i; };
  const weight = items.map(i => sum(i.tok));
  // Two companies announcing similar things are two events, so clusters with different official publishers never merge.
  const official = items.map(it => { const m = it.members.map(r => r.type === 'hn' ? PRIMARY[host_(r.metrics.target)] : r.kind === 'official' ? r.publisher : '').filter(Boolean); return m[0] || ''; });
  for (let i = 0; i < items.length; i++) for (let j = 0; j < i; j++) {
    const shared = items[i].tok.filter(t => items[j].tok.indexOf(t) >= 0);
    if (!shared.some(t => df[t] <= Math.max(4, N * 0.03)) || (shared.length < 2 && Math.min(items[i].tok.length, items[j].tok.length) > 1)) continue;
    const sim = sum(shared) / Math.max(0.1, Math.min(weight[i], weight[j]));
    if (sim >= 0.58 || (sim >= 0.36 && shared.length >= 3 && shared.some(t => df[t] <= 4))) {
      const a = find(i), b = find(j);
      if (a === b || (official[a] && official[b] && official[a] !== official[b])) continue;
      root[a] = b; official[b] = official[b] || official[a];
    }
  }
  const groups = {};
  items.forEach((it, i) => { const k = find(i); groups[k] = (groups[k] || []).concat(it.members); });
  return Object.keys(groups).map(k => groups[k]);
}

/**
 * Score out of 100, documented in the README:
 * evidence 20 + independent coverage 25 + relevance 25 + Hacker News engagement 25 + recency 5, minus noise.
 */
function score_(c, w, maxPoints) {
  const evidence = { official: 17, press: 20, blog: 14 }[c.kind] || 6;
  const coverage = Math.min(25, (c.publishers.length - 1) * 11 + (c.hn ? 3 : 0));
  let rel = isAI_(c) ? 9 : isTech_(c) ? 8 : 0;
  if (rel) rel += (NEWSY.test(c.title) ? 9 : 0) + (AI_RE.test(c.title) || TECH_RE.test(c.title) ? 4 : 0) + (words_(c.excerpt) >= 12 ? 3 : 0);
  const eng = c.hn ? 25 * Math.min(1, Math.sqrt(c.hn.points / Math.max(100, maxPoints))) : 0;
  const rec = 5 * (c.published - w.start) / (w.end - w.start);
  const noise = (NOISE.test(c.title) ? 30 : 0) + (rel ? 0 : 40) + (RUDE.test(c.title + ' ' + c.excerpt) ? 60 : 0);
  return Math.round((evidence + coverage + rel + eng + rec - noise) * 10) / 10;
}

/** picks: [{action, key, url, title, text}] already limited to this week. */
function rankStories_(records, w, picks) {
  const inside = records.filter(r => (r.type === 'story' && inWeek_(r.published, w)) || (r.type === 'hn' && inWeek_(r.published, w) && r.metrics.points >= 40 && r.metrics.target));
  const banned = picks.filter(p => p.action === 'exclude').map(p => p.key), pinned = picks.filter(p => p.action === 'pin');
  pinned.forEach(p => { if (p.key && p.title && !inside.some(r => urlKey_(r.metrics.target || r.url) === p.key)) inside.push({ url: p.url, type: 'story', source: host_(p.url).replace(/^www\./, ''), publisher: host_(p.url).replace(/^www\./, ''), category: 'tech', kind: 'press', title: p.title, excerpt: p.text, published: w.end - DAY, first: 0, last: 0, metrics: { undated: true } }); });
  const maxPoints = Math.max.apply(null, [10].concat(inside.filter(r => r.type === 'hn' && (isAI_(r) || isTech_(r))).map(r => r.metrics.points)));
  const out = [];
  cluster_(inside).forEach(g => {
    if (g.some(r => banned.indexOf(urlKey_(r.metrics.target || r.url)) >= 0 || banned.indexOf(urlKey_(r.url)) >= 0)) return;
    const stories = g.filter(r => r.type === 'story'), hn = g.filter(r => r.type === 'hn').sort((a, b) => b.metrics.points - a.metrics.points)[0];
    g.filter(r => r.type === 'hn').forEach(h => {
      const p = PRIMARY[host_(h.metrics.target)];
      if (p && !stories.some(s => urlKey_(s.url) === urlKey_(h.metrics.target))) stories.push({ url: h.metrics.target, type: 'story', source: p, publisher: p, category: 'ai', kind: /Raschka|Willison|fast\.ai/.test(p) ? 'blog' : 'official', title: h.title, excerpt: '', published: h.published, metrics: { viaHN: true } });
    });
    if (!stories.length) return;
    const rank = r => ({ official: 3, press: 2, blog: 1 }[r.kind] || 0) + (words_(r.excerpt) >= 12 ? 1.5 : 0) + (NOISE.test(r.title) ? -3 : 0) + (r.metrics.viaHN ? 2 : 0);
    stories.sort((a, b) => rank(b) - rank(a) || a.published - b.published);
    const main = stories[0], pubs = Array.from(new Set(stories.map(s => s.publisher)));
    const c = { id: urlKey_(main.url), url: main.url, title: main.title, excerpt: main.excerpt, source: main.source, publisher: main.publisher, kind: main.kind, category: main.category, published: main.published, dateNote: main.metrics.undated ? 'undated' : main.metrics.viaHN ? 'shared' : '', paywall: !!main.metrics.paywall, publishers: pubs, also: stories.slice(1).filter((s, i, a) => s.publisher !== main.publisher && a.findIndex(x => x.publisher === s.publisher) === i).map(s => ({ publisher: s.publisher, title: s.title, url: s.url, excerpt: s.excerpt })), hn: hn ? { id: hn.metrics.id, points: hn.metrics.points, comments: hn.metrics.comments, url: hn.url } : null };
    c.score = score_(c, w, maxPoints);
    const pin = pinned.filter(p => p.key && (p.key === c.id || g.some(r => urlKey_(r.metrics.target || r.url) === p.key)))[0];
    if (pin) { c.score += 1000 - pinned.indexOf(pin); c.pinned = true; if (pin.title) c.title = pin.title; if (pin.text) c.excerpt = pin.text; }
    out.push(c);
  });
  return out.sort((a, b) => b.score - a.score || (a.id < b.id ? -1 : 1));
}

const TREND_TOPICS = [['AI agents', /\bagents?\b|agentic/i], ['Security', TOPICS[0].re], ['Chips', TOPICS[1].re], ['Open source and open models', /\bopen[- ](source\w*|weights?|models?)\b/i], ['Developer tools', /\b(GitHub|Copilot|Codex|compiler|SDK|CLI)\b/i], ['Cloud and data centres', /\b(cloud|data ?cent(?:er|re)s?|AWS|Azure|servers?)\b/i], ['Robotics', /\brobot\w*/i], ['Funding and IPOs', /\b(raises?|funding|IPO)\b/i]];
/** Counts topics in deduplicated headlines. Growth is claimed only when last week was sampled comparably. */
function trends_(records, w) {
  const sample = x => { const seen = new Set(); return records.filter(r => (r.type === 'story' || r.type === 'hn') && inWeek_(r.published, x)).filter(r => { const k = tokens_(r.title).sort().join(' ') || r.url; if (seen.has(k)) return false; seen.add(k); return true; }); };
  const now = sample(w), pw = weekFrom_(w.start - 7 * DAY), prev = sample(pw), srcs = l => new Set(l.map(r => r.source)).size;
  const days = new Set(prev.filter(r => r.first < pw.end).map(r => dayKey_(r.first))).size;
  const comparable = prev.length >= 60 && days >= 5 && Math.min(srcs(now), srcs(prev)) / Math.max(1, srcs(now), srcs(prev)) >= 0.8 && Math.min(now.length, prev.length) / Math.max(now.length, prev.length) >= 0.6;
  const count = (l, re) => l.filter(r => re.test(r.title)).length;
  return { sample: now.length, sources: srcs(now), comparable: comparable, previous: comparable ? prev.length : 0, topics: TREND_TOPICS.map(t => ({ label: t[0], count: count(now, t[1]), before: comparable ? count(prev, t[1]) : null })).filter(t => t.count > 2).sort((a, b) => b.count - a.count).slice(0, 4) };
}
