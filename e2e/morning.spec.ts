import AxeBuilder from '@axe-core/playwright';
import { expect, Page, test } from '@playwright/test';
import fs from 'fs';
import path from 'path';

/* The scene is moved on by fixed steps, so these tests do not depend on how fast this machine draws. */
const enter = async (page: Page, sound = false, query = 'seed=1') => {
  await page.goto(`/episodes/enough?${query}`); await expect(page.locator('[data-status=ready]')).toBeVisible({ timeout: 200000 });
  await page.getByRole('button', { name: sound ? 'Enter' : 'Enter without sound', exact: true }).click(); await page.evaluate(() => (window as any).__story.manual(true));
};
const run = async (page: Page, seconds: number) => { for (let left = seconds; left > 0; left -= 1) await page.evaluate(async () => { for (let i = 0; i < 20; i++) { (window as any).__story.sim(0.05); await Promise.resolve(); } }); await page.evaluate(() => (window as any).__story.step(0.02)); };
const state = (page: Page) => page.evaluate(() => (window as any).__story.state());
const log = (page: Page): Promise<string[]> => page.evaluate(() => (window as any).__story.log().map((x: any) => x.what));
const stand = (page: Page, who: string) => page.evaluate(n => { const s = (window as any).__story, p = s.state().people[n]; const x = p.x + 1.6, z = p.z + 0.4; s.put(x, z); s.look(Math.atan2(-(p.x - x), -(p.z - z)), 0); }, who);
const colours = (page: Page) => page.evaluate(async () => { const s = (window as any).__story; s.step(0.01); const c = document.querySelector('canvas')!, o = document.createElement('canvas'); o.width = 64; o.height = 36; const x = o.getContext('2d')!; x.drawImage(c, 0, 0, 64, 36); const d = x.getImageData(0, 0, 64, 36).data, seen = new Set<number>(); for (let i = 0; i < d.length; i += 4) seen.add((d[i] >> 4) * 256 + (d[i + 1] >> 4) * 16 + (d[i + 2] >> 4)); return seen.size; });

