import assert from 'node:assert/strict';
import type { Page } from 'playwright';
import { config } from '../config/config';

// The Page Object Model keeps selectors and page interactions out of step definitions.
export class LoginPage {
  private readonly usernameInput;
  private readonly passwordInput;
  private readonly loginButton;
  private readonly inventoryList;
  private readonly errorMessage;

  constructor(private readonly page: Page) {
    this.usernameInput = page.locator('[data-test="username"]');
    this.passwordInput = page.locator('[data-test="password"]');
    this.loginButton = page.locator('[data-test="login-button"]');
    this.inventoryList = page.locator('.inventory_list');
    this.errorMessage = page.locator('[data-test="error"]');
  }

  async navigateToLoginPage(): Promise<void> {
    await this.page.goto(config.baseURL);
    await this.usernameInput.waitFor({ state: 'visible' });
  }

  async enterUsername(username: string): Promise<void> {
    await this.usernameInput.fill(username);
  }

  async enterPassword(password: string): Promise<void> {
    await this.passwordInput.fill(password);
  }

  async clickLogin(): Promise<void> {
    await this.loginButton.click();
  }

  async verifySuccessfulLogin(): Promise<void> {
    await this.page.waitForURL(/\/inventory\.html(?:$|\?)/);
    await this.inventoryList.waitFor({ state: 'visible' });
    assert.equal(await this.inventoryList.isVisible(), true, 'The inventory should be visible after login.');
  }

  async verifyLoginError(): Promise<void> {
    await this.errorMessage.waitFor({ state: 'visible' });
    const message = await this.errorMessage.innerText();
    assert.match(message, /Username and password do not match/i);
  }
}
