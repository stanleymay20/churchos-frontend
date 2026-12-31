import { defineConfig } from '@playwright/test';

/** Needs the backend and the Firebase sign-in emulator running. See docs/TEST_STRATEGY.md. */
export default defineConfig({
  testDir: './e2e-signin', timeout: 90000, workers: 1,
  use: { baseURL: 'http://localhost:4174', viewport: { width: 1280, height: 800 }, launchOptions: { executablePath: process.env.CHROME_PATH || undefined } },
  webServer: { command: 'PORT=4174 BUILD_DIR=build-signin LOCAL_SERVICES="http://127.0.0.1:9099 http://127.0.0.1:8000" node scripts/serve-build.js', port: 4174, reuseExistingServer: false },
});
