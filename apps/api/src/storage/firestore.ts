import type { DocumentBackend } from './collection.ts';

/**
 * Firestore over its REST API: no client library, signed in with the Cloud Run service
 * account's token (or nothing, for the local emulator). Records are stored as ordinary
 * Firestore fields, so they can be read in the Google Cloud console.
 */

type Fetcher = (url: string, init: { method?: string; headers: Record<string, string>; body?: string }) => Promise<{ ok: boolean; status: number; json(): Promise<unknown>; text(): Promise<string> }>;

export type FirestoreConfig = {
  projectId: string;
  /** Firestore database id; the free tier covers "(default)". */
  database?: string;
  /** For the local emulator (FIRESTORE_EMULATOR_HOST), e.g. http://localhost:8080. */
  baseUrl?: string;
  /** Bearer token for each call; omitted for the emulator. */
  accessToken?: () => Promise<string>;
};

type Value =
  | { nullValue: null }
  | { booleanValue: boolean }
  | { integerValue: string }
  | { doubleValue: number }
  | { stringValue: string }
  | { arrayValue: { values?: Value[] } }
  | { mapValue: { fields?: Record<string, Value> } };

/** A JSON value as a Firestore value. Undefined fields are left out, as in JSON. */
export function toFirestoreValue(value: unknown): Value {
  if (value === null || value === undefined) return { nullValue: null };
  if (typeof value === 'boolean') return { booleanValue: value };
  if (typeof value === 'number') return Number.isSafeInteger(value) ? { integerValue: String(value) } : { doubleValue: value };
  if (typeof value === 'string') return { stringValue: value };
  if (Array.isArray(value)) return { arrayValue: { values: value.map(toFirestoreValue) } };
  if (typeof value === 'object') return { mapValue: { fields: toFirestoreFields(value as Record<string, unknown>) } };
  throw new TypeError(`Cannot store a ${typeof value} in Firestore.`);
}

export function toFirestoreFields(record: Record<string, unknown>) {
  const fields: Record<string, Value> = {};
  for (const [key, value] of Object.entries(record)) if (value !== undefined) fields[key] = toFirestoreValue(value);
  return fields;
}

export function fromFirestoreValue(value: Value): unknown {
  if ('nullValue' in value) return null;
  if ('booleanValue' in value) return value.booleanValue;
  if ('integerValue' in value) return Number(value.integerValue);
  if ('doubleValue' in value) return value.doubleValue;
  if ('stringValue' in value) return value.stringValue;
  if ('arrayValue' in value) return (value.arrayValue.values ?? []).map(fromFirestoreValue);
  if ('mapValue' in value) return fromFirestoreFields(value.mapValue.fields ?? {});
  throw new TypeError(`Unsupported Firestore value: ${Object.keys(value).join(', ')}`);
}

export function fromFirestoreFields(fields: Record<string, Value>) {
  const record: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(fields)) record[key] = fromFirestoreValue(value);
  return record;
}

const PAGE_SIZE = 300;

export class FirestoreBackend implements DocumentBackend {
  private readonly fetcher: Fetcher;
  private readonly config: FirestoreConfig;

  constructor(fetcher: Fetcher, config: FirestoreConfig) {
    this.fetcher = fetcher;
    this.config = config;
  }

  private documentsUrl() {
    const base = (this.config.baseUrl ?? 'https://firestore.googleapis.com').replace(/\/$/, '');
    return `${base}/v1/projects/${encodeURIComponent(this.config.projectId)}/databases/${encodeURIComponent(this.config.database ?? '(default)')}/documents`;
  }

  private async call(url: string, method: string, body?: unknown) {
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    headers.Authorization = `Bearer ${this.config.accessToken ? await this.config.accessToken() : 'owner'}`;
    const response = await this.fetcher(url, { method, headers, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });
    if (!response.ok && !(method === 'DELETE' && response.status === 404)) {
      const detail = (await response.text().catch(() => '')).slice(0, 200);
      throw new Error(`Firestore ${method} failed (${response.status})${detail ? `: ${detail}` : ''}`);
    }
    return response;
  }

  private documentUrl(collection: string, id: string) {
    return `${this.documentsUrl()}/${encodeURIComponent(collection)}/${encodeURIComponent(id)}`;
  }

  async loadAll(collection: string) {
    const documents: { id: string; data: unknown }[] = [];
    let pageToken = '';
    do {
      const url = `${this.documentsUrl()}/${encodeURIComponent(collection)}?pageSize=${PAGE_SIZE}${pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ''}`;
      const body = (await (await this.call(url, 'GET')).json()) as { documents?: { name: string; fields?: Record<string, Value> }[]; nextPageToken?: string };
      for (const document of body.documents ?? []) {
        documents.push({ id: decodeURIComponent(document.name.split('/').at(-1) ?? ''), data: fromFirestoreFields(document.fields ?? {}) });
      }
      pageToken = body.nextPageToken ?? '';
    } while (pageToken);
    return documents;
  }

  /** Replaces the whole document (no update mask), creating it if needed. */
  async save(collection: string, id: string, data: unknown) {
    await this.call(this.documentUrl(collection, id), 'PATCH', { fields: toFirestoreFields(data as Record<string, unknown>) });
  }

  async remove(collection: string, id: string) {
    await this.call(this.documentUrl(collection, id), 'DELETE');
  }
}

export const METADATA_PROJECT_URL = 'http://metadata.google.internal/computeMetadata/v1/project/project-id';

/** The project this server runs in, from the metadata server (Cloud Run). */
export async function metadataProjectId(fetcher: (url: string, init: { headers: Record<string, string> }) => Promise<{ ok: boolean; status: number; text(): Promise<string> }>) {
  const response = await fetcher(METADATA_PROJECT_URL, { headers: { 'Metadata-Flavor': 'Google' } });
  if (!response.ok) throw new Error(`metadata project request failed (${response.status})`);
  return (await response.text()).trim();
}
