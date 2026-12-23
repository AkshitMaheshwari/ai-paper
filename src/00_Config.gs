/**
 * AI shit By Akshit | automated weekly tech newspaper
 * Runs inside a private Google Sheet. No API keys, no paid services, no reader data in this file.
 */
const BRAND = 'AI shit By Akshit';
const SENDER = 'Akshit Maheshwari'; // name shown in the inbox
const OWNER = 'owner@your-domain.invalid';
const ZONE = 'Asia/Kolkata';
const IST = 19800000, HOUR = 3600000, DAY = 86400000;
/** The paper runs Wednesday to Wednesday. 0 = Sunday, 3 = Wednesday. */
const ISSUE_DAY = 3, ISSUE_DAY_NAME = 'Wednesday';
const PAPER = '#FFEFDA', INK = '#18130F', RED = '#D62412';

const TABS = {
  settings: ['Settings', ['Setting', 'Value', 'What it does']],
  readers: ['Readers', ['Email', 'Status', 'Opt-in confirmed', 'Added', 'Activated', 'Source', 'Opt-out code']],
  suppression: ['Suppression', ['Email key', 'Opted out at', 'How']],
  sources: ['Sources', ['ID', 'Name', 'Publisher', 'Feed URL', 'Enabled', 'Category', 'Kind', 'Last success', 'Last result']],
  stories: ['Stories', ['URL', 'Type', 'Source', 'Publisher', 'Category', 'Kind', 'Title', 'Excerpt', 'Published (ms)', 'First seen (ms)', 'Last seen (ms)', 'Metrics']],
  picks: ['Editor Picks', ['Week start (blank = every week)', 'Action', 'Link', 'Title', 'Text']],
  issues: ['Issues', ['Issue key', 'Number', 'Status', 'Subject', 'Snapshot ID', 'Built', 'Library used', 'Notes']],
  delivery: ['Delivery Status', ['Issue key', 'Reader key', 'Status', 'Attempts', 'Updated', 'Detail']],
  runs: ['Run History', ['Time (IST)', 'Task', 'Level', 'Result']],
  snapshots: ['_Snapshots', ['Snapshot ID', 'Part', 'Chunk', 'Data']],
  artwork: ['_Artwork', ['Name', 'Chunk', 'Data']]
};

const DEFAULTS = [
  ['COLLECT_HOUR', 20, 'Daily collection starts in this hour, IST (20 = between 8 and 9 PM).'],
  ['PREPARE_HOUR', 7, 'Wednesday refresh and issue build starts in this hour, IST. Must be earlier than SEND_HOUR.'],
  ['SEND_HOUR', 9, 'Wednesday delivery starts in this hour, IST (9 = between 9 and 10 AM).'],
  ['MIN_STORIES', 5, 'Hold the issue if fewer distinct, timely stories are found.'],
  ['MIN_PUBLISHERS', 3, 'Hold the issue if fewer independent publishers are represented.'],
  ['RETENTION_DAYS', 30, 'Collected stories older than this are deleted.'],
  ['OPTOUT_WEBAPP_URL', '', 'Optional. Paste the /exec URL to use automatic opt-out links. Blank = mailto STOP link.']
];

