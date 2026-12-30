import { expect, Page, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'fs';
import path from 'path';

const emulator = path.join(path.dirname(require.resolve('iwer/package.json')), 'build/iwer.min.js');
const ready = async (page: Page) => {
  await page.goto('/holy-land/tabernacle');
  await expect(page.locator('[data-status=ready]')).toBeVisible({ timeout: 150000 });
};
const where = (page: Page) => page.evaluate(() => (window as any).__churchos.position());

test('direct links work and the security policy breaks nothing', async ({ page }) => {
  const problems: string[] = [];
  page.on('console', m => { if (m.type() === 'error') problems.push(m.text()); });
  page.on('pageerror', e => problems.push(e.message));
  for (const url of ['/', '/bible', '/episodes/enough/read', '/learn/enough', '/holy-land', '/learn/tabernacle', '/learn/tabernacle/priesthood', '/learn/tabernacle/sacrifices', '/learn/tabernacle/atonement', '/learn/tabernacle/hebrews', '/learn/review', '/learn/memory', '/dashboard', '/sign-in']) {
    await page.goto(url);
    await expect(page.locator('h1').first()).toBeVisible();
  }
  await ready(page);
  expect(problems).toEqual([]);
});

test('visitor can walk the whole route, ask the guide, and is stopped by walls', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await ready(page);
  for (const name of ['The altar of burnt offering', 'The bronze basin', 'The lampstand', 'The table of the bread of the presence', 'The altar of incense', 'Beyond the veil: the ark']) {
    await page.getByRole('button', { name: 'Next stop', exact: true }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(name);
  }
  expect((await where(page)).x).toBeCloseTo(-31, 1);
  await page.getByRole('application').focus();
  await page.keyboard.down('ArrowUp'); await page.waitForTimeout(6000); await page.keyboard.up('ArrowUp');
  expect((await where(page)).x).toBeGreaterThan(-40);
  await page.getByRole('tab', { name: 'Ask the guide' }).click();
  await page.getByRole('button', { name: 'Who made all this?' }).click();
  await expect(page.getByText('I have called by name Bezalel').first()).toBeVisible();
  // The floor plan is navigation too
  await page.getByRole('button', { name: 'The gate' }).click();
  await expect(page.getByText('Stop 1 of 7')).toBeVisible();
  await expect.poll(async () => (await where(page)).x).toBeCloseTo(64, 0);
});

test('phone layout has no sideways scrolling and the menu opens', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const url of ['/', '/learn/tabernacle', '/holy-land/tabernacle']) {
    await page.goto(url); await page.waitForTimeout(500);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
  await page.goto('/');
  await page.getByRole('button', { name: 'Open menu' }).click();
  await expect(page.getByRole('link', { name: 'Memorise' })).toBeVisible();
});

test('memory review is remembered after a reload', async ({ page }) => {
  await page.goto('/learn/memory');
  for (const b of ['Hide some of it', 'Hide all of it', 'Check', 'Word for word']) await page.getByRole('button', { name: b }).click();
  await page.reload();
  await expect(page.getByText('Tomorrow')).toBeVisible();
});

// EMULATED headset (Meta's IWER). This proves the code path, not any real device.
test('VR session starts, a controller moves the visitor, and it ends cleanly', async ({ page }) => {
  await page.addInitScript({ content: `${fs.readFileSync(emulator, 'utf8')};window.__xr=new IWER.XRDevice(IWER.metaQuest3);window.__xr.installRuntime({forceInstall:true});` });
  await ready(page);
  await page.getByRole('button', { name: 'Enter VR' }).click();
  await page.waitForTimeout(3000);
  const before = await where(page);
  await page.evaluate(async () => {
    const c = (window as any).__xr.controllers.right;
    c.position.set(0.2, 1.4, -0.2); c.quaternion.set(-0.2164, 0, 0, 0.9763);
    await new Promise(r => setTimeout(r, 1500)); c.updateButtonValue('trigger', 1);
    await new Promise(r => setTimeout(r, 1500)); c.updateButtonValue('trigger', 0);
  });
  await page.waitForTimeout(2000);
  const after = await where(page);
  expect(Math.hypot(after.x - before.x, after.z - before.z)).toBeGreaterThan(1);
  await page.evaluate(() => (window as any).__xr.activeSession.end());
  await page.waitForTimeout(1500);
  await expect(page.getByRole('button', { name: 'Next stop', exact: true })).toBeEnabled();
});

