import AxeBuilder from '@axe-core/playwright';
import { expect, Page, test } from '@playwright/test';
import fs from 'fs';
import path from 'path';

test.setTimeout(300000);
const enter = async (page: Page) => { await page.goto('/episodes/manna'); await expect(page.locator('[data-status=ready]')).toBeVisible({ timeout: 200000 }); await page.getByRole('button', { name: 'Enter without sound' }).click(); await page.evaluate(() => (window as any).__manna.manual(true)); };
const run = async (page: Page, seconds: number) => { for (let left = seconds; left > 0; left -= 1) await page.evaluate(async () => { for (let i = 0; i < 20; i++) { (window as any).__manna.sim(0.05); await Promise.resolve(); } }); await page.evaluate(() => (window as any).__manna.step(0.02)); };
const state = (page: Page) => page.evaluate(() => (window as any).__manna.state()), log = (page: Page): Promise<string[]> => page.evaluate(() => (window as any).__manna.log().map((x: any) => x.what));
const at = async (page: Page, x: number, z: number, yaw: number, pitch = -0.4) => { await page.evaluate(([a, b, c, d]) => { const m = (window as any).__manna; m.put(a, b); m.look(c, d); }, [x, z, yaw, pitch]); await run(page, 1); };
const press = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).first().click();
const menu = (page: Page) => page.locator('[data-status]').getByRole('button', { name: 'Menu' }).first().click();
const gather = async (page: Page, times: number) => { await at(page, 0, 8.5, Math.PI); for (let i = 0; i < times; i++) { const before = (await state(page)).scoops; await press(page, 'Gather'); await run(page, 1); expect((await state(page)).scoops).toBe(before + 1); } await at(page, -1.1, 3.9, 0); await press(page, 'Measure it'); await run(page, 1); };
const night = async (page: Page) => { await at(page, 1.2, 0.8, 0); await press(page, 'Sleep until morning'); await run(page, 6); };
const colours = (page: Page) => page.evaluate(async () => { const m = (window as any).__manna; m.step(0.01); const c = document.querySelector('canvas')!, o = document.createElement('canvas'); o.width = 64; o.height = 36; const x = o.getContext('2d')!; x.drawImage(c, 0, 0, 64, 36); const d = x.getImageData(0, 0, 64, 36).data, s = new Set<number>(); for (let i = 0; i < d.length; i += 4) s.add((d[i] >> 4) * 256 + (d[i + 1] >> 4) * 16 + (d[i + 2] >> 4)); return s.size; });

