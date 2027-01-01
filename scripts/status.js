/* Writes docs/PRODUCTION_DASHBOARD.md from the code, so that no count is typed by hand. "--check" fails if it is out of date. */
const fs = require('fs'), path = require('path'), ts = require('typescript'), root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const load = f => { const m = { exports: {} }; new Function('module', 'exports', 'require', ts.transpileModule(read(f), { compilerOptions: { module: 'commonjs', target: 'es2020' } }).outputText)(m, m.exports, () => ({})); return m.exports; };
const { periods } = load('src/data/registry.ts'), { commands } = load('src/data/commands.ts'), { evidence } = load('src/evidence/evidence.ts'), { sinai } = load('src/data/events.sinai.ts');
const places = periods.flatMap(p => p.places.map(x => ({ ...x, period: p.name }))), n = s => places.filter(p => p.state === s).length;
const walk = d => fs.readdirSync(path.join(root, d), { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]);
const count = (dir, end) => walk(dir).filter(f => f.endsWith(end)).reduce((s, f) => s + (read(f).match(/^\s*test\(/gm) || []).length, 0);
const books = JSON.parse(read('src/bible/books.json'));
const notes = Object.keys(JSON.parse(read('src/bible/variants.json'))).length;
const sizes = books.flatMap(book => book.counts);
const text = `# Production dashboard

Made by \`npm run status\`. Do not edit. Counts come from the code. **Playable does not mean reviewed, approved or released.**

| Experiences | |
|---|---|
| Registered | ${places.length}, in ${periods.length} periods |
| Playable on staging | ${n('open')} |
| Next | ${n('next')} |
| Planned | ${n('planned')} |
| Reviewed by a theologian or historian | 0 |
| Approved by the owner for release | 0 |
| Released | 0 |

| Built | |
|---|---|
| Books in the reader | ${books.length} |
| Chapters with reading, local voice support and presentation | ${sizes.length} |
| Main-text verses | ${sizes.reduce((a,b)=>a+b,0)-notes-1} |
| Publisher variants | ${notes} plus the alternate numbering of Romans 16:25–27 |
| Unit tests | ${count('src', '.test.ts') + count('src', '.test.tsx')} |
| Browser tests | ${count('e2e', '.spec.ts')} |
| Checked lesson verses | ${Object.keys(JSON.parse(read('src/data/scripture.web.json')).verses).length} (World English Bible) |
| Spoken lines in Episode One | ${JSON.parse(read('src/data/story.morning.json')).length} |
| Story events | ${sinai.length} |
| Objects with evidence | ${evidence.length} |
| Recorded instructions | ${commands.length}: ${commands.filter(c => c.simulation === 'playable').length} playable, ${commands.filter(c => c.simulation === 'rules tested').length} with tested rules and no scene yet |

| Period | Experience | Passage | State | Settle first |
|---|---|---|---|---|
${places.map(p => `| ${p.period} | ${p.title} | ${p.passage} | ${p.state === 'open' ? '**playable**' : p.state} | ${p.settle || ''} |`).join('\n')}

## Pace

Not known yet. The first two were built in one long day, with their foundations. The third reused most of them, and its first version took under an hour. A first version is not a finished one,
and a camp is the easiest thing to build after a camp. A city will be the real test. The next will be timed too. Until then there is no forecast, only targets: 31 December 2027 needs about two a month from February to November.

| Experience | Started | Playable | New assets | Reused | Defects found | Waiting for people |
|---|---|---|---|---|---|---|
| The Tabernacle, Episode One | 30 Dec 2026 | 30 Dec 2026 | Most | Little | Listed in the handover | Theologian, historian, phone, headset |
| The Bread of the Morning, first version | 31 Dec 2026, 00:20 | 31 Dec 2026, about 01:00 | Tent, jar, field, 28 voice lines | People, land, sky, sound, voices, evidence cards, consequence rules (written the evening before) | 6 before first use, all fixed | The same |
`;
const file = path.join(root, 'docs/PRODUCTION_DASHBOARD.md');
if (process.argv.includes('--check')) { if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== text) { console.error('The dashboard is out of date. Run: npm run status'); process.exit(1); } console.log('The dashboard matches the code'); } else { fs.writeFileSync(file, text); console.log('Written'); }
