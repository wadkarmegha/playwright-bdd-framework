import { readFileSync, writeFileSync } from 'node:fs';

interface CucumberStep {
  keyword?: string;
  name?: string;
  result?: {
    status?: string;
    duration?: number;
    error_message?: string;
  };
  embeddings?: Array<{
    data: string;
    mime_type: string;
  }>;
}

interface CucumberScenario {
  keyword?: string;
  name: string;
  tags?: Array<{ name: string }>;
  steps?: CucumberStep[];
}

interface CucumberFeature {
  keyword?: string;
  name: string;
  elements?: CucumberScenario[];
}

type ScenarioStatus = 'passed' | 'failed' | 'skipped' | 'pending';

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    };
    return entities[character];
  });
}

function scenarioStatus(steps: CucumberStep[]): ScenarioStatus {
  const statuses = steps.map((step) => step.result?.status);
  if (statuses.includes('failed') || statuses.includes('ambiguous')) return 'failed';
  if (statuses.includes('pending') || statuses.includes('undefined')) return 'pending';
  if (statuses.every((status) => status === 'passed')) return 'passed';
  return 'skipped';
}

function formatDuration(nanoseconds: number): string {
  return `${(nanoseconds / 1_000_000_000).toFixed(2)}s`;
}

function renderStep(step: CucumberStep): string {
  const status = step.result?.status ?? 'undefined';
  const label = `${step.keyword ?? ''}${step.name ?? ''}`.trim();
  const error = step.result?.error_message
    ? `<pre class="error">${escapeHtml(step.result.error_message)}</pre>`
    : '';
  const screenshots = (step.embeddings ?? [])
    .filter((embedding) => embedding.mime_type.startsWith('image/'))
    .map((embedding) => `<img class="screenshot" alt="Failure screenshot" src="data:${escapeHtml(embedding.mime_type)};base64,${embedding.data}">`)
    .join('');

  return `<li class="step ${escapeHtml(status)}">
    <span class="status">${escapeHtml(status)}</span>
    <span class="step-name">${escapeHtml(label)}</span>
    <span class="duration">${formatDuration(step.result?.duration ?? 0)}</span>
    ${error}${screenshots}
  </li>`;
}

function renderScenario(scenario: CucumberScenario): { html: string; status: ScenarioStatus } {
  const steps = scenario.steps ?? [];
  const status = scenarioStatus(steps);
  const duration = steps.reduce((sum, step) => sum + (step.result?.duration ?? 0), 0);
  const tags = (scenario.tags ?? [])
    .map((tag) => `<span class="tag">${escapeHtml(tag.name)}</span>`)
    .join('');

  return {
    status,
    html: `<section class="scenario ${status}">
      <div class="scenario-heading">
        <h3>${escapeHtml(scenario.keyword ?? 'Scenario')}: ${escapeHtml(scenario.name)}</h3>
        <span class="status">${status}</span>
        <span class="duration">${formatDuration(duration)}</span>
      </div>
      <div class="tags">${tags}</div>
      <ol class="steps">${steps.map(renderStep).join('')}</ol>
    </section>`
  };
}

export function generateHtmlReport(
  jsonPath: string,
  htmlPath: string,
  metadata: { environment: string; browser: string }
): void {
  const features = JSON.parse(readFileSync(jsonPath, 'utf8')) as CucumberFeature[];
  const scenarios = features.flatMap((feature) =>
    (feature.elements ?? []).map((scenario) => ({
      featureName: feature.name,
      featureKeyword: feature.keyword ?? 'Feature',
      ...renderScenario(scenario)
    }))
  );
  const counts = scenarios.reduce(
    (summary, scenario) => {
      summary[scenario.status] += 1;
      return summary;
    },
    { passed: 0, failed: 0, skipped: 0, pending: 0 }
  );
  const featureMarkup = features
    .map((feature) => {
      const contents = scenarios
        .filter((scenario) => scenario.featureName === feature.name)
        .map((scenario) => scenario.html)
        .join('');
      return `<article class="feature"><h2>${escapeHtml(feature.keyword ?? 'Feature')}: ${escapeHtml(feature.name)}</h2>${contents}</article>`;
    })
    .join('');

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Cucumber BDD Test Report</title>
  <style>
    :root { color-scheme: light; font: 15px/1.5 system-ui, sans-serif; color: #202124; background: #f5f7fa; }
    body { max-width: 1100px; margin: 0 auto; padding: 28px 20px; }
    h1 { margin-bottom: 4px; } h2 { font-size: 1.25rem; }
    .metadata, .summary { color: #5f6368; }
    .summary { display: flex; flex-wrap: wrap; gap: 12px; margin: 20px 0; }
    .summary span, .tag { border-radius: 14px; background: #e8eaed; padding: 3px 10px; }
    .feature, .scenario { background: white; border: 1px solid #dadce0; border-radius: 8px; padding: 16px; margin: 14px 0; }
    .scenario { border-left: 5px solid #9aa0a6; }
    .scenario.passed { border-left-color: #188038; } .scenario.failed { border-left-color: #d93025; }
    .scenario.pending, .scenario.skipped { border-left-color: #f9ab00; }
    .scenario-heading { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }
    .scenario-heading h3 { flex: 1; min-width: 240px; margin: 0; font-size: 1rem; }
    .status { font-weight: 700; text-transform: uppercase; }
    .passed .status { color: #188038; } .failed .status { color: #d93025; }
    .pending .status, .skipped .status { color: #a15c00; }
    .duration { color: #5f6368; white-space: nowrap; }
    .tags { display: flex; gap: 6px; margin-top: 10px; }
    .tag { font: 12px/1.8 ui-monospace, monospace; }
    .steps { list-style: none; padding: 0; margin: 14px 0 0; }
    .step { display: grid; grid-template-columns: 90px 1fr auto; gap: 10px; padding: 8px 0; border-top: 1px solid #f1f3f4; }
    .step-name { overflow-wrap: anywhere; }
    pre.error { grid-column: 2 / -1; overflow-x: auto; white-space: pre-wrap; margin: 0; color: #b3261e; }
    .screenshot { grid-column: 2 / -1; max-width: min(100%, 800px); border: 1px solid #dadce0; border-radius: 4px; }
    @media (max-width: 600px) { body { padding: 16px 10px; } .step { grid-template-columns: 68px 1fr; } .step .duration { grid-column: 2; } }
  </style>
</head>
<body>
  <h1>Cucumber BDD Test Report</h1>
  <p class="metadata">Environment: ${escapeHtml(metadata.environment)} · Browser: ${escapeHtml(metadata.browser)}</p>
  <div class="summary">
    <span>${features.length} feature(s)</span>
    <span>${scenarios.length} scenario(s)</span>
    <span>${counts.passed} passed</span>
    <span>${counts.failed} failed</span>
    <span>${counts.skipped} skipped</span>
  </div>
  ${featureMarkup || '<p>No features or scenarios were executed.</p>'}
</body>
</html>`;

  writeFileSync(htmlPath, html, 'utf8');
}
