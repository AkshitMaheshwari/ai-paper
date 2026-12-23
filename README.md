# AI shit By Akshit

A weekly tech newspaper that collects public sources, writes itself, and mails opted-in readers from a private Google Sheet. Recurring cost: ₹0.

**Before you install:** this public copy has a placeholder owner address. Set `OWNER` in `src/00_Config.gs` to the Google account that will run it, then run `npm run build`. Create a private Google Sheet, open Extensions > Apps Script, paste `dist/Code.gs` and `dist/appsscript.json`, reload the Sheet and use its menu from top to bottom. Never commit reader addresses.

## What is here

| Path | Purpose |
|---|---|
| `dist/Code.gs`, `dist/appsscript.json`, `dist/artwork-pack.json` | The three things you install |
| `src/` | Source, joined in name order into `dist/Code.gs` |
| `preview/` | Real edition built from live sources: `newspaper.html`, `email.html`, `email-images-blocked.html`, `email.txt`, `report.json` |
| `assets/` | Pictures, their SVG sources and preview fonts |
| `tools/` | Apps Script simulator, build, live preview, live diagnostic, artwork generator |
| `tests/` | Offline tests with invented data and simulated mail |

Commands (Node 20+, Python for the puzzle check): `npm test`, `npm run build`, `npm run preview`, `npm run diagnose`. `node tools/build.cjs --zip` makes the shareable ZIP and stops if it finds a reader address. Your readers live in `private/`, which is ignored by Git and never packaged.

## How a week runs

1. Daily, 8–9 PM IST: collect feeds, Hacker News, new GitHub repos and papers.
2. Wednesday, 7–8 AM: refresh, run quality checks, freeze one snapshot with a content hash.
3. Wednesday, 9–10 AM: send that snapshot, one private message per active reader.

The issue covers the previous Wednesday 00:00 IST up to, not including, this Wednesday 00:00 IST. The start date is the issue key. Google picks the minute inside each hour.

## Scoring

Reports of the same event are grouped (same URL, or enough shared rare words; official posts from two different companies are never merged). Each group gets up to 100 points:

- Evidence, 20: press 20, official 17, first-hand blog 14.
- Independent coverage, 25: 11 per additional publisher, 3 for a Hacker News thread.
- Relevance, 25: AI or tech subject, a news verb or version in the headline, a usable description.
- Engagement, 25: square root of Hacker News points against the week's top tech thread.
- Recency, 5.
- Minus 30 for promotional or routine posts, 40 if off-topic, 60 for rude or sensitive wording.

Then limits apply: two items per publisher, three per topic, seats for Indian and non-AI tech. A pin always wins. `exclude` always removes.

**Hold rules.** Nothing is sent if there are fewer than 5 timely stories, fewer than 3 publishers, no AI story, no other tech story, no lead, more than half the feeds failed, or data is over 14 hours old. The owner gets one alert.

## Honest limits

- **No AI writes this.** Text is templates plus short attributed quotes. It is accurate but plain. Write your own `headline`, `deck` or `story` in Editor Picks when you want more voice.
- **GitHub weekly leaders are usually absent.** The free ClickHouse dataset must cover all 168 hours and at least 50% of known stars. In December 2026 it does neither: it stopped on 16 December, and [GH Archive's own tracker](https://github.com/igrigorik/gharchive.org/issues/326) reports heavy losses. OSS Insight's API closed on 4 December 2026. The OpenDigger mirror is fuller but about 500 MB per hour of data, above the 50 MB Apps Script limit. The issue then shows new repos by total stars, clearly labelled, and links to GitHub Trending.
- **X and LinkedIn** appear only through links shared on Hacker News or added by you. Points shown are HN points.
- **Paywalls** are marked only where the feed reveals them.
- **Unsubscribe** is a STOP email that you process, unless you deploy the optional page. MailApp cannot add a `List-Unsubscribe` header, so Gmail will not show its own button.
- **"Accepted" means Google took the message**, not that it reached the inbox.
- Quotas: 100 recipients a day, 6 minutes per run, 90 minutes of triggers a day ([Google quotas](https://developers.google.com/apps-script/guides/services/quotas)).
- Short quotes with links are used for a small non-commercial letter. Review each publisher's terms before growing it.

## Privacy and safety

- Only approved hosts are fetched, and redirects are checked again. No request carries reader data.
- Feed text is escaped, never executed, and stored as literal text so it cannot become a formula.
- Every public function checks for the owner, because a deployed web app would otherwise expose them.
- Suppression is a separate list. Setup, import or editing a reader row cannot undo it. To bring someone back with fresh consent, delete their row in `Suppression`, set them to `pending`, tick and approve.
- Delivery states: `reserved`, `sending`, `accepted`, `failed`, `uncertain`, `skipped`. Only `failed` and `reserved` can be sent again.

## Changing things

- Comics, puzzles, satire and exercises: `src/35_Library.gs`. `python tests/puzzles.py` runs each puzzle.
- Feeds: edit the `Sources` tab. A new row approves its host.
- Artwork: `python tools/make_art.py`, then `npm run build`, then install the pack again.

Preview fonts (Anton, Alfa Slab One, Source Serif 4) are under the SIL Open Font License. The email uses system fonts.
