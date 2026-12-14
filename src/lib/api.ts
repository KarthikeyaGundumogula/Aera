/**
 * src/lib/api.ts
 *
 * Central API client configuration & error interceptor for Aera.
 *
 * The base URL is driven by the VITE_API_URL environment variable:
 *   - Local dev:    VITE_API_URL=http://localhost:8000  (tars in local mode)
 *   - E2E testing:  VITE_API_URL=http://localhost:8080  (tars in test/e2e mode)
 *   - Production:   VITE_API_URL=https://api.framehouse.in  (or equivalent)
 *
 * USAGE:
 *   import { apiUrl, apiFetch, onApiError } from '@/lib/api';
 *
 *   // Listen to all API errors globally
 *   const unbind = onApiError((err) => console.log(err.message));
 *
 *   // Perform API call — response.apiError holds structured error details if !res.ok
 *   const response = await apiFetch('/profiles/me');
 *   if (!response.ok) {
 *     console.log(response.apiError?.message);
 *   }
 */

// ─── Base URL ─────────────────────────────────────────────────────────────────

const API_BASE_URL: string =
  (import.meta.env.VITE_API_URL as string | undefined) ?? '';

/**
 * Builds a full API URL by appending a path to the base URL.
 *
 * Automatically handles mobile / local network testing (e.g. browsing http://192.168.x.x:3000):
 * - If VITE_API_URL is configured to localhost / 127.0.0.1, mobile devices on the same WiFi
 *   cannot reach `localhost:8000` because `localhost` refers to the mobile phone itself.
 * - When accessed from a remote device on the LAN (hostname is not 'localhost' or '127.0.0.1'),
 *   and base points to a local dev server, we route requests through the current origin
 *   (the Vite dev server proxy), ensuring seamless access, valid session cookies, and zero CORS errors.
 *
 * @param path - API path starting with `/`, e.g. `/auth/login`
 * @returns Full URL string, e.g. `http://localhost:8000/auth/login`
 */
