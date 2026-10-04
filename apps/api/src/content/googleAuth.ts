/**
 * Google access tokens for the service account a server runs as (Cloud Run, Compute
 * Engine), from the metadata server. Lets the API call Vision with no API key to manage.
 */
export const METADATA_TOKEN_URL = 'http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token';

type TokenFetcher = (url: string, init: { headers: Record<string, string> }) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>;

/** Returns a function that yields a valid token, refreshing a minute before it expires. */
export function metadataAccessToken(fetcher: TokenFetcher, clock: () => number = () => Date.now()) {
  let cached: { token: string; expiresAt: number } | undefined;
  return async () => {
    if (cached && cached.expiresAt - 60_000 > clock()) return cached.token;
    const response = await fetcher(METADATA_TOKEN_URL, { headers: { 'Metadata-Flavor': 'Google' } });
    if (!response.ok) throw new Error(`metadata token request failed (${response.status})`);
    const body = (await response.json()) as { access_token?: string; expires_in?: number };
    if (!body.access_token) throw new Error('metadata token response had no token');
    cached = { token: body.access_token, expiresAt: clock() + (body.expires_in ?? 300) * 1000 };
    return cached.token;
  };
}

/** True when running on Cloud Run, where the metadata server is available. */
export function onCloudRun(env: Record<string, string | undefined> = process.env) {
  return Boolean(env.K_SERVICE);
}