test('AR session starts, hides the desert, and gives it back when it ends', async ({ page }) => {
  await page.addInitScript({ content: `${fs.readFileSync(emulator, 'utf8')};window.__xr=new IWER.XRDevice(IWER.metaQuest3);window.__xr.installRuntime({forceInstall:true});` });
  await ready(page);
  await page.getByRole('button', { name: 'Place in your room (AR)' }).click();
  await expect(page.getByText('Move slowly over a table or floor')).toBeVisible();
  await page.waitForTimeout(2000);
  // Nothing is drawn until a surface is chosen
  expect((await page.evaluate(() => (window as any).__churchos.stats())).triangles).toBeLessThan(5000);
  await page.addStyleTag({ content: '[data-webxr_runtime]{pointer-events:none}' }); // the emulator lays its own canvas over the page; a phone does not
  const size = () => page.evaluate(() => (window as any).__churchos.arScaleNow());
  for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Smaller' }).click();
  expect(await size()).toBeLessThan(0.02); await page.getByRole('button', { name: 'Full size' }).click(); expect(await size()).toBe(1);
  await page.getByRole('button', { name: 'Smaller' }).click(); await page.getByRole('button', { name: 'Full size' }).click(); expect(await size()).toBe(1);
  await page.getByRole('button', { name: 'Table size' }).click(); expect(await size()).toBe(0.02);
  await page.evaluate(() => (window as any).__xr.activeSession.end());
  await expect(page.getByText('Move slowly over a table or floor')).toBeHidden();
  await page.waitForTimeout(3000);
  expect((await page.evaluate(() => (window as any).__churchos.stats())).triangles).toBeGreaterThan(20000);
  expect(await page.evaluate(() => (window as any).__churchos.roofVisible())).toBe(true); await expect(page.getByRole('button', { name: 'Next stop', exact: true })).toBeEnabled();
  await page.getByRole('button', { name: 'Place in your room (AR)' }).click(); await expect(page.getByRole('button', { name: 'Full size' })).toBeVisible(); expect(await size()).toBe(0.02); // a second visit starts afresh
  await page.evaluate(() => (window as any).__xr.activeSession.end()); await expect(page.getByRole('button', { name: 'Next stop', exact: true })).toBeEnabled();
});

test('the iPhone AR model is a valid USDZ package', async ({ page }) => {
  await ready(page);
  const head = await page.evaluate(async () => {
    const blob: Blob = await (window as any).__churchos.exportForPhone();
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const names = new TextDecoder('latin1').decode(bytes);
    return { size: bytes.length, magic: names.slice(0, 2), model: names.includes('model.usda'), meshes: (names.match(/def Xform/g) || []).length };
  });
  expect(head.magic).toBe('PK'); expect(head.model).toBe(true); expect(head.meshes).toBeGreaterThan(60);
  expect(head.size).toBeLessThan(25e6);
  console.log('USDZ', head);
});

