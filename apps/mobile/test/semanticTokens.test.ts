import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const contract = JSON.parse(fs.readFileSync(new URL('../src/theme/semantic-contract.json', import.meta.url), 'utf8'));
const css = fs.readFileSync(new URL('../global.css', import.meta.url), 'utf8');

function rgbToken(name: string, dark = false) {
  const block = dark ? css.match(/\.dark\s*\{([\s\S]*?)\}/)?.[1] ?? '' : css.match(/:root\s*\{([\s\S]*?)\}/)?.[1] ?? '';
  const match = block.match(new RegExp(`--color-${name}:\\s*(\\d+)\\s+(\\d+)\\s+(\\d+)`));
  assert.ok(match, `missing --color-${name} in ${dark ? 'dark' : 'light'} theme`);
  return match.slice(1).map(Number);
}

function luminance([r, g, b]: number[]) {
  const linear = [r, g, b].map((channel) => {
    const value = channel / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrast(a: number[], b: number[]) {
  const values = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

const roleToVariable: Record<string, string> = {
  background: 'background',
  surface: 'surface',
  foreground: 'foreground',
  muted: 'muted',
  border: 'border',
  controlBorder: 'control-border',
  primary: 'primary',
  primaryForeground: 'primary-foreground',
  accent: 'accent',
  focus: 'focus',
  success: 'success',
  warning: 'warning',
  danger: 'danger',
};

test('Wearence consumes shared semantic token contract v1', () => {
  assert.equal(contract.contractVersion, '1.0.0');
  for (const role of contract.requiredColorRoles) {
    assert.ok(roleToVariable[role], `missing role adapter: ${role}`);
    rgbToken(roleToVariable[role], false);
    rgbToken(roleToVariable[role], true);
  }
});

test('primary text pairs meet shared standard text contrast in both themes', () => {
  for (const dark of [false, true]) {
    const ratio = contrast(rgbToken('primary', dark), rgbToken('primary-foreground', dark));
    assert.ok(ratio >= contract.accessibility.standardTextContrast, `primary contrast ${ratio.toFixed(2)}`);
  }
});

test('body text and control boundaries meet shared accessibility minima', () => {
  for (const dark of [false, true]) {
    assert.ok(contrast(rgbToken('foreground', dark), rgbToken('background', dark)) >= contract.accessibility.standardTextContrast);
    assert.ok(contrast(rgbToken('control-border', dark), rgbToken('background', dark)) >= contract.accessibility.nonTextContrast);
    assert.ok(contrast(rgbToken('focus', dark), rgbToken('background', dark)) >= contract.accessibility.focusIndicatorContrast);
  }
});

test('shared contract preserves target-size, reduced-motion and non-color rules', () => {
  assert.ok(contract.accessibility.minimumInteractiveTargetCssPx >= 44);
  assert.ok(contract.accessibility.focusIndicatorMinCssPx >= 2);
  assert.equal(contract.accessibility.reducedMotionRequired, true);
  assert.equal(contract.accessibility.colorAloneInsufficient, true);
});
