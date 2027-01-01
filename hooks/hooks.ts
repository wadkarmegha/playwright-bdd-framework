import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import {
  After,
  Before,
  setDefaultTimeout,
  setWorldConstructor,
  Status,
  World,
  type IWorldOptions
} from '@cucumber/cucumber';
import type { Browser, BrowserContext, Page } from 'playwright';
import { config, getBrowserType } from '../config/config';
import { LoginPage } from '../pages/LoginPage';
import { errorMessage } from '../utils/errorMessage';

setDefaultTimeout(config.timeout);

export class BddWorld extends World {
  browser?: Browser;
  context?: BrowserContext;
  page?: Page;
  loginPage?: LoginPage;

  constructor(options: IWorldOptions) {
    super(options);
  }

  getLoginPage(): LoginPage {
    if (!this.loginPage) {
      throw new Error('The login page is not initialized. Check that the Cucumber Before hook ran.');
    }
    return this.loginPage;
  }
}

setWorldConstructor(BddWorld);

Before(async function (this: BddWorld) {
  this.browser = await getBrowserType().launch({ headless: config.headless });
  this.context = await this.browser.newContext();
  this.page = await this.context.newPage();
  this.loginPage = new LoginPage(this.page);
});

After(async function (this: BddWorld, { pickle, result }) {
  const cleanupErrors: unknown[] = [];

  if (result?.status === Status.FAILED && this.page) {
    try {
      const screenshotDirectory = resolve(__dirname, '..', 'screenshots');
      await mkdir(screenshotDirectory, { recursive: true });
      const safeScenarioName = pickle.name.replace(/[^a-zA-Z0-9-_]+/g, '-').replace(/^-|-$/g, '');
      const screenshotPath = resolve(screenshotDirectory, `${safeScenarioName}-${Date.now()}.png`);
      const screenshot = await this.page.screenshot({ path: screenshotPath, fullPage: true });
      await this.attach(screenshot, 'image/png');
      this.log(`Failure screenshot saved to ${screenshotPath}`);
    } catch (error) {
      const message = `Could not capture or attach the failure screenshot: ${errorMessage(error)}`;
      this.log(message);
      cleanupErrors.push(new Error(message, { cause: error }));
    }
  }

  for (const resource of [this.page, this.context, this.browser]) {
    if (!resource) continue;
    try {
      await resource.close();
    } catch (error) {
      cleanupErrors.push(error);
    }
  }

  if (cleanupErrors.length > 0) {
    throw new AggregateError(cleanupErrors, 'One or more browser resources could not be cleaned up.');
  }
});
