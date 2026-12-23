/** Creates dist/ (what you paste or upload) and release/ (a ZIP that contains no private file). */
const fs = require('fs'), path = require('path'), cp = require('child_process'), { source, ROOT } = require('./gas.cjs');
const p = (...a) => path.join(ROOT, ...a);
fs.mkdirSync(p('dist'), { recursive: true });
const code = source(); new Function(code);
fs.writeFileSync(p('dist/Code.gs'), code);
fs.copyFileSync(p('appsscript.json'), p('dist/appsscript.json'));
const pack = {}; fs.readdirSync(p('assets/img')).filter(f => f.endsWith('.png')).sort().forEach(f => { pack[f.replace('.png', '').replace(/-/g, '_')] = fs.readFileSync(p('assets/img', f)).toString('base64'); });
fs.writeFileSync(p('dist/artwork-pack.json'), JSON.stringify(pack));
console.log('dist/Code.gs', (code.length / 1024).toFixed(0) + ' KB |', Object.keys(pack).length, 'pictures', (JSON.stringify(pack).length / 1024).toFixed(0) + ' KB');
if (process.argv.includes('--zip')) {
  const name = 'AI-Shit-By-Akshit', stage = p('release', name); fs.rmSync(stage, { recursive: true, force: true });
  ['src', 'assets', 'dist', 'tools', 'tests', 'preview', 'README.md', 'SETUP-HINGLISH.md', 'BINA-CLAUDE-GUIDE.md', 'site', 'package.json', 'appsscript.json', '.gitignore'].forEach(f => { if (fs.existsSync(p(f))) fs.cpSync(p(f), path.join(stage, f), { recursive: true, filter: s => !/__pycache__|node_modules/.test(s) }); });
  // Refuse to package if any private address appears anywhere in the bundle.
  const priv = fs.existsSync(p('private/readers-import.csv')) ? fs.readFileSync(p('private/readers-import.csv'), 'utf8').split(/\s+/).filter(x => x.includes('@')).map(x => x.toLowerCase()) : [];
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
  const leaks = walk(stage).filter(f => { const t = fs.readFileSync(f, 'latin1').toLowerCase(); return priv.some(a => t.includes(a) || t.includes(a.split('@')[0])); });
  if (leaks.length) { fs.rmSync(stage, { recursive: true, force: true }); console.error('STOP: private reader data found in', leaks.map(f => path.basename(f))); process.exit(1); }
  const zip = p('release', name + '.zip'); fs.rmSync(zip, { force: true });
  cp.execFileSync(process.platform === 'win32' ? 'C:\\Windows\\System32\\tar.exe' : 'zip', process.platform === 'win32' ? ['-a', '-c', '-f', zip, name] : ['-rq', zip, name], { cwd: p('release') });
  fs.rmSync(stage, { recursive: true, force: true });
  console.log('release/' + name + '.zip', (fs.statSync(zip).size / 1048576).toFixed(1) + ' MB. Checked: no reader address inside.');
}