test('presentation mode works from the keyboard or a clicker', async ({ page }) => {
  await ready(page);
  await page.getByRole('button', { name: 'Present to a room' }).click();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('figcaption')).toContainText('Exodus 27:13-16');
  await page.keyboard.press('PageDown'); await expect(page.locator('figcaption')).toContainText('Exodus 27:18');
  await page.keyboard.press('PageDown'); await expect(page.getByRole('heading', { name: 'The altar of burnt offering' })).toBeVisible();
  await page.keyboard.press('b'); await expect(page.getByRole('heading', { name: 'The altar of burnt offering' })).toBeHidden();
  await page.keyboard.press('b'); await page.getByRole('button', { name: 'Forward' }).click(); await expect(page.locator('figcaption')).toContainText('Exodus 27:1-2'); // the same by touch
  await page.getByRole('button', { name: 'Text size 1 of 3' }).click(); await expect(page.getByRole('button', { name: 'Text size 2 of 3' })).toBeVisible();
  await page.getByRole('button', { name: 'Stop presenting' }).click();
  await expect(page.getByRole('tab', { name: 'Read' })).toBeVisible();
});

test('a missed question comes back first after a reload', async ({ page }) => {
  await page.goto('/learn/tabernacle/hebrews');
  await page.getByRole('button', { name: 'He went back to the temple' }).click();
  await expect(page.getByText('Not quite.')).toBeVisible();
  await page.goto('/learn/review');
  await expect(page.locator('legend').first()).toContainText('What does Hebrews 10:12 say');
});

test('when 3D cannot start, every stop is still readable', async ({ page }) => {
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
  await page.goto('/holy-land/tabernacle');
  await expect(page.getByRole('heading', { name: 'The 3D scene could not open here' })).toBeVisible({ timeout: 60000 });
  await expect(page.getByText('3D graphics turned off')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Beyond the veil: the ark' })).toBeVisible();
  await expect(page.getByText('Peace to you. I am a helper')).toBeVisible(); expect(await page.getByText('Stated in Exodus').count()).toBeGreaterThan(6);
  await page.getByRole('button', { name: 'Present to a room' }).click(); await page.keyboard.press('ArrowRight'); await expect(page.locator('figcaption')).toContainText('Exodus 27:13-16'); await page.keyboard.press('Escape');
  await page.goto('/episodes/enough'); await expect(page.getByRole('heading', { name: 'The 3D world could not open' })).toBeVisible({ timeout: 60000 });
  await page.getByRole('link', { name: 'Read the episode' }).click(); await expect(page.getByText("We've been asked to stop collecting")).toBeVisible();
});

test('the guide is there, whether or not the host unzips his file', async ({ page }) => {
  const missing: string[] = []; page.on('console', m => { if (m.text().includes('guide could not')) missing.push(m.text()); });
  await ready(page);
  const file = require('zlib').gunzipSync(fs.readFileSync(path.join(__dirname, '../build/models/guide.glb.gz')));
  await page.route('**/guide.glb.gz', r => r.fulfill({ body: file, contentType: 'application/octet-stream' }));
  await ready(page); expect(missing).toEqual([]);
});

// Automated rules catch only part of accessibility. They do not replace testing with people.
test('no automated accessibility failures', async ({ page }) => {
  const check = async (where: string) => {
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(violations.map(v => `${where}: ${v.id} ${v.nodes[0].html.slice(0, 120)}`)).toEqual([]);
  };
  for (const url of ['/', '/bible', '/episodes/enough/read', '/learn/enough', '/holy-land', '/learn/tabernacle', '/learn/tabernacle/atonement', '/learn/review', '/learn/memory', '/sign-in', '/dashboard']) {
    await page.goto(url); await expect(page.locator('h1').first()).toBeVisible(); await check(url);
  }
  await ready(page); await check('scene');
});

test('the Tabernacle guide walks to each stop and never jumps', async ({ page }) => {
  await ready(page); const at = () => page.evaluate(() => (window as any).__churchos.guideAt() as [number, number]);
  let last = await at(), far = 0, biggest = 0; await page.getByRole('button', { name: 'Next stop', exact: true }).click();
  for (let i = 0; i < 40; i++) { await page.waitForTimeout(400); const now = await at(), d = Math.hypot(now[0] - last[0], now[1] - last[1]); biggest = Math.max(biggest, d); far += d; last = now; }
  expect(far).toBeGreaterThan(1); expect(biggest).toBeLessThan(2.5);
});
