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

## 2026-11-05 validated updates and upstream router dependency blocker

- Expo 57 patch alignment, the production audit reporting workflow, the `shell-quote` patch and the `source-map-js` patch were merged after successful CI. The latest observed production audit had **0 critical, 3 high, 6 moderate, 0 low** findings ([CI #318](https://github.com/corbetteweb/FitCheck/actions/runs/42050832035)).
- The remaining high-severity entries are one dependency chain: `expo-router@57.0.30` → `query-string@7.1.3` → `decode-uri-component@0.2.2`. These are **three package-level advisory entries, not three independently validated attack paths**.
- `decode-uri-component` has a new DoS advisory, GHSA-qr28-fpjm-wq7f, patched in **0.5.1** (0.5.0 is still affected). The 0.5.x series is ESM-only, and `query-string@7` consumes the 0.2.x line using CommonJS. A direct `overrides` upgrade can cause a runtime module incompatibility.
- The pinned Expo SDK 57 Router package still depends on `query-string@^7.1.3` at the verified lockfile revision. Moving to Expo Router 58 also entails an Expo SDK / React Native compatibility migration and should not be done merely to silence npm audit.
- CI now exercises CommonJS `query-string` parse/stringify behavior using `scripts/check-router-query-compat.mjs`. **A passing compatibility test does not mitigate the DoS advisory**; the audit remains advisory and the release risk must be explicitly reviewed.
- Next remediation decision: check for an upstream Expo SDK 57-compatible router release that removes `query-string@7`; otherwise plan a tested Expo SDK 58 migration or an upstream fix. Re-run full web/native exports, deep-link smoke tests, `npm audit`, and P0 EAS/device acceptance. Record threat model and accepted/remaining risk rather than asserting that the vulnerability is unreachable.

References: https://github.com/advisories/GHSA-qr28-fpjm-wq7f and https://docs.expo.dev/versions/latest/
