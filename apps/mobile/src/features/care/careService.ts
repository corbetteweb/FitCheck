import type { CareProvider, CareProviderCategory } from '@fitcheck/catalog';

import { apiCall, apiEnabled } from '@/features/api/client';

export const careApiEnabled = apiEnabled;

export type Place = { label: string; latitude: number; longitude: number };
export type Attribution = { text: string; url: string };

const unavailable = 'Finding local providers is not available yet.';

export async function findPlaces(query: string): Promise<Place[]> {
  const body = await apiCall(`/care/places?${new URLSearchParams({ q: query })}`, { unavailable });
  return Array.isArray(body.places) ? body.places as Place[] : [];
}

export async function nearbyProviders(place: Place, categories: CareProviderCategory[], radiusKm = 10): Promise<{ providers: CareProvider[]; attribution?: Attribution }> {
  const params = new URLSearchParams({ lat: String(place.latitude), lon: String(place.longitude), radiusKm: String(radiusKm) });
  if (categories.length) params.set('category', categories.join(','));
  const body = await apiCall(`/care/providers?${params}`, { unavailable });
  return { providers: Array.isArray(body.providers) ? body.providers as CareProvider[] : [], attribution: body.attribution as Attribution | undefined };
}
