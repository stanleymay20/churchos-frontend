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

**Production order** follows all ${sizes.length.toLocaleString("en-US")} chapters from Genesis 1:1 to Revelation 22:21. Genesis 1 is the active draft. The seventh day opens Genesis 2. The table counts featured places separately from chapters.

| Featured experiences | |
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
| Genesis 1 narration cues | ${JSON.parse(read('src/creation/cues.json')).starts.length} |
| Books in the reader | ${books.length} |
| Chapters with reading, local voice support and presentation | ${sizes.length} |
| Chapters with shared 3D reading, exploration, passage questions, study and application | ${sizes.length} |
| Books with a discussion question | ${Object.keys(load("src/bible/encounter.ts").questions).length} |
| Main-text verses | ${sizes.reduce((a,b)=>a+b,0)-notes-1} |
| Publisher variants | ${notes} plus the alternate numbering of Romans 16:25–27 |
| Unit tests | ${count('src', '.test.ts') + count('src', '.test.tsx')} |
| Browser tests | ${count('e2e', '.spec.ts')} |
| Checked lesson verses | ${Object.keys(JSON.parse(read('src/data/scripture.web.json')).verses).length} (World English Bible) |
| Spoken lines in the workshop | ${JSON.parse(read('src/data/story.morning.json')).length} |
| Story events | ${sinai.length} |
| Objects with evidence | ${evidence.length} |
| Recorded instructions | ${commands.length}: ${commands.filter(c => c.simulation === 'playable').length} playable, ${commands.filter(c => c.simulation === 'rules tested').length} with tested rules and no scene yet |

| Period | Experience | Passage | State | Settle first |
|---|---|---|---|---|
${places.map(p => `| ${p.period} | ${p.title} | ${p.passage} | ${p.state === 'open' ? '**playable**' : p.state} | ${p.settle || ''} |`).join('\n')}

## Pace

There is no verified completion forecast for 1,189 authored chapters. Track production and review separately from access to the text.

| Experience | Started | Playable | New assets | Reused | Defects found | Waiting for people |
|---|---|---|---|---|---|---|
| In the beginning, draft | 1 Jan 2027 | 1 Jan 2027 | Coast, sky, plants, people, animals and narration | Chapter controls | See chapter coverage | Review, phone, headset |
| The Tabernacle, prototype | 30 Dec 2026 | 30 Dec 2026 | Most | Little | Listed in the handover | Theologian, historian, phone, headset |
| The Bread of the Morning, first version | 31 Dec 2026, 00:20 | 31 Dec 2026, about 01:00 | Tent, jar, field, 28 voice lines | People, land, sky, sound, voices, evidence cards, consequence rules (written the evening before) | 6 before first use, all fixed | The same |
`;
const file = path.join(root, 'docs/PRODUCTION_DASHBOARD.md');
if (process.argv.includes('--check')) { if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== text) { console.error('The dashboard is out of date. Run: npm run status'); process.exit(1); } console.log('The dashboard matches the code'); } else { fs.writeFileSync(file, text); console.log('Written'); }
