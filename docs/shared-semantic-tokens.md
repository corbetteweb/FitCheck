# Shared semantic tokens and accessibility

Wearence consumes Atinuda's semantic-token contract v1 through `apps/mobile/src/theme/semantic-contract.json`. This file is a versioned mirror of the canonical Atinuda UI contract; the contract defines **meaning and accessibility minima**, not Wearence brand colors.

## Native adapter

`tailwind.config.js` reads the contract and refuses to build if a required semantic role lacks a Wearence CSS-variable mapping. The product retains its warm paper/espresso/copper palette in `global.css`.

Shared roles include background, surface, foreground, muted, borders, primary, accent, focus, success, warning and danger. Wearence's `subtle` role remains a documented product-specific alias.

## Accessibility

The v1 contract requires:
- 4.5:1 standard text contrast;
- 3:1 large text, non-text controls and focus indicators;
- 44-point/DIP interactive target intent;
- a visible focus role where the renderer draws custom focus;
- reduced-motion support;
- no color-only status/selection/error communication.

The token tests validate the required roles and critical contrast pairs in Wearence light and dark themes.

## Platform exceptions

Atinuda web uses HSL values/CSS focus and Wearence uses RGB/NativeWind plus platform accessibility APIs. Exact color values, typography families, shadows and product-specific radii are intentionally not shared. Native platform focus behavior may be supplied by iOS/Android rather than a CSS-like outline, but custom keyboard/web surfaces use the shared focus role.

When the canonical semantic contract version changes, this mirror and its adapter must be updated in the same integration change before the new version is considered compatible.
