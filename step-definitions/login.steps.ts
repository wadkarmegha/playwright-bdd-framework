import { Given, When, Then } from '@cucumber/cucumber';
import { config } from '../config/config';
import { BddWorld } from '../hooks/hooks';

// Step definitions connect readable Gherkin sentences to reusable page-object methods.
Given('I navigate to the login page', async function (this: BddWorld) {
  await this.getLoginPage().navigateToLoginPage();
});

When('I enter valid username and password', async function (this: BddWorld) {
  const loginPage = this.getLoginPage();
  await loginPage.enterUsername(config.username);
  await loginPage.enterPassword(config.password);
});

When('I enter invalid username and password', async function (this: BddWorld) {
  const loginPage = this.getLoginPage();
  await loginPage.enterUsername(config.invalidUsername);
  await loginPage.enterPassword(config.invalidPassword);
});

When('I click the login button', async function (this: BddWorld) {
  await this.getLoginPage().clickLogin();
});

Then('I should be successfully logged in', async function (this: BddWorld) {
  await this.getLoginPage().verifySuccessfulLogin();
});

Then('I should see a login error', async function (this: BddWorld) {
  await this.getLoginPage().verifyLoginError();
});
