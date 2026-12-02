import { ERROR_MESSAGES } from './labels.js';

export const TOKEN_KEY = 'onp_token';

export class ApiError extends Error {
  constructor(status, code, message, fields = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token) {
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export function clearToken() {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Ignore storage errors
  }
}

let unauthorizedHandler = null;

export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = fn;
}

/**
 * Wrapper around fetch for all /api/... requests.
 * Throws ApiError({ status, code, message, fields }).
 */
export async function apiFetch(path, options = {}) {
  const {
    method = 'GET',
    body,
    headers: customHeaders = {},
    skipAuthRedirect = false,
  } = options;

  const token = getToken();
  const headers = { ...customHeaders };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let serializedBody = body;
  if (body !== undefined && body !== null && typeof body !== 'string') {
    headers['Content-Type'] = 'application/json';
    serializedBody = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(path, {
      method,
      headers,
      body: serializedBody,
    });
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', ERROR_MESSAGES.network, null);
  }

  let data = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const errObj = data?.error || {};
    const code = errObj.code || (response.status >= 500 ? 'INTERNAL_ERROR' : 'HTTP_ERROR');
    const message =
      errObj.message ||
      (response.status >= 500 ? ERROR_MESSAGES.server : `Request failed (${response.status})`);
    const fields = errObj.fields || null;

    if (response.status === 401 && token && !skipAuthRedirect && unauthorizedHandler) {
      unauthorizedHandler();
    }

    throw new ApiError(response.status, code, message, fields);
  }

  return data;
}
