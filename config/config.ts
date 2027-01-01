import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import dotenv from 'dotenv';
import { chromium, firefox, webkit, type BrowserType } from 'playwright';

type BrowserName = 'chromium' | 'firefox' | 'webkit';
type TestEnvironment = 'qa' | 'uat';

const projectRoot = resolve(__dirname, '..');
const environment = (process.env.TEST_ENV ?? 'qa') as TestEnvironment;

if (!['qa', 'uat'].includes(environment)) {
  throw new Error(`Unsupported TEST_ENV "${environment}". Use "qa" or "uat".`);
}

const environmentFile = resolve(projectRoot, 'config', `.env.${environment}`);
if (!existsSync(environmentFile)) {
  throw new Error(`Environment file not found: ${environmentFile}`);
}

dotenv.config({ path: environmentFile });

function requiredEnvironmentVariable(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function getBrowserName(value: string | undefined): BrowserName {
  if (!value || value === 'chromium' || value === 'firefox' || value === 'webkit') {
    return (value ?? 'chromium') as BrowserName;
  }
  throw new Error(`Unsupported BROWSER "${value}". Use chromium, firefox, or webkit.`);
}

function getBoolean(name: string, defaultValue: boolean): boolean {
  const value = process.env[name];
  if (value === undefined) return defaultValue;
  if (value.toLowerCase() === 'true') return true;
  if (value.toLowerCase() === 'false') return false;
  throw new Error(`${name} must be "true" or "false".`);
}

const timeout = Number(process.env.TIMEOUT ?? 30_000);
if (!Number.isFinite(timeout) || timeout <= 0) {
  throw new Error('TIMEOUT must be a positive number of milliseconds.');
}

export const config = Object.freeze({
  baseURL: requiredEnvironmentVariable('BASE_URL'),
  username: requiredEnvironmentVariable('USERNAME'),
  password: requiredEnvironmentVariable('PASSWORD'),
  invalidUsername: requiredEnvironmentVariable('INVALID_USERNAME'),
  invalidPassword: requiredEnvironmentVariable('INVALID_PASSWORD'),
  browserName: getBrowserName(process.env.BROWSER),
  headless: getBoolean('HEADLESS', true),
  timeout,
  environment
});

export function getBrowserType(): BrowserType {
  return { chromium, firefox, webkit }[config.browserName];
}
