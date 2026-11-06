# P1 — Wearence root-layout loading investigation (2026-11-06)

## Verified baseline and rejected experiment

- Merged [PR #117](https://github.com/corbetteweb/FitCheck/pull/117): three-run mobile/desktop isolated Lighthouse workflow for exported anonymous web entry. Baseline mobile median performance **48**, LCP **9.81 s**, TBT **550 ms**, CLS **0**.
- Merged [PR #118](https://github.com/corbetteweb/FitCheck/pull/118): export-only WebP replacements. Mobile median performance **67**, LCP **9.58 s**, TBT **275 ms**, desktop **93**. Native PNG source assets were unchanged.
- [PR #119](https://github.com/corbetteweb/FitCheck/pull/119) was **closed without merge** after a measured regression from web-only Expo Router `asyncRoutes`: mobile performance **66**, LCP **9.95 s**, TBT **314 ms**. Entry JS got smaller but loading did not get faster. Do not retry this as an unmeasured default.
- All of these are isolated synthetic local-web measurements, **not deployed field LCP/INP or native startup results**.

## Source-level findings (hypotheses, not measured attribution)

`apps/mobile/app/_layout.tsx` eagerly imports and mounts the entire provider stack before its navigation `Stack`:

1. `DeviceSessionProvider` — device reset boundary. Must stay mounted around all persisted state; remounting is intentional on reset.
2. `AccountProvider` — reads and writes device account state, used by the welcome and sign-up screens.
3. `SessionProvider` — loads saved auth/unlock state, required by the launch gate and welcome.
4. `EnforcementProvider` — reads cached moderation state and potentially calls the moderation API at mount.
5. `FitCheckProvider` — loads outfits/closets, persists state and may screen or tidy up photos after hydration.
6. `SocialProvider` — reads following/blocks; applies default follows and persists state.
7. `ReportsProvider` and `PreferencesProvider` — load/save report and personalisation state; reports may synchronize queued submissions.

The anonymous `app/welcome.tsx` reads `useSession` and `useAccount` only, plus test-only device session constants; it does not directly consume outfit, social, report, enforcement or preferences contexts. This suggests an anonymous-entry optimization opportunity, but **all route/header, redirects, account deletion, sign-out, saved state and direct-link behavior must first be tested**. Merely removing provider mounts without routing tests risks lost data, delayed moderation or broken deep links.

## Proposed next implementation (small, measurable PR)

- Preserve `DeviceSessionProvider → AccountProvider → SessionProvider` around launch/auth routes. Never return an unauthenticated private view while status is `loading`.
- Evaluate moving the remaining providers behind an explicit authenticated/device-only/unavailable route boundary **without changing their dependency order**. If any screens need those contexts before authorization, retain the original behavior or provide a safe transition boundary.
- Split provider imports from the anonymous web entry only if the Expo Router SDK 57 web bundler actually emits a separately loaded chunk; do not equate a smaller reported entry with an LCP improvement.
- Preserve saved outfits/closets, parent/child accounts, queued report uploads, moderation cache, photo cleanup, account switching and `startOver` reset semantics. Confirm that transitions from signed-out/locked to signed-in mount providers in time, and that sign-out does not leak stale state across members.
- Validate anonymous welcome, sign-in, sign-up, locked unlock, device-only, direct deep links, settings, signed-in wardrobe, report queue and sign-out/remount with synthetic accounts.
- Before/after: three Lighthouse runs each on mobile and desktop; compare median performance, LCP, TBT, CLS and raw LCP resource/render delay. Preserve axe public-web, standard `npm ci`/typecheck/tests and Android/iOS export checks.
- **Merge only if there is a reproducible performance win with no correctness or privacy regressions.** Otherwise record the experiment and close without merging as with PR #119.

## Outstanding

- Verify the actual final LCP element and resource-vs-render delay: a static provider import is not proof that the provider dominates LCP.
- Record a measured mobile/desktop before/after and introduce CI budgets only after stable results.
- Capture production RUM INP and deployed-page performance separately; do not label Lighthouse laboratory measurements as field Core Web Vitals.

Asana: [Root layout subtask](https://app.asana.com/1/511428060108268/task/1220289105338991), [LCP and budgets subtask](https://app.asana.com/1/511428060108268/task/1220289157623204), [P1 parent](https://app.asana.com/1/511428060108268/project/1220241027378794/task/1220241028119367).
