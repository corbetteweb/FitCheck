import { MINIMUM_AGE } from './age.ts';

/**
 * Minimum age to sign up by country (decided 2026-10-04: apply each country's age).
 * In the EU/EEA and UK this is the GDPR Article 8 "digital age of consent"; elsewhere the
 * baseline of 13 applies (for example COPPA in the US).
 *
 * Sources: 2026 summaries of national GDPR implementations for BE, CY, CZ, DK, EL/GR, FR,
 * DE, IE, IT, LT, ES, SE, PL, AT, NL and GB; the remaining rows come from a 2019 country
 * list. Every row needs legal confirmation before launch (docs/persona-onboarding.md).
 */
export const CONSENT_AGE_BY_COUNTRY: Record<string, number> = {
  AT: 14, BE: 13, BG: 16, HR: 16, CY: 14, CZ: 15, DK: 13, EE: 16, FI: 13, FR: 15,
  DE: 16, GR: 15, HU: 16, IE: 16, IS: 16, IT: 14, LV: 13, LI: 16, LT: 14, LU: 16,
  MT: 13, NL: 16, NO: 13, PL: 16, PT: 16, RO: 16, SK: 16, SI: 16, ES: 14, SE: 13,
  GB: 13,
};

/** Countries offered in the sign-up question, with the rest of the world as "OTHER". */
export const SIGNUP_COUNTRIES: { code: string; name: string }[] = [
  { code: 'US', name: 'United States' },
  { code: 'CA', name: 'Canada' },
  { code: 'GB', name: 'United Kingdom' },
  { code: 'AU', name: 'Australia' },
  { code: 'AT', name: 'Austria' }, { code: 'BE', name: 'Belgium' }, { code: 'BG', name: 'Bulgaria' },
  { code: 'HR', name: 'Croatia' }, { code: 'CY', name: 'Cyprus' }, { code: 'CZ', name: 'Czechia' },
  { code: 'DK', name: 'Denmark' }, { code: 'EE', name: 'Estonia' }, { code: 'FI', name: 'Finland' },
  { code: 'FR', name: 'France' }, { code: 'DE', name: 'Germany' }, { code: 'GR', name: 'Greece' },
  { code: 'HU', name: 'Hungary' }, { code: 'IS', name: 'Iceland' }, { code: 'IE', name: 'Ireland' },
  { code: 'IT', name: 'Italy' }, { code: 'LV', name: 'Latvia' }, { code: 'LI', name: 'Liechtenstein' },
  { code: 'LT', name: 'Lithuania' }, { code: 'LU', name: 'Luxembourg' }, { code: 'MT', name: 'Malta' },
  { code: 'NL', name: 'Netherlands' }, { code: 'NO', name: 'Norway' }, { code: 'PL', name: 'Poland' },
  { code: 'PT', name: 'Portugal' }, { code: 'RO', name: 'Romania' }, { code: 'SK', name: 'Slovakia' },
  { code: 'SI', name: 'Slovenia' }, { code: 'ES', name: 'Spain' }, { code: 'SE', name: 'Sweden' },
  { code: 'OTHER', name: 'Somewhere else' },
];

/** Minimum sign-up age where the member lives; 13 when unknown or not listed. */
export function minimumAgeFor(countryCode?: string) {
  return (countryCode && CONSENT_AGE_BY_COUNTRY[countryCode.toUpperCase()]) || MINIMUM_AGE;
}

/** A sign-up country from a device locale such as "de-DE" or "en_GB"; undefined if not offered. */
export function countryFromLocale(locale?: string) {
  const region = locale?.split(/[-_]/).find((part, index) => index > 0 && /^[A-Za-z]{2}$/.test(part))?.toUpperCase();
  return region && SIGNUP_COUNTRIES.some((country) => country.code === region) ? region : undefined;
}
