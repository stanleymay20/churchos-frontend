import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e', timeout: 300000, expect: { timeout: 30000 }, workers: 1, retries: process.env.CI ? 1 : 0,
  use: { baseURL: 'http://localhost:4173', viewport: { width: 1000, height: 600 }, launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], executablePath: process.env.CHROME_PATH || undefined } },
  webServer: { command: 'node scripts/serve-build.js', port: 4173, reuseExistingServer: true },
});
