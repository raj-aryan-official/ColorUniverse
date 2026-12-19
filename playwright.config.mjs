import fs from 'node:fs';
import { defineConfig } from '@playwright/test';

const hasChrome =
  !process.env.CI &&
  fs.existsSync('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.mjs',
  timeout: 45000,
  workers: process.env.CI ? 2 : 3,
  forbidOnly: !!process.env.CI,
  use: {
    baseURL: 'http://127.0.0.1:4196',
    headless: true,
    ...(hasChrome ? { channel: 'chrome' } : {}),
    launchOptions: {
      args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'],
    },
  },
  webServer: {
    command: 'npm run preview -- --port 4196 --host 127.0.0.1',
    url: 'http://127.0.0.1:4196',
    reuseExistingServer: !process.env.CI,
    timeout: 20000,
  },
});
