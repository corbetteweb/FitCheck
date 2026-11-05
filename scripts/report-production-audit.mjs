#!/usr/bin/env node
// Report production dependency findings without applying upgrades or failing unrelated CI gates.
// npm audit may return exit 1 when vulnerabilities are present; that is a valid report.
import { spawnSync } from 'node:child_process';
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
const result = spawnSync('npm', ['audit', '--omit=dev', '--json'], {
  encoding: 'utf8', timeout: 120000, maxBuffer: 20 * 1024 * 1024
});
if (result.error) throw result.error;
let audit;
try { audit = JSON.parse(result.stdout); } catch {
  console.error(result.stderr || 'npm audit did not return valid JSON');
  process.exit(2);
}
const counts = audit?.metadata?.vulnerabilities;
if (!counts || typeof counts !== 'object' || !['low', 'moderate', 'high', 'critical'].every(k => typeof counts[k] === 'number')) {
  console.error('npm audit did not provide verifiable vulnerability counts; refusing a misleading clean report.');
  process.exit(2);
}
const severities = ['critical', 'high', 'moderate', 'low'];
const lines = [
  '## Wearence production dependency audit (advisory)',
  '',
  'Source: `npm audit --omit=dev --json` against the committed dependency lockfile.',
  '',
  '| Severity | Findings |',
  '| --- | ---: |',
  ...severities.map(k => `| ${k} | ${counts[k]} |`),
  '',
  `Total production findings: **${counts.total ?? severities.reduce((n,k)=>n+counts[k],0)}**.`,
  '',
  'Advisory only: security issues must be triaged, remediated and separately verified. This check does not certify dependency safety.',
  ''
];
const report = lines.join('\n');
mkdirSync('security-reports', { recursive: true });
writeFileSync('security-reports/production-audit-summary.md', report);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, report);
console.log(report);
if (result.status !== 0 && result.status !== 1) {
  console.error(`npm audit exited unexpectedly with status ${result.status}`);
  process.exit(2);
}
