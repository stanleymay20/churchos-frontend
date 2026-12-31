import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
test('watch a chapter, pause, seek to the ending and replay without starting a visit', async ({ page }) => {
  await page.goto('/bible');
  await page.getByRole('link', {name: /Watch as a movie/}).tap();
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  await expect(button('Play film')).toBeEnabled({ timeout: 180000 });
  await button('Read Exodus 16').tap();
  await expect(page.locator('dialog sup')).toHaveCount(36);
  await button('Close chapter').tap();
  await button('Play film').tap();
  const audio = page.locator('audio');
  await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => a.currentTime)).toBeGreaterThan(0.1);
  await page.keyboard.press('Escape');
  await expect(button('Resume film')).toBeVisible();
  expect(await audio.evaluate((a: HTMLAudioElement) => a.paused)).toBe(true);
  await page.getByRole('slider').fill('84.3');
  await expect(page.getByText('What is that smell?', {exact:false})).toBeVisible();
  await button('Back 10 seconds').tap();
  await expect(page.getByRole('slider')).toHaveValue('74.3');
  await page.getByRole('slider').fill('157.7');
  await button('Resume film').tap();
  await expect(button('Watch again')).toBeVisible({timeout:60000});
  expect(await page.evaluate(() => (window as any).__manna)).toBeUndefined();
  await button('Watch again').tap();
  await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => a.currentTime)).toBeLessThan(150);
});
test('a failed soundtrack still allows a captioned film', async ({ page }) => {
  await page.route('**/audio/manna-film.mp3', r => r.abort());
  await page.goto('/episodes/manna/watch');
  await expect(page.getByRole('button', { name: 'Play film' })).toBeEnabled({timeout:180000});
  await page.getByRole('button', { name: 'Play film' }).tap();
  await page.getByRole('button', { name: 'Continue with captions' }).tap({timeout:60000});
  await expect(page.getByText(/Between Elim and Sinai/)).toBeVisible();
});