test('the world is really drawn, and carries on for two minutes with nobody touching it', async ({ page }) => {
  const problems: string[] = []; page.on('console', m => { if (m.type() === 'error') problems.push(m.text()); }); page.on('pageerror', e => problems.push(e.message));
  await enter(page); expect(await colours(page)).toBeGreaterThan(40);
  const before = await state(page), acts: Record<string, Set<string>> = { guide: new Set(), weaver: new Set(), smith: new Set(), elder: new Set() }; let walked = 0, last = before.people;
  for (let i = 0; i < 60; i++) { await run(page, 2); const p = (await state(page)).people; Object.keys(acts).forEach(n => { acts[n].add(p[n].act); walked += Math.hypot(p[n].x - last[n].x, p[n].z - last[n].z); }); last = p; }
  const after = await state(page), did = await log(page);
  expect([after.visitor.x, after.visitor.z]).toEqual([before.visitor.x, before.visitor.z]); expect(walked).toBeGreaterThan(40);
  expect(acts.weaver.has('spin') && acts.weaver.has('cloth')).toBe(true); expect(acts.smith.has('hammer')).toBe(true); expect(acts.elder.has('carry')).toBe(true); expect(did).toContain('guide puts down coil1'); expect(did).toContain('guide feeds the fire');
  // They speak to each other, and things happen that nobody asked for
  expect(did.filter(x => x.startsWith('says')).length).toBeGreaterThan(6); expect(did).toContain('the goat is chased off by the weaver'); expect(did).toContain('says herald: cry');
  expect(problems).toEqual([]);
});
test('the whole story, starting with the craftswoman, with the sound off', async ({ page }) => {
  await enter(page); await run(page, 1); await stand(page, 'weaver'); await run(page, 6); expect((await state(page)).memory.met).toContain('weaver');
  await page.evaluate(() => { const s = (window as any).__story; s.put(3.4, 3.2); s.look(1.0, -0.5); }); await run(page, 1);
  await page.getByRole('button', { name: 'Pick up: Scarlet thread' }).click(); await run(page, 7); expect((await state(page)).things.find((t: any) => t.id === 'scarlet').holder).toBe('visitor'); expect(Math.max(...(await state(page)).hands)).toBeLessThan(0.3); // held, not floating
  await stand(page, 'weaver'); await run(page, 1); await page.getByRole('button', { name: 'Offer it' }).click(); await run(page, 2);
  await expect(page.locator('[aria-live=polite]').getByText("We've been asked to stop collecting.")).toBeVisible(); expect((await state(page)).things.filter((t: any) => t.id === 'scarlet')).toHaveLength(1); expect((await state(page)).things.find((t: any) => t.id === 'scarlet').holder).toBe('visitor');
  await run(page, 10); await page.evaluate(() => { const s = (window as any).__story; s.put(-3.4, -1.6); s.look(1.05, -0.2); }); await run(page, 30);
  const s = await state(page); expect(s.uncovered).toBe(true); expect(s.memory.seenStore).toBe(true); expect(s.memory.said).toContain('explain');
  await page.getByRole('button', { name: 'Put it down' }).click(); await page.evaluate(() => (window as any).__story.ask('building')); const go = page.getByRole('button', { name: 'See the finished work' }); for (let i = 0; i < 30 && !(await go.isVisible()); i++) await run(page, 1); await expect(go).toBeVisible(); // he has to finish speaking first
  await go.click(); await expect(page.getByText('Later, when the work was completed')).toBeVisible(); await run(page, 1.5); await expect.poll(async () => (await state(page)).place).toBe('sanctuary'); await expect(page.getByText('Later, when the work was completed')).toBeVisible(); await run(page, 4); await expect(page.getByText('Later, when the work was completed')).toBeHidden(); // the card stays long enough to read
  await run(page, 9); expect(await colours(page)).toBeGreaterThan(40); expect((await log(page)).some(x => x === 'says guide: months')).toBe(true); for (let i = 0; i < 40 && !(await page.getByRole('button', { name: 'How do we know?', exact: true }).isVisible()); i++) await run(page, 1); await page.getByRole('button', { name: 'How do we know?', exact: true }).click(); await expect(page.getByRole('region', { name: 'Evidence: The gate of the court' }).getByText('Nor does it say whose thread was used')).toBeVisible(); await page.getByRole('button', { name: 'Close the evidence' }).click(); expect((await state(page)).people.weaver.visible).toBe(false);
  await page.getByRole('button', { name: 'Menu' }).click(); await page.getByRole('button', { name: 'Scripture', exact: true }).click(); await expect(page.getByText('Exodus 36:3-7, World English Bible')).toBeVisible();
});
test('evidence beside the object, asking again never works, and she shows how thread is made', async ({ page }) => {
  await enter(page); await page.evaluate(() => { const s = (window as any).__story; s.put(3.4, 3.2); s.look(1.0, -0.5); }); await run(page, 1); await page.getByRole('button', { name: 'Pick up: Scarlet thread' }).click(); await run(page, 1);
  await page.getByRole('button', { name: 'How do we know?', exact: true }).first().click(); const card = page.getByRole('region', { name: 'Evidence: Scarlet thread' }); await expect(card.getByText('Compared with finds elsewhere').first()).toBeVisible(); await expect(card.getByText('Our own choice')).toBeVisible();
  await page.getByRole('button', { name: 'Close the evidence' }).click(); await expect(card).toHaveCount(0);
  await stand(page, 'weaver'); await page.evaluate(() => (window as any).__story.ask('explain')); await run(page, 20);
  for (let k = 0; k < 3; k++) { await page.evaluate(() => (window as any).__story.offer()); await run(page, 14); }
  const did = await log(page); expect(did.some(x => /says weaver: (decline|still)/.test(x))).toBe(true); expect(did.some(x => /gift/.test(x))).toBe(false); expect((await state(page)).things.find((t: any) => t.id === 'scarlet').holder).toBe('visitor');
  await stand(page, 'weaver'); await page.evaluate(() => (window as any).__story.ask('show')); for (let i = 0; i < 12 && (await state(page)).voice !== 'show'; i++) await run(page, 1); expect((await state(page)).voice).toBe('show');
});
test('the opening raises a question, does not answer it, and the answer can be found alone', async ({ page }) => {
  await enter(page); await run(page, 11); let s = await state(page); expect(s.events.refused).toBe('ANTICIPATION'); expect(['another', 'e_new']).toContain(s.voice); expect(s.visitor.yaw).toBeCloseTo(Math.PI / 2); // the camera is left alone
  const wonder = async () => { await page.getByRole('button', { name: 'Menu' }).click(); await page.getByRole('button', { name: 'What you may be wondering' }).click(); };
  await wonder(); await expect(page.getByText('Why would anyone refuse a good gift?')).toBeVisible(); await expect(page.getByText('The people had brought much more')).toHaveCount(0); await page.getByRole('button', { name: 'Back to the camp' }).click();
  await page.evaluate(() => { const s = (window as any).__story; s.put(-3.8, -1.0); s.look(1.1, -0.2); }); for (let i = 0; i < 40 && (await state(page)).events.refused !== 'RESOLUTION'; i++) await run(page, 1);
  s = await state(page); expect(s.events.refused).toBe('RESOLUTION'); expect(s.memory.seenStore).toBe(true); await wonder(); await expect(page.getByText('The people had brought much more')).toBeVisible();
});
test('the same seed plays the same morning; the plain opening is still there; standing in the way does not stop the helper', async ({ page }) => {
  await enter(page); await run(page, 45); const first = await log(page); await enter(page); await run(page, 45); expect(await log(page)).toEqual(first);
  await page.evaluate(() => { const s = (window as any).__story, g = s.state().people.guide; s.put(g.x - 1.1, g.z); }); for (let i = 0; i < 60 && !(await log(page)).includes('guide puts down coil1'); i++) await run(page, 1); expect(await log(page)).toContain('guide puts down coil1');
  await enter(page, false, 'seed=1&opening=a'); await run(page, 12); expect((await state(page)).opening).toBe('a'); expect(await log(page)).toContain('says guide: intro'); expect(await log(page)).not.toContain('says weaver: another');
});
test('finding the store alone first, interrupting, leaving and coming back', async ({ page }) => {
  await enter(page); await page.evaluate(() => { const s = (window as any).__story; s.put(-3.8, -1.0); s.look(1.1, -0.2); }); await run(page, 26);
  let did = await log(page); expect(did).toContain('visitor finds the store'); expect(did).toContain('says guide: found');
  await stand(page, 'guide'); await run(page, 1); await page.evaluate(() => (window as any).__story.ask('q_leads')); for (let i = 0; i < 12 && (await state(page)).voice !== 'q_leads'; i++) await run(page, 1); expect((await state(page)).voice).toBe('q_leads'); await page.evaluate(() => (window as any).__story.ask('written')); await run(page, 1);
  did = await log(page); expect(did).toContain('interrupted q_leads'); expect((await state(page)).voice).not.toBe('q_leads');
  await stand(page, 'weaver'); await run(page, 12); await page.evaluate(() => (window as any).__story.put(26, 1)); await run(page, 30); await stand(page, 'weaver'); for (let i = 0; i < 32 && !(await log(page)).includes('says weaver: w_back'); i++) { if (i % 5 === 4) await stand(page, 'weaver'); await run(page, 1); } expect(await log(page), 'she may be walking, so the visitor goes to her').toContain('says weaver: w_back');
  await page.evaluate(() => (window as any).__story.replay()); await run(page, 1); const s = await state(page); expect(s.memory.met).toEqual([]); expect(s.things.every((t: any) => t.holder === null || t.holder === 'guide' || t.holder === 'elder')).toBe(true);
});
test('keyboard and touch both work, pause stops everything, and nothing needs the panels', async ({ page }) => {
  await enter(page); const at = async () => { const v = (await state(page)).visitor; return [v.x, v.z]; }, a = await at();
  await page.getByRole('application').focus(); await page.keyboard.down('KeyW'); await run(page, 2); await page.keyboard.up('KeyW'); const b = await at(); expect(Math.hypot(b[0] - a[0], b[1] - a[1])).toBeGreaterThan(2);
  const box = (await page.locator('canvas').boundingBox())!; await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.8); await run(page, 2); const c = await at(); expect(Math.hypot(c[0] - b[0], c[1] - b[1])).toBeGreaterThan(0.5);
  await page.getByRole('button', { name: 'Pause' }).click(); const t = (await state(page)).now; await run(page, 2); expect((await state(page)).now).toBe(t); await page.getByRole('button', { name: 'Continue' }).last().click(); await run(page, 1); expect((await state(page)).now).toBeGreaterThan(t);
  await page.keyboard.press('Escape'); await expect(page.getByRole('dialog')).toBeVisible(); await page.getByRole('button', { name: 'See yourself walking' }).click(); await page.keyboard.press('Escape'); await run(page, 1); expect(await colours(page)).toBeGreaterThan(40);
});
test('a phone held upright: nothing scrolls sideways and the controls fit', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 }); await enter(page); await run(page, 7); expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  for (const b of await page.getByRole('button').all()) if (await b.isVisible()) { const r = (await b.boundingBox())!; expect(r.width).toBeGreaterThanOrEqual(44); expect(r.height).toBeGreaterThanOrEqual(44); expect(r.x + r.width).toBeLessThanOrEqual(390); }
});
test('missing pieces: no recordings, and one person who fails to load', async ({ page }) => {
  await page.route('**/audio/morning/*.mp3', r => r.abort()); await page.route('**/models/elder.glb.gz', r => r.abort()); await enter(page, true); await run(page, 30); expect((await state(page)).memory.said).toEqual(expect.arrayContaining(['another', 'e_new', 'intro'])); // a simpler figure takes her place
});
test('a missing main character is reported, not hidden', async ({ page }) => { await page.route('**/models/weaver.glb.gz', r => r.fulfill({ status: 404 })); await page.goto('/episodes/enough?seed=1'); await expect(page.getByRole('heading', { name: 'The 3D world could not open' })).toBeVisible({ timeout: 120000 }); await expect(page.getByText('This is not the experience itself')).toBeVisible(); });
test('no automated accessibility failures in the episode', async ({ page }) => {
  const check = async () => { const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze(); expect(violations.map(v => `${v.id} ${v.nodes[0].html.slice(0, 140)}`)).toEqual([]); };
  await page.goto('/episodes/enough?seed=1'); await expect(page.locator('[data-status=ready]')).toBeVisible({ timeout: 200000 }); await check(); await page.getByRole('button', { name: 'Enter without sound' }).click(); await page.evaluate(() => (window as any).__story.manual(true)); await run(page, 7); await check(); await page.getByRole('button', { name: 'Menu' }).click(); await check(); await page.getByRole('button', { name: 'Reflect or pray' }).click(); await check();
});
// EMULATED headset. This proves the code path, not any real device.
test('VR and AR start, hold the right size, and give the world back', async ({ page }) => {
  await page.addInitScript({ content: `${fs.readFileSync(path.join(path.dirname(require.resolve('iwer/package.json')), 'build/iwer.min.js'), 'utf8')};window.__xr=new IWER.XRDevice(IWER.metaQuest3);window.__xr.installRuntime({forceInstall:true});` });
  await page.goto('/episodes/enough?seed=1'); await expect(page.locator('[data-status=ready]')).toBeVisible({ timeout: 200000 }); await page.getByRole('button', { name: 'Enter without sound' }).click();
  const menu = async (n: string) => { await page.getByRole('button', { name: 'Menu' }).click(); await page.getByRole('button', { name: n }).click(); }, end = () => page.evaluate(() => (window as any).__xr.activeSession.end());
  await menu('Enter VR'); await expect.poll(async () => (await state(page)).mode).toBe('vr'); await page.waitForTimeout(1500); await end(); await expect.poll(async () => (await state(page)).mode).toBe('none');
  await page.addStyleTag({ content: '[data-webxr_runtime]{pointer-events:none}' }); // the emulator lays its own canvas over the page; a phone does not
  await menu('Workshop on your table (AR)'); await expect.poll(async () => (await state(page)).mode).toBe('ar'); expect((await state(page)).scale).toBe(0.05); expect((await state(page)).landVisible).toBe(false);
  for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Smaller' }).click(); await page.getByRole('button', { name: 'Life size' }).click(); expect((await state(page)).scale).toBe(1);
  await end(); await expect.poll(async () => (await state(page)).mode).toBe('none'); const s = await state(page); expect([s.scale, s.landVisible, s.placeVisible]).toEqual([1, true, true]); await expect(page.getByRole('button', { name: 'Menu' })).toBeEnabled();
});