export function apiUrl(path: string): string {
  let base = API_BASE_URL.endsWith('/') ? API_BASE_URL.slice(0, -1) : API_BASE_URL;

  if (typeof window !== 'undefined' && window.location?.hostname) {
    const currentHost = window.location.hostname;
    const isLoopback = currentHost === 'localhost' || currentHost === '127.0.0.1';

    // If testing on a mobile device or other computer on the same local network
    if (!isLoopback && /:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(base)) {
      // Route through the current origin (Vite proxy on port 3000)
      base = window.location.origin;
    }
  }

  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${base}${normalizedPath}`;
}

// ─── Types & Global Error Interceptor ─────────────────────────────────────────

export interface ApiErrorDetail {
  path: string;
  url: string;
  method: string;
  status?: number;
  statusText?: string;
  message: string;
  errorData?: unknown;
  timestamp: string;
  networkError?: Error;
  authBlocked?: boolean;
}

export type ToastVariant = 'info' | 'success' | 'error';

export interface AppToastDetail {
  id: number;
  message: string;
  variant: ToastVariant;
}

let nextToastId = 1;

/**
 * Displays a concise toast feedback notification via GlobalToast.
 */
export function showToast(message: string, variant: ToastVariant = 'info'): void {
  if (typeof window === 'undefined' || !message.trim()) return;
  window.dispatchEvent(
    new CustomEvent<AppToastDetail>('aera:toast', {
      detail: { id: nextToastId++, message: message.trim(), variant },
    })
  );
}

export type ApiErrorListener = (error: ApiErrorDetail) => void;

const errorListeners = new Set<ApiErrorListener>();

/**
 * Register a global listener to be called whenever any API request fails
 * (either a non-2xx HTTP response or a network exception).
 *
 * Returns an unbind function.
 */
export function onApiError(listener: ApiErrorListener): () => void {
  errorListeners.add(listener);
  return () => {
    errorListeners.delete(listener);
  };
}

/**
 * Response object augmented with parsed API error metadata on non-OK responses.
 */
export interface ApiResponse extends Response {
  apiError?: ApiErrorDetail;
}

// ─── Fetch Wrapper ─────────────────────────────────────────────────────────────

const DEFAULT_OPTIONS: RequestInit = {
  credentials: 'include',
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
};

const INTERNAL_LEAK_PATTERN =
  /(<\/?[a-z!]|sqlx|postgres|pg_|database error|admins table|serialize|deserialize|serde|panic|backtrace|stack trace|traceback|typeerror:|referenceerror:|syntaxerror:|econnrefused|localhost:\d|127\.0\.0\.1|\.rs:\d|failed to deserialize|requested resource was not found|resource not found|record with this identifier or unique property already exists)/i;

/**
 * Filters raw backend/proxy/exception messages so internal stack traces, HTML error
 * pages, DB internals, or Rust type errors are never surfaced to users.
 */
export function sanitizeServerMessage(
  raw: unknown,
  fallback: string,
  status?: number
): string {
  if (status !== undefined && status >= 500) {
    return fallback;
  }
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.replace(/\s+/g, ' ').trim();
  if (!trimmed || trimmed.length > 220) return fallback;
  if (INTERNAL_LEAK_PATTERN.test(trimmed)) return fallback;
  return trimmed;
}

function statusFallbackMessage(status?: number, defaultFallback = 'Request failed. Please try again.'): string {
  switch (status) {
    case 400:
      return 'Invalid request. Please check your input and try again.';
    case 401:
      return 'Please sign in to continue.';
    case 403:
      return 'You do not have permission to perform this action.';
    case 404:
      return "We couldn't find what you were looking for.";
    case 409:
      return 'Already exists';
    case 422:
      return 'Please check the submitted details and try again.';
    case 429:
      return 'Too many requests. Please wait a moment and try again.';
    default:
      if (status !== undefined && status >= 500) {
        return 'Something went wrong on our end. Please try again later.';
      }
      return defaultFallback;
  }
}

/**
 * Helper function to extract a safe, human-readable error message from a JSON error payload.
 */
function extractErrorMessage(data: unknown, fallback: string, status?: number): string {
  if (!data || typeof data !== 'object') return fallback;
  const obj = data as Record<string, unknown>;
  const candidates = [obj.message, obj.error, obj.detail, obj.msg];
  for (const candidate of candidates) {
    if (typeof candidate === 'string' && candidate.trim()) {
      return sanitizeServerMessage(candidate, fallback, status);
    }
  }
  if (Array.isArray(obj.errors) && obj.errors.length > 0) {
    const first = obj.errors.find((e): e is string => typeof e === 'string' && e.trim().length > 0);
    if (first) return sanitizeServerMessage(first, fallback, status);
  }
  return fallback;
}

/**
 * Extracts a safe user-facing error message from an ApiResponse, hiding internal
 * details and non-JSON/5xx payloads behind a clean fallback.
 */
export function getSafeApiErrorMessage(
  res: ApiResponse | null | undefined,
  fallback = 'Something went wrong. Please try again.'
): string {
  if (!res) return fallback;
  const safeDefault = statusFallbackMessage(res.status, fallback);
  if (res.apiError?.message) {
    return sanitizeServerMessage(res.apiError.message, safeDefault, res.status);
  }
  return safeDefault;
}

/**
 * Returns true if the failed response was blocked locally because the user is signed out
 * (in which case AuthRequiredToast already displayed the sign-in prompt).
 */
export function isAuthGuardBlocked(res: ApiResponse | null | undefined): boolean {
  return Boolean(res?.apiError?.authBlocked);
}

/**
 * Parses and dispatches API errors to listeners and window events.
 */
async function processApiError(
  path: string,
  url: string,
  method: string,
  res?: Response,
  networkErr?: Error
): Promise<ApiErrorDetail> {
  const safeFallback = res
    ? statusFallbackMessage(res.status)
    : 'Unable to reach the server. Please check your connection.';
  let message = safeFallback;
  let errorData: unknown = null;

  if (res) {
    try {
      const clone = res.clone();
      const text = await clone.text();
      try {
        const json = JSON.parse(text);
        errorData = json;
        message = extractErrorMessage(json, safeFallback, res.status);
      } catch {
        // Non-JSON responses (e.g. proxy HTML pages or plain-text rejections) must not leak to UI
        message = safeFallback;
      }
    } catch {
      // Ignore cloning/text parsing failures
    }
  }

  const errorDetail: ApiErrorDetail = {
    path,
    url,
    method,
    status: res?.status,
    statusText: res?.statusText,
    message,
    errorData,
    timestamp: new Date().toISOString(),
    networkError: networkErr,
  };

  console.warn(`[API Error] ${method} ${path}${res ? ` (${res.status})` : ' [Network Failure]'}: ${message}`);

  // Dispatch custom DOM event if running in browser
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent<ApiErrorDetail>('aera:api-error', { detail: errorDetail })
    );
  }

  // Notify registered callbacks
  errorListeners.forEach((listener) => {
    try {
      listener(errorDetail);
    } catch (e) {
      console.error('[API Error Listener Error]', e);
    }
  });

  return errorDetail;
}

// ─── Auth Session Guard ───────────────────────────────────────────────────────

let isAuthenticatedSession = false;

/**
 * Syncs the current authentication state from AuthContext so `apiFetch` can
 * block unauthenticated mutation requests before they leave the browser.
 */
export function setAuthenticatedState(authenticated: boolean): void {
  isAuthenticatedSession = authenticated;
}

export interface AuthRequiredDetail {
  operation: string;
  path: string;
  method: string;
  message: string;
}

function describeMutationOperation(path: string, method: string): string {
  const clean = path.split('?')[0].toLowerCase();

  if (clean.includes('/add_reaction')) return 'React to Post';
  if (clean.includes('/remove_reaction')) return 'Remove Reaction';
  if (clean.includes('/save_wall_post')) return 'Save Wall Post';
  if (clean.includes('/unsave_wall_post')) return 'Unsave Wall Post';
  if (clean.includes('/save_work')) return 'Save Work';
  if (clean.includes('/unsave_work')) return 'Unsave Work';
  if (clean.includes('/save_recommendation')) return 'Save Recommendation';
  if (clean.includes('/unsave_recommendation')) return 'Unsave Recommendation';
  if (clean.includes('/favorite_artist')) return 'Favorite Artist';
  if (clean.includes('/unfavorite_artist')) return 'Unfavorite Artist';
  if (clean.includes('/favorite_original')) return 'Favorite Original';
  if (clean.includes('/unfavorite_original')) return 'Unfavorite Original';
  if (clean.includes('/new/wall_post')) return 'Post to Wall';
  if (clean.includes('/delete/wall_post')) return 'Delete Wall Post';
  if (clean.includes('/artists/wall_post/') && clean.includes('/gifs')) return method === 'DELETE' ? 'Remove GIF' : 'Post GIF';
  if (clean.includes('/update_stage')) return 'Update Profile';
  if (clean.includes('/recommendations/new')) return 'Write Recommendation';
  if (clean.includes('/recommendations/') && clean.includes('/delete')) return 'Delete Recommendation';
  if (clean.includes('/recommendations/') && clean.includes('/boost')) return 'Boost Recommendation';
  if (clean.includes('/library/new')) return 'Add to Library';
  if (clean.includes('/library/') && clean.includes('/update')) return 'Update Library Entry';
  if (clean.includes('/library/') && clean.includes('/delete')) return 'Delete Library Entry';
  if (clean.includes('/works/new')) return 'Publish Work';
  if (clean.includes('/works/') && clean.includes('/update')) return 'Update Work';
  if (clean.includes('/works/') && clean.includes('/delete')) return 'Delete Work';
  if (clean.includes('/works/') && clean.includes('/star')) return 'Star Work';
  if (clean.includes('/works/') && clean.includes('/gifs')) return method === 'DELETE' ? 'Remove GIF' : 'Post GIF';
  if (clean.includes('/sets/new')) return 'Create Set';
  if (clean.includes('/new/discussion')) return 'Start Discussion';
  if (clean.includes('/new/comment')) return 'Post Comment';
  if (clean.includes('/delete/discussion_post')) return 'Delete Discussion';
  if (clean.includes('/delete/comment')) return 'Delete Comment';
  if (clean.includes('/originals/new')) return 'Create Original';
  if (clean.includes('/originals/') && clean.includes('/update')) return 'Update Original';
  if (clean.includes('/festivals/')) return 'Update Festival';

  if (method === 'DELETE') return 'Delete Item';
  if (method === 'PUT' || method === 'PATCH') return 'Update Item';
  return 'Submit Action';
}

// ─── Refresh Token Queue & Flow ───────────────────────────────────────────────

let refreshPromise: Promise<boolean> | null = null;

/**
 * Executes a token refresh request against the backend.
 * Uses native fetch to avoid recursion.
 * On success, backend sets new rotated auth_token and refresh_token cookies.
 */
async function performTokenRefresh(): Promise<boolean> {
  try {
    const refreshUrl = apiUrl('/auth/refresh');
    const res = await fetch(refreshUrl, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (res.ok) {
      return true;
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('aera:auth-expired'));
    }
    return false;
  } catch (err) {
    console.warn('[apiFetch] Token refresh network error:', err);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('aera:auth-expired'));
    }
    return false;
  }
}

/**
 * Deduplicates in-flight refresh requests to ensure only one token rotation
 * call executes at a time, preventing token replay rejections.
 */
function requestTokenRefresh(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = performTokenRefresh().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

/**
 * Typed API fetch wrapper.
 *
 * Wraps native `fetch` with:
 *   - Base URL resolution (`VITE_API_URL`)
 *   - Cookie credential forwarding (`credentials: 'include'`)
 *   - Content-Type JSON header
 *   - Automatic 401 refresh token rotation & request replay
 *   - Automatic error intercepting & parsing for non-2xx responses and network failures
 *
 * @param path    - API path relative to base URL
 * @param options - Optional RequestInit overrides (method, body, headers, etc.)
 * @param isRetry - Internal flag preventing infinite retry loops
 * @returns Response object carrying optional `.apiError` property if !res.ok
 */
export async function apiFetch(
  path: string,
  options?: RequestInit,
  isRetry = false
): Promise<ApiResponse> {
  const url = apiUrl(path);
  const method = (options?.method ?? 'GET').toUpperCase();
  const isReadOnly = method === 'GET' || method === 'HEAD' || method === 'OPTIONS';
  const isAuthEndpoint = /^\/?auth\//i.test(path);
  const hasAdminSession =
    typeof sessionStorage !== 'undefined' &&
    Boolean(sessionStorage.getItem('tars_admin_session'));

  // Block all non-read-only, non-auth requests when the user is not logged in
  if (!isReadOnly && !isAuthEndpoint && !isAuthenticatedSession && !hasAdminSession) {
    const operation = describeMutationOperation(path, method);
    const message = `You are not logged in to perform "${operation}"`;

    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent<AuthRequiredDetail>('aera:auth-required', {
          detail: { operation, path, method, message },
        })
      );
    }

    const blockedResponse: ApiResponse = new Response(
      JSON.stringify({ success: false, error: message }),
      {
        status: 401,
        statusText: 'Unauthorized',
        headers: { 'Content-Type': 'application/json' },
      }
    );

    blockedResponse.apiError = {
      path,
      url,
      method,
      status: 401,
      statusText: 'Unauthorized',
      message,
      timestamp: new Date().toISOString(),
      authBlocked: true,
    };

    return blockedResponse;
  }

  const mergedOptions: RequestInit = {
    ...DEFAULT_OPTIONS,
    ...options,
    headers: {
      ...DEFAULT_OPTIONS.headers,
      ...(options?.headers ?? {}),
    },
  };

  try {
    const response: ApiResponse = await fetch(url, mergedOptions);

    // If 401 Unauthorized occurs on a non-auth endpoint, attempt token refresh and replay once
    if (response.status === 401 && !isRetry && !/^\/?auth\//i.test(path)) {
      const refreshed = await requestTokenRefresh();
      if (refreshed) {
        return await apiFetch(path, options, true);
      }
    }

    if (!response.ok) {
      const errorDetail = await processApiError(path, url, method, response);
      response.apiError = errorDetail;
    }

    return response;
  } catch (err: any) {
    const networkErr = err instanceof Error ? err : new Error(String(err));
    await processApiError(path, url, method, undefined, networkErr);
    throw err;
  }
}
