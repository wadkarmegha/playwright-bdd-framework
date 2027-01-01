# Playwright + Cucumber BDD Framework

An executable example of browser-based BDD using Cucumber as the scenario runner and Playwright as the browser automation library. It targets the SauceDemo login page.

## A. Project architecture

```text
playwright-bdd-framework/
├── features/
│   └── login.feature             # Gherkin scenarios in business-readable language
├── step-definitions/
│   └── login.steps.ts            # Maps Gherkin steps to TypeScript behavior
├── pages/
│   └── LoginPage.ts              # Login selectors and UI operations (Page Object Model)
├── hooks/
│   └── hooks.ts                  # Cucumber World, browser setup, failure screenshots, cleanup
├── config/
│   ├── config.ts                 # Loads and validates selected runtime configuration
│   ├── .env.qa                   # QA environment settings
│   └── .env.uat                  # UAT environment settings
├── test-runner/
│   └── runner.ts                 # Starts Cucumber and creates the HTML report
├── utils/
│   └── errorMessage.ts           # Formats unknown errors for diagnostic messages
├── reports/                      # Generated JSON and HTML Cucumber reports
├── screenshots/                  # Screenshots captured for failed scenarios
├── playwright.config.ts          # Playwright tooling defaults; not a scenario runner
├── tsconfig.json                 # TypeScript compiler and ts-node settings
├── package.json                  # Dependencies and npm commands
└── README.md
```

`features/` contains Gherkin, a small domain-specific language for describing behavior using `Given`, `When`, and `Then`. Step definitions connect each sentence to TypeScript. They delegate UI work to `LoginPage`, keeping selectors in one place. Cucumber hooks create a fresh browser session for each scenario, attach failure screenshots, and close resources. The runner invokes Cucumber (not Playwright Test) and then turns its JSON output into an HTML report.

## B. Installation

Use Node.js 22, 24, or 26+ and run these commands from the project root:

```bash
npm install
```

## C. Install Playwright browsers

```bash
npx playwright install
```

On Linux CI systems, install operating-system dependencies as well:

```bash
npx playwright install --with-deps
```

## D. Configure environments

`config/.env.qa` and `config/.env.uat` are ready-to-run SauceDemo examples. Update the selected file with the correct values for your environment:

```dotenv
BASE_URL=https://www.saucedemo.com/
USERNAME=standard_user
PASSWORD=secret_sauce
INVALID_USERNAME=invalid_user
INVALID_PASSWORD=invalid_password
BROWSER=chromium
HEADLESS=true
TIMEOUT=30000
```

Choose an environment with `TEST_ENV=qa` (the default) or `TEST_ENV=uat`. Existing process environment variables take precedence over values in the selected dotenv file. Supported browser names are `chromium`, `firefox`, and `webkit`; `HEADLESS` accepts `true` or `false`; `TIMEOUT` is in milliseconds.

## E. Run all BDD tests

```bash
npm run test:bdd
```

All `features/**/*.feature` files run by default. Cucumber continues to later scenarios after an individual scenario fails and returns a failing process exit code if any scenario fails.

Select UAT, for example:

```bash
TEST_ENV=uat npm run test:bdd
```

## F. Run a specific feature

```bash
npm run test:bdd -- features/login.feature
```

## G. Run a tag or scenario

Run the smoke scenario by tag:

```bash
npm run test:bdd -- --tags '@smoke'
```

Run the regression scenario:

```bash
npm run test:bdd -- --tags '@regression'
```

Cucumber also supports its normal name filter, for example:

```bash
npm run test:bdd -- --name 'Successful login with valid credentials'
```

The equivalent direct Cucumber CLI tag filter is `npx cucumber-js --tags '@smoke'`; the npm runner additionally configures TypeScript, hooks, and reporting.

## H. Run headed

```bash
npm run test:bdd:headed
```

Or set the environment value directly:

```bash
HEADLESS=false npm run test:bdd
```

## I. Generate the HTML report

Both `test:bdd` and `test:bdd:html` run Cucumber and generate these files:

- `reports/cucumber-report.json` — Cucumber execution data.
- `reports/cucumber-report.html` — readable HTML report with feature/scenario/step results, duration, failure details, and embedded failure screenshots.

```bash
npm run test:bdd:html
```

## J. Failure screenshots

After a failed scenario, the `After` hook saves a full-page PNG in `screenshots/` and attaches the image to Cucumber's JSON output for the HTML report. The hook then closes the page, context, and browser. If screenshot capture or cleanup fails, the error is logged to the scenario and surfaced instead of being silently ignored.

## K. End-to-end execution flow

1. Cucumber reads a `.feature` file and selects scenarios/tags.
2. Cucumber matches each Gherkin sentence to a step definition.
3. The step definition calls a method on `LoginPage`.
4. `LoginPage` uses Playwright's `Page` API to interact with the site.
5. The Playwright `Browser` creates an isolated `BrowserContext` and its `Page`.
6. The page sends browser actions to the SauceDemo application.
7. Cucumber records step results, duration, and failures; failed scenarios also include screenshots.
8. The runner generates the HTML report from Cucumber's JSON output.

```text
Feature File
     ↓
Cucumber
     ↓
Step Definition
     ↓
Page Object
     ↓
Playwright Page
     ↓
Browser / BrowserContext
     ↓
Application
     ↓
Cucumber JSON and HTML Report
```
