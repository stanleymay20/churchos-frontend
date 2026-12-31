import { test, expect } from '@playwright/test';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
test('on a phone the speech sample plays, a walk stops and an answer can be ended', async ({ page }) => {
  // Step the existing scene clock so software WebGL speed does not set the
  // dialogue timing. Real browser playback still uses the media clock.
  await page.addInitScript(() => {
    let game: any;
    Object.defineProperty(window, '__manna', { configurable: true, get: () => game, set: v => { game = v; game?.manual(true); } });
    const proto = HTMLMediaElement.prototype, play = proto.play;
    (window as any).played = [];
    proto.play = function () {
      return play.call(this).then(() => { (window as any).played.push(this.currentSrc); });
    };
  });
  await page.goto('/episodes/manna');
  const control = (name: string) => page.getByRole('button', { name, exact: true });
  await expect(control('Test sound')).toBeVisible({timeout: 180000});
  await control('Test sound').tap();
  await expect(page.getByText(/The clip finished/)).toBeVisible();
  await control('Enter').tap();
  await page.evaluate(() => {
    const m = (window as any).__manna;
    for (let i=0; i<70; i++) m.sim(0.05);
  });
  await expect(page.getByText(/You are awake/)).toBeVisible();
  await expect.poll(() => page.evaluate(() => (window as any).played.length)).toBeGreaterThanOrEqual(2);
  await control('End talk').tap();
  await expect(page.getByText(/You are awake/)).toHaveCount(0);
  await page.evaluate(() => {
    const m = (window as any).__manna;
    m.manual(true); m.put(0, 9); m.look(Math.PI, -0.15); m.sim(0.02);
  });
  const tick = () => page.evaluate(() => {
    const m = (window as any).__manna;
    for (let i=0; i<10; i++) m.sim(0.05);
    return m.state().visitor.z;
  });
  await page.touchscreen.tap(195,460);
  expect(await tick()).toBeGreaterThan(9);
  await control('Stop').tap();
  const stopped = await tick();
  await control('Pause').tap();
  await page.getByText('Continue', { exact: true }).tap();
  expect(await tick()).toBe(stopped);
  const pad = control('Drag to walk, release to stop');
  const box = (await pad.boundingBox())!;
  await page.mouse.move(box.x + 40, box.y + 40);
  await page.mouse.down();
  await page.mouse.move(box.x + 40, box.y + 10);
  expect(await tick()).toBeGreaterThan(stopped);
  await page.mouse.up();
  const released = await tick();
  expect(await tick()).toBe(released);
});

test('the workshop reports blocked playback and lets a visitor retry directly', async ({ page }) => {
  await page.addInitScript(() => {
    let game: any;
    Object.defineProperty(window, '__story', { configurable: true, get: () => game, set: v => { game = v; game?.manual(true); } });
    const proto = HTMLMediaElement.prototype, play = proto.play;
    proto.play = function () {
      proto.play = play;
      return Promise.reject(new DOMException('Gesture required', 'NotAllowedError'));
    };
  });
  await page.goto('/episodes/enough');
  const control = (name: string) => page.getByRole('button', { name, exact: true });
  await expect(control('Test sound')).toBeVisible({timeout: 180000});
  await control('Test sound').tap();
  await expect(page.getByText(/could not start/)).toBeVisible();
  await control('Retry sound').tap();
  await expect(page.getByText(/The clip finished/)).toBeVisible();
  await control('Enter without sound').tap();
  await expect(control('Turn sound on')).toBeVisible();
});

test('a neighbour outside the main cast responds, answers and lets the visitor leave', async ({ page }) => {
  await page.addInitScript(() => {
    let game: any;
    Object.defineProperty(window, '__manna', { configurable: true, get: () => game, set: v => { game = v; game?.manual(true); } });
  });
  await page.goto('/episodes/manna');
  const control = (name: string) => page.getByRole('button', { name, exact: true });
  await expect(control('Enter without sound')).toBeVisible({timeout: 180000});
  await control('Enter without sound').tap();
  await page.evaluate(() => {
    const m = (window as any).__manna;
    m.put(-9, 8.5); m.look(Math.PI, -0.18); m.step(0.01);
  });
  await page.touchscreen.tap(195,425);
  await control('What are you looking for?').tap();
  await expect(page.getByText(/The little flakes/)).toBeVisible();
  await control('End talk').tap();
  await expect(page.getByText(/The little flakes/)).toHaveCount(0);
});

test('each gatherer reaches the sand, deposits food in a bowl and brings it home', async ({ page }) => {
  await page.addInitScript(() => {
    let game: any;
    Object.defineProperty(window, '__manna', { configurable: true, get: () => game, set: v => { game = v; game?.manual(true); } });
  });
  await page.goto('/episodes/manna');
  await page.getByRole('button', { name: 'Enter without sound' }).tap({ timeout: 180000 });
  const result = await page.evaluate(async () => {
    const m = (window as any).__manna;
    const tracks = m.state().harvest.map(() => ({ low: 2, deposits: 0, missing: false, last: 0, carried: false }));
    for (let frame = 0; frame < 2400; frame++) {
      m.sim(0.05);
      await Promise.resolve();
      m.state().harvest.forEach((b: any, i: number) => {
        const a = tracks[i];
        if (!b.parked && (!b.visible || b.grip > 0.02)) a.missing = true;
        if (b.phase >= 0.38 && b.phase <= 0.45) a.low = Math.min(a.low, b.height);
        if (a.last < 0.8 && b.phase >= 0.8 && b.over < 0.155 && b.clearance > 0) a.deposits++;
        if (b.visible && b.returning && b.fill === 1) a.carried = true;
        a.last = b.phase;
      });
    }
    const { harvest, actions, scoops } = m.state();
    return { tracks, harvest, actions, scoops };
  });
  expect(result.tracks.length).toBeGreaterThanOrEqual(6);
  for (const [i, a] of result.tracks.entries()) {
    expect(a.missing).toBe(false);
    expect(a.low).toBeGreaterThan(-0.02);
    expect(a.low).toBeLessThan(0.07);
    expect(a.deposits).toBeGreaterThanOrEqual(2);
    expect(a.deposits).toBeLessThanOrEqual(5);
    expect(a.carried).toBe(true);
    expect(result.harvest[i].parked).toBe(true);
  }
  expect(new Set(result.tracks.map((a: any) => a.deposits)).size).toBeGreaterThan(1);
  expect(result.actions).toEqual([]);
  expect(result.scoops).toBe(0);
});
