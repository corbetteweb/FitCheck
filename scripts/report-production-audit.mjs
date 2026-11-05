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
// Package-level triage is intentionally restricted to names, severity and fix guidance.
// Never print raw advisory descriptions, URLs, lockfile credentials or npm config.
const findings = Object.entries(audit.vulnerabilities || {})
  .filter(([, v]) => ['critical', 'high', 'moderate', 'low'].includes(v?.severity))
  .sort((a, b) => severities.indexOf(a[1].severity) - severities.indexOf(b[1].severity) || a[0].localeCompare(b[0]));
lines.push('### Affected dependency packages', '', '| Package | Severity | Direct dependency | Fix available |', '| --- | --- | --- | --- |');
for (const [name, item] of findings) {
  const safeName = String(name).replace(/[^a-zA-Z0-9@/_+.-]/g, '');
  const fix = item.fixAvailable === false ? 'No automatic fix' :
    item.fixAvailable === true ? 'Yes' : item.fixAvailable?.name ? 'Potential upgrade' : 'Investigate';
  lines.push(`| ${safeName} | ${item.severity} | ${item.isDirect ? 'Yes' : 'No'} | ${fix} |`);
}
lines.push('', 'Review transitive parent paths and breaking-change impact before remediation.', '');
const report = lines.join('\n');
mkdirSync('security-reports', { recursive: true });
writeFileSync('security-reports/production-audit-summary.md', report);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, report);
console.log(report);
if (result.status !== 0 && result.status !== 1) {
  console.error(`npm audit exited unexpectedly with status ${result.status}`);
  process.exit(2);
}
