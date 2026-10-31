/** @type {import('tailwindcss').Config} */
const semanticContract = require('./src/theme/semantic-contract.json');

const roleToCssVariable = {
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

for (const role of semanticContract.requiredColorRoles) {
  if (!roleToCssVariable[role]) throw new Error(`Wearence is missing required semantic color role: ${role}`);
}

const semanticColors = Object.fromEntries(
  Object.entries(roleToCssVariable).map(([role, variable]) => {
    const tailwindName = role.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
    return [tailwindName, `rgb(var(--color-${variable}) / <alpha-value>)`];
  }),
);

module.exports = {
  content: ['./app/**/*.{js,jsx,ts,tsx}', './src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        ...semanticColors,
        // Product-owned aliases beyond the shared semantic contract.
        subtle: 'rgb(var(--color-subtle) / <alpha-value>)',
      },
      borderRadius: {
        card: '1.5rem',
      },
    },
  },
  plugins: [],
};
