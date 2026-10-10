export const PORTRAIT_BROWN = '#8D7567';
export const PORTRAIT_PAPER = '#FBF6EB';
export type PortraitFrame = { zoom: number; x: number; y: number };
export type ProfilePortrait = PortraitFrame & { uri: string };
export const DEFAULT_PORTRAIT_FRAME: PortraitFrame = { zoom: 1, x: 0, y: 0 };
const bounded = (value: unknown, fallback: number, min: number, max: number) => typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
export function portraitFrame(value?: Partial<PortraitFrame>): PortraitFrame {
  return { zoom: bounded(value?.zoom, 1, 1, 4), x: bounded(value?.x, 0, -1, 1), y: bounded(value?.y, 0, -1, 1) };
}
export function parsePortrait(value: unknown): ProfilePortrait | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const portrait = value as Partial<ProfilePortrait>;
  if (typeof portrait.uri !== 'string' || !portrait.uri.trim()) return undefined;
  return { uri: portrait.uri, ...portraitFrame(portrait) };
}