test('optional things to do: feed the fire, and chase off the goat', async ({ page }) => {
  await enter(page); await run(page, 34); await stand(page, 'smith'); await run(page, 9); if (!(await page.getByRole('button', { name: 'Can I help?' }).isVisible())) { await stand(page, 'smith'); await run(page, 9); }
  await page.getByRole('button', { name: 'Can I help?' }).click(); await run(page, 7);
  await page.evaluate(() => { const s = (window as any).__story, w = s.state().things.find((t: any) => t.id === 'wood').at; s.put(w[0] - 0.6, w[2] + 1.3); s.look(Math.atan2(-0.6, 1.3), -0.4); }); await run(page, 1);
  await page.getByRole('button', { name: 'Pick up: Firewood' }).click(); await stand(page, 'smith'); await run(page, 1);
  await page.getByRole('button', { name: 'Lay it on the fire' }).click(); await run(page, 6); let s = await state(page); expect(s.memory.fed).toBe(true); expect(s.memory.said).toContain('s_thanks'); expect(s.things.find((t: any) => t.id === 'wood').holder).toBeNull();
  await page.evaluate(() => (window as any).__story.put(9, 5.4)); for (let i = 0; i < 80 && s.goat.doing !== 'eating'; i++) { await run(page, 1); s = await state(page); }
  await page.evaluate(() => { const e = (window as any).__story, g = e.state().goat; e.put(g.x + 1.2, g.z + 0.6); }); for (let i = 0; i < 25 && !s.memory.said.includes('goatyou'); i++) { await run(page, 1); s = await state(page); } expect(s.memory.goat).toBe('visitor'); expect(s.memory.said).toContain('goatyou');
  await page.getByRole('button', { name: 'Menu' }).click(); await page.getByRole('button', { name: 'The people here' }).click(); await expect(page.getByText('None of them is in the Bible')).toBeVisible();
});
