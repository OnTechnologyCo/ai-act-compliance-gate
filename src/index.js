'use strict';

const fs = require('fs');
const path = require('path');
const { collectRepoFiles, scanManifestsAndText, formatStepSummary } = require('./scanner');

function main() {
  const targetDir = path.resolve(process.env.INPUT_TARGET_DIR || '.');
  const failOnError = String(process.env.INPUT_FAIL_ON_ERROR || 'false').toLowerCase() === 'true';

  const files = collectRepoFiles(targetDir);
  const report = scanManifestsAndText(files);
  const summary = formatStepSummary(report);

  console.log(summary);

  if (process.env.GITHUB_OUTPUT) {
    const outLines = [
      'score=' + report.score,
      'grade=' + report.grade,
      'aibom_count=' + report.aibom.length,
      'findings_count=' + report.findings.length
    ].join('\n') + '\n';
    fs.appendFileSync(process.env.GITHUB_OUTPUT, outLines, 'utf8');
  }
  if (process.env.GITHUB_STEP_SUMMARY) {
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary, 'utf8');
  }

  const hasError = report.findings.some((f) => f.severity === 'error');
  if (failOnError && hasError) {
    process.exitCode = 1;
  }
}

main();
