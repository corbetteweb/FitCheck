# Wearence dependency vulnerability triage

This is a development and CI dependency assessment, not production authorization. It contains no secrets, account data or private records.

## Baseline

Initial advisory run: [CI #300](https://github.com/corbetteweb/FitCheck/actions/runs/42045693607) on 2026-11-05.

`npm audit --omit=dev --json` identified 17 package-level findings:

| Severity | Packages |
| --- | --- |
| Critical | shell-quote |
| High | @expo/cli, decode-uri-component, expo-router, query-string, source-map-js, zod |
| Moderate | @expo/config, @expo/config-plugins, @expo/fingerprint, @expo/metro-config, expo, glob, minimatch, nodemailer, postcss-selector-parser |
| Low | deepmerge |

The report distinguishes package names and severity from proven runtime exploitability. Expo CLI and config/build tooling can appear in a production dependency tree even when functionality executes only at build time. Do not treat transitive tooling risk as equivalent to a reachable server-side endpoint; inspect the advisory and invocation path.

## Remediation plan

1. Inspect vulnerability advisory ranges and npm dependency trees. Group findings by common upstream package or Expo SDK version before updating.
2. Prioritize reachable runtime code and any exploitable critical/high issues. Keep incompatible major versions or EAS toolchain upgrades on separately reviewed branches.
3. Apply supported non-breaking upgrades with a freshly generated lockfile; avoid `npm audit fix --force` without a compatibility review.
4. Run `npm ci`, the lockfile uniqueness check, `npx expo install --check`, TypeScript, tests, web export, and iOS/Android bundle export.
5. Re-run the production audit; record before/after counts, remaining exceptions, owners and links to advisory evidence.
6. EAS cloud builds and installation tests remain P0 release gates, not satisfied by bundle export alone.

The CI workflow uploads a downloadable advisory report for each run. A green workflow does not signify that all advisories have been resolved.
