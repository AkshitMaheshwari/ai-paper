// Child process used by the simulator so that fetches can look synchronous, as they are in Apps Script.
let s = ''; process.stdin.on('data', d => s += d).on('end', async () => {
  const out = await Promise.all(JSON.parse(s).map(async r => {
    try {
      const x = await fetch(r.url, { redirect: 'manual', headers: r.headers || {}, signal: AbortSignal.timeout(30000) });
      return { code: x.status, headers: Object.fromEntries(x.headers), text: await x.text() };
    } catch (e) { return { error: String(e.cause && e.cause.code || e.message) }; }
  }));
  process.stdout.write(JSON.stringify(out));
});