/** kind: official (company speaking about itself), press (independent), blog (engineer or team writing first-hand). */
const SOURCES = [
  ['openai', 'OpenAI', 'OpenAI', 'https://openai.com/news/rss.xml', true, 'ai', 'official'],
  ['deepmind', 'Google DeepMind', 'Google', 'https://deepmind.google/blog/rss.xml', true, 'ai', 'official'],
  ['googleai', 'Google AI', 'Google', 'https://blog.google/innovation-and-ai/technology/ai/rss/', true, 'ai', 'official'],
  ['googleresearch', 'Google Research', 'Google', 'https://research.google/blog/rss/', true, 'ai', 'official'],
  ['huggingface', 'Hugging Face', 'Hugging Face', 'https://huggingface.co/blog/feed.xml', true, 'ai', 'official'],
  ['msr', 'Microsoft Research', 'Microsoft', 'https://www.microsoft.com/en-us/research/feed/', true, 'ai', 'official'],
  ['metaeng', 'Engineering at Meta', 'Meta', 'https://engineering.fb.com/feed/', true, 'tech', 'official'],
  ['nvidia', 'NVIDIA', 'NVIDIA', 'https://blogs.nvidia.com/feed/', true, 'tech', 'official'],
  ['github', 'GitHub Blog', 'GitHub', 'https://github.blog/feed/', true, 'tech', 'official'],
  ['changelog', 'GitHub Changelog', 'GitHub', 'https://github.blog/changelog/feed/', true, 'tech', 'official'],
  ['cloudflare', 'Cloudflare', 'Cloudflare', 'https://blog.cloudflare.com/rss/', true, 'tech', 'official'],
  ['rust', 'Rust Blog', 'Rust', 'https://blog.rust-lang.org/feed.xml', true, 'tech', 'official'],
  ['ars', 'Ars Technica', 'Ars Technica', 'https://feeds.arstechnica.com/arstechnica/index', true, 'tech', 'press'],
  ['techcrunch', 'TechCrunch', 'TechCrunch', 'https://techcrunch.com/feed/', true, 'tech', 'press'],
  ['verge', 'The Verge', 'The Verge', 'https://www.theverge.com/rss/index.xml', true, 'tech', 'press'],
  ['bleeping', 'BleepingComputer', 'BleepingComputer', 'https://www.bleepingcomputer.com/feed/', true, 'tech', 'press'],
  ['krebs', 'Krebs on Security', 'Krebs on Security', 'https://krebsonsecurity.com/feed/', true, 'tech', 'press'],
  ['spectrum', 'IEEE Spectrum', 'IEEE Spectrum', 'https://spectrum.ieee.org/feeds/feed.rss', true, 'tech', 'press'],
  ['lwn', 'LWN', 'LWN', 'https://lwn.net/headlines/rss', true, 'tech', 'press'],
  ['inc42', 'Inc42', 'Inc42', 'https://inc42.com/feed/', true, 'india', 'press'],
  ['medianama', 'MediaNama', 'MediaNama', 'https://www.medianama.com/feed/', true, 'india', 'press'],
  ['iexpress', 'Indian Express Tech', 'Indian Express', 'https://indianexpress.com/section/technology/feed/', true, 'india', 'press'],
  ['simonw', 'Simon Willison', 'Simon Willison', 'https://simonwillison.net/atom/everything/', true, 'read', 'blog'],
  ['netflix', 'Netflix TechBlog', 'Netflix', 'https://netflixtechblog.com/feed', true, 'read', 'blog'],
  ['airbnb', 'Airbnb Engineering (Medium)', 'Airbnb', 'https://medium.com/feed/airbnb-engineering', true, 'read', 'blog'],
  ['pinterest', 'Pinterest Engineering (Medium)', 'Pinterest', 'https://medium.com/feed/pinterest-engineering', true, 'read', 'blog'],
  ['mediumllm', 'Medium tag: LLM', 'Medium', 'https://medium.com/feed/tag/llm', false, 'read', 'blog']
];
/** WordPress feeds that serve older pages. Used only to catch up after a gap. */
const CATCHUP_PAGES = { techcrunch: 3, inc42: 3, medianama: 3, changelog: 3 };

/** Hosts the scheduled job may contact besides the feeds listed in the Sources tab. */
const API_HOSTS = ['hn.algolia.com', 'hacker-news.firebaseio.com', 'api.github.com', 'huggingface.co', 'export.arxiv.org', 'play.clickhouse.com', 'blog.github.com'];
/** Original sources we may open for a description and a date when Hacker News links to them. */
const PRIMARY = {
  'openai.com': 'OpenAI', 'www.anthropic.com': 'Anthropic', 'anthropic.com': 'Anthropic', 'mistral.ai': 'Mistral AI',
  'blog.google': 'Google', 'deepmind.google': 'Google', 'research.google': 'Google', 'huggingface.co': 'Hugging Face',
  'github.blog': 'GitHub', 'blog.cloudflare.com': 'Cloudflare', 'blog.rust-lang.org': 'Rust', 'api-docs.deepseek.com': 'DeepSeek',
  'www.fast.ai': 'fast.ai', 'sebastianraschka.com': 'Sebastian Raschka', 'simonwillison.net': 'Simon Willison'
};
