/**
 * One error contract for the whole app. Local failures (storage, permissions, validation)
 * and future API failures are all mapped onto these kinds, so screens decide what to show
 * from `kind` and `retryable` instead of from where the error came from.
 */
export type AppErrorKind =
  | 'offline' // the device has no connection
  | 'network' // a connection exists but the request failed or timed out
  | 'validation' // the user's input needs to change before retrying will help
  | 'permission' // the user or OS denied access, or the session lacks rights
  | 'storage' // saving or loading on this device failed
  | 'server' // the service answered with an error
  | 'unknown';

export type AppErrorOptions = {
  retryable?: boolean;
  /** Field-level problems, keyed by form field, for validation errors. */
  fields?: Record<string, string>;
  /** Stable machine-readable code (from the API or set locally). */
  code?: string;
  status?: number;
  cause?: unknown;
};

const RETRYABLE_BY_DEFAULT: Record<AppErrorKind, boolean> = {
  offline: true,
  network: true,
  validation: false,
  permission: false,
  storage: true,
  server: true,
  unknown: true,
};

export class AppError extends Error {
  readonly kind: AppErrorKind;
  readonly retryable: boolean;
  readonly fields?: Record<string, string>;
  readonly code?: string;
  readonly status?: number;

  constructor(kind: AppErrorKind, message: string, { retryable, fields, code, status, cause }: AppErrorOptions = {}) {
    super(message, { cause });
    this.name = 'AppError';
    this.kind = kind;
    this.retryable = retryable ?? RETRYABLE_BY_DEFAULT[kind];
    this.fields = fields;
    this.code = code;
    this.status = status;
  }
}

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}

type ApiErrorBody = { error?: { code?: unknown; message?: unknown; fields?: unknown } };

function readApiError(body: unknown) {
  const error = (body as ApiErrorBody | undefined)?.error;
  const fields = error?.fields && typeof error.fields === 'object' ? Object.fromEntries(
    Object.entries(error.fields as Record<string, unknown>).filter((entry): entry is [string, string] => typeof entry[1] === 'string'),
  ) : undefined;
  return {
    code: typeof error?.code === 'string' ? error.code : undefined,
    message: typeof error?.message === 'string' ? error.message : undefined,
    fields: fields && Object.keys(fields).length ? fields : undefined,
  };
}

/**
 * Map an HTTP error response onto the app contract. Expects the API's
 * `{ error: { code, message, fields? } }` body but tolerates anything.
 */
export function appErrorFromResponse(status: number, body?: unknown): AppError {
  const { code, message, fields } = readApiError(body);
  if (status === 400 || status === 409 || status === 422) {
    return new AppError('validation', message || 'Some details need another look.', { code, fields, status });
  }
  if (status === 401 || status === 403) return new AppError('permission', message || 'You do not have access to do that.', { code, status });
  if (status === 404) return new AppError('server', message || 'That item could not be found.', { code, status, retryable: false });
  if (status === 408 || status === 429 || status === 502 || status === 503 || status === 504) {
    return new AppError('network', message || 'The service is busy or slow right now.', { code, status });
  }
  return new AppError('server', message || 'Something went wrong on our side.', { code, status, retryable: status >= 500 });
}

/**
 * Normalize anything thrown into an AppError. `isOffline` comes from the device's network
 * state so a failed request while offline reads as "offline", not as a generic failure.
 */
export function toAppError(error: unknown, { isOffline = false, fallback = 'unknown' as AppErrorKind } = {}): AppError {
  if (isAppError(error)) return error;
  const name = (error as { name?: unknown } | null)?.name;
  // fetch rejects with TypeError on connection failure; AbortError/TimeoutError on timeout.
  if (name === 'TypeError' || name === 'AbortError' || name === 'TimeoutError') {
    return isOffline
      ? new AppError('offline', 'You are offline.', { cause: error })
      : new AppError('network', 'The connection failed or timed out.', { cause: error });
  }
  if (isOffline && fallback === 'unknown') return new AppError('offline', 'You are offline.', { cause: error });
  return new AppError(fallback, error instanceof Error ? error.message : 'Something went wrong.', { cause: error });
}

export type ErrorPresentation = {
  /** Short status label shown with the message so meaning never depends on color alone. */
  label: string;
  title: string;
  message: string;
  retryLabel?: string;
};

/**
 * User-facing copy for an error. `action` names what failed ("publish your outfit") and
 * `reassurance` states what was kept ("Your draft is still saved on this device.").
 */
export function describeAppError(error: AppError, { action = 'finish that', reassurance }: { action?: string; reassurance?: string } = {}): ErrorPresentation {
  const kept = reassurance ? ` ${reassurance}` : '';
  switch (error.kind) {
    case 'offline':
      return { label: 'Offline', title: 'You are offline', message: `We could not ${action} without a connection.${kept} Try again once you are back online.`, retryLabel: 'Try again' };
    case 'network':
      return { label: 'Connection problem', title: 'Connection problem', message: `We could not ${action} because the connection failed or was too slow.${kept}`, retryLabel: 'Try again' };
    case 'validation':
      return { label: 'Needs changes', title: 'Check your details', message: `${error.message}${kept}` };
    case 'permission':
      return { label: 'Access needed', title: 'Access needed', message: `${error.message}${kept}` };
    case 'storage':
      return { label: 'Not saved', title: 'Could not save on this device', message: `We could not ${action} because this device's storage did not respond.${kept}`, retryLabel: 'Try again' };
    case 'server':
      return { label: 'Service problem', title: 'Something went wrong', message: `We could not ${action}.${kept}`, retryLabel: error.retryable ? 'Try again' : undefined };
    default:
      return { label: 'Error', title: 'Something went wrong', message: `We could not ${action}.${kept}`, retryLabel: error.retryable ? 'Try again' : undefined };
  }
}
