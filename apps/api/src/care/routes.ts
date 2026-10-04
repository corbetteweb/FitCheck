import type { IncomingMessage } from 'node:http';

import type { CareProviderCategory } from '@fitcheck/catalog';

import { ApiError, type Reply } from '../http.ts';
import { OSM_ATTRIBUTION } from './osm.ts';
import type { CareProviderService } from './service.ts';

const CATEGORIES: CareProviderCategory[] = ['tailor', 'alterations', 'dry_cleaner', 'cobbler', 'leather_repair', 'textile_repair', 'restoration', 'specialty_care'];

/**
 * GET /care/providers?lat=&lon=&radiusKm=&category=tailor,cobbler and GET /care/places?q=.
 * Returns undefined when the path is not a care route.
 */
export async function handleCareRoute(request: IncomingMessage, url: URL, service: CareProviderService): Promise<Reply | undefined> {
  if (!url.pathname.startsWith('/care/')) return undefined;
  if (request.method !== 'GET') throw new ApiError(405, 'method_not_allowed', 'Only GET is supported.');
  const params = url.searchParams;

  if (url.pathname === '/care/providers') {
    const categories = (params.get('category') ?? '').split(',').map((item) => item.trim()).filter(Boolean);
    const unknown = categories.find((item) => !CATEGORIES.includes(item as CareProviderCategory));
    if (unknown) throw new ApiError(400, 'invalid_category', `category must be from: ${CATEGORIES.join(', ')}`);
    const result = await service.nearby(Number(params.get('lat') ?? NaN), Number(params.get('lon') ?? NaN), Number(params.get('radiusKm') ?? 10), categories as CareProviderCategory[]);
    return { status: 200, body: { ...result, attribution: OSM_ATTRIBUTION } };
  }

  if (url.pathname === '/care/places') {
    return { status: 200, body: { places: await service.findPlaces(params.get('q') ?? ''), attribution: OSM_ATTRIBUTION } };
  }

  throw new ApiError(404, 'not_found', 'Route not found.');
}
