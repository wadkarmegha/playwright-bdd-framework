import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { generateHtmlReport } from './htmlReporter';

const projectRoot = resolve(__dirname, '..');
const reportDirectory = resolve(projectRoot, 'reports');
const jsonReport = resolve(reportDirectory, 'cucumber-report.json');
const htmlReport = resolve(reportDirectory, 'cucumber-report.html');
const cucumberCli = resolve(projectRoot, 'node_modules', '@cucumber', 'cucumber', 'bin', 'cucumber.js');

function run(): void {
  mkdirSync(reportDirectory, { recursive: true });
  if (!existsSync(cucumberCli)) {
    throw new Error('Cucumber CLI was not found. Run "npm install" from the project root first.');
  }

  const suppliedArguments = process.argv.slice(2);
  const headed = suppliedArguments.includes('--headed');
  const cucumberArguments = suppliedArguments.filter((argument) => argument !== '--headed');
  const hasFeaturePath = cucumberArguments.some((argument) => /\.feature(?:$|,)/.test(argument));

  if (headed) {
    process.env.HEADLESS = 'false';
  }

  const cucumberOptions = [
    ...(hasFeaturePath ? [] : ['features/**/*.feature']),
    '--require-module',
    'ts-node/register',
    '--require',
    'hooks/**/*.ts',
    '--require',
    'step-definitions/**/*.ts',
    '--format',
    `json:${jsonReport}`,
    ...cucumberArguments
  ];

  const execution = spawnSync(process.execPath, [cucumberCli, ...cucumberOptions], {
    cwd: projectRoot,
    stdio: 'inherit',
    env: process.env
  });

  if (execution.error) {
    throw execution.error;
  }

  if (!existsSync(jsonReport)) {
    throw new Error(`Cucumber did not create the expected JSON report: ${jsonReport}`);
  }

  generateHtmlReport(jsonReport, htmlReport, {
    environment: process.env.TEST_ENV ?? 'qa',
    browser: process.env.BROWSER ?? 'chromium'
  });
  console.log(`HTML report generated: ${htmlReport}`);

  if (execution.status === null) {
    throw new Error(`Cucumber exited unexpectedly${execution.signal ? ` from ${execution.signal}` : ''}.`);
  }
  process.exitCode = execution.status;
}

run();