test('kept against the instruction, it is foul in the morning; the sixth day keeps; the Sabbath has none', async ({ page }) => {
  const problems: string[] = []; page.on('console', m => { if (m.type() === 'error') problems.push(m.text()); }); page.on('pageerror', e => problems.push(e.message));
  await enter(page); expect(await colours(page)).toBeGreaterThan(30);
  await at(page, 0, 8.5, Math.PI); expect(Math.max(...(await state(page)).hands)).toBeLessThan(0.3); await press(page, 'Gather'); await page.evaluate(() => { for (let i = 0; i < 13; i++) (window as any).__manna.sim(0.05); }); const low = await state(page); expect(low.stoop).toBeGreaterThan(0.7); expect(low.reach).toBeLessThan(0.25); await run(page, 2); expect((await state(page)).stoop).toBeLessThan(0.1); // both hands on the basket; one goes to the ground and comes back
  await gather(page, 4); expect((await state(page)).jar).toEqual([{ omers: 4, from: 5, state: 'good' }]);
  await press(page, 'Keep some for the morning'); const sure = page.getByRole('dialog', { name: 'Keep some for the morning?' }); await expect(sure).toBeVisible(); expect((await state(page)).actions).not.toContain('keepSome'); await sure.getByRole('button', { name: 'Keep some' }).click(); await run(page, 1);
  let s = await state(page); expect(s.jar[0].state).toBe('good'); await night(page); s = await state(page); expect(s.day).toBe(6); expect(s.jar[0].state).toBe('foul'); expect(s.opened).toBe(false); await expect(page.getByText('bred worms')).toHaveCount(0); // found out by looking, not by a message
  await at(page, -2, 3.2, 0, -0.7); await press(page, 'Open the jar'); await run(page, 3); expect(await log(page)).toContain('opens the jar: foul'); await press(page, 'Tip it out'); await gather(page, 2); s = await state(page); expect(s.jar).toEqual([{ omers: 8, from: 6, state: 'good' }]);
  await press(page, 'Bake, boil, and lay up the rest'); await run(page, 1); await night(page); s = await state(page); expect(s.day).toBe(7); expect(s.harvest.every((h: any) => !h.visible && !h.parked && !h.fill)).toBe(true); expect(s.grains).toBe(false); expect(s.jar[0].state).toBe('good');
  await at(page, 0, 8.5, Math.PI); await press(page, 'Search the ground'); await run(page, 2); expect((await state(page)).outcomes).toContain('none'); await at(page, -2, 3.2, 0, -0.7); await press(page, 'Open the jar'); await run(page, 1); await at(page, -1.1, 3.9, 0); await press(page, 'Eat together'); await run(page, 1); expect((await state(page)).done).toBe(true);
  await menu(page); await press(page, 'What has happened'); await expect(page.getByText('What was kept has bred worms')).toBeVisible(); await expect(page.getByText('(Exodus 16:19-20)')).toBeVisible(); await expect(page.getByText('It does not explain why food spoils')).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'Menu' }).click(); await press(page, 'Begin again, and choose differently'); await run(page, 1); s = await state(page); expect([s.day, s.actions.length, s.jar.length]).toEqual([5, 0, 0]); expect(problems).toEqual([]);
});
test('shared out, nothing spoils; waiting for the sun, the others feed you; people answer', async ({ page }) => {
  await enter(page); await gather(page, 2); await press(page, 'Share it all out'); await run(page, 1); await night(page); let s = await state(page); expect(s.jar).toEqual([]); expect(s.outcomes).not.toContain('foul'); expect(s.outcomes).toContain('again');
  await at(page, 2.6, 5.7, 0); await press(page, 'Sit by the fire until the sun is hot'); await run(page, 12); s = await state(page); expect(s.outcomes).toContain('melted'); expect(s.grains).toBe(false); await at(page, -1.1, 3.9, 0); await press(page, 'Eat what they gathered'); await run(page, 1); s = await state(page); expect(s.eaten).toBe(true); expect(s.jar[0]).toEqual({ omers: 4, from: 6, state: 'good' });
  await page.evaluate(() => (window as any).__manna.ask('q_why')); await run(page, 2); expect((await state(page)).voice).toBe('q_why');
});
test('two minutes of standing still: the family and their neighbours carry on', async ({ page }) => {
  await enter(page); await at(page, 0.2, 5.2, 0.4, -0.05); let walked = 0, last = (await state(page)).people; const before = (await state(page)).actions.length;
  for (let i = 0; i < 40; i++) { await run(page, 3); const p = (await state(page)).people; Object.keys(p).forEach(n => { walked += Math.hypot(p[n].x - last[n].x, p[n].z - last[n].z); }); last = p; }
  expect(walked).toBeGreaterThan(15); const s = await state(page); expect(s.actions.length).toBe(before); expect(s.hour).toBe('early'); // the sun waits for the visitor
});
test('keyboard walking, a phone held upright, and no accessibility failures', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 }); await enter(page); const a = (await state(page)).visitor; await page.getByRole('application').focus(); await page.keyboard.down('KeyW'); await run(page, 2); await page.keyboard.up('KeyW'); const b = (await state(page)).visitor; expect(Math.hypot(b.x - a.x, b.z - a.z)).toBeGreaterThan(1.5);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true); const check = async () => expect((await new AxeBuilder({ page }).analyze()).violations.map(v => v.id)).toEqual([]);
  await gather(page, 1); await check(); await menu(page); await check(); await press(page, 'What has happened'); await check(); await page.goto('/episodes/manna/read'); await press(page, 'Keep some'); await expect(page.getByText('Worms. You are not the only one.')).toBeVisible(); await check();
});
test('in a headset emulator: signs to point at, a serious choice asked twice, and a way back', async ({ page }) => {
  await page.addInitScript({ content: `${fs.readFileSync(path.join(path.dirname(require.resolve('iwer/package.json')), 'build/iwer.min.js'), 'utf8')};window.__xr=new IWER.XRDevice(IWER.metaQuest3);window.__xr.installRuntime({forceInstall:true});` });
  await enter(page); await gather(page, 2); await page.evaluate(() => (window as any).__manna.manual(false)); await menu(page); await press(page, 'Enter VR'); await expect.poll(async () => (await state(page)).mode).toBe('vr'); await expect.poll(async () => (await state(page)).signs).toContain('keep');
  await page.evaluate(() => (window as any).__manna.press('keep')); expect((await state(page)).actions).not.toContain('keepSome'); await page.evaluate(() => (window as any).__manna.press('keep')); expect((await state(page)).actions).toContain('keepSome');
  await page.evaluate(() => (window as any).__xr.activeSession.end()); await expect.poll(async () => (await state(page)).mode).toBe('none'); expect((await state(page)).signs).toEqual([]);
});
