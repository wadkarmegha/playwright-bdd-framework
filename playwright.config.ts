// This file is for Playwright tooling defaults; Cucumber runs the scenarios.
import { defineConfig } from 'playwright/test';
import { config } from './config/config';

export default defineConfig({
  testDir: './features',
  timeout: config.timeout,
  use: {
    baseURL: config.baseURL,
    browserName: config.browserName,
    headless: config.headless
  }
});
