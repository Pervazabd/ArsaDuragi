const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "/api"
).replace(/\/+$/, "");

const SESSION_KEY = "arsaDuragi.session";

// The refresh token lives in an HttpOnly cookie set by the API (JavaScript cannot read it, so an XSS bug
// cannot steal it). This header asks the API for that cookie mode; credentials: "include" sends the cookie.
const AUTH_COOKIE_OPTIONS = {
  headers: { "X-Auth-Cookie": "1" },
  credentials: "include",
};

let refreshPromise = null;

export class ApiError extends Error {
  constructor(message, status, errors = []) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
  }
}

export function getSession() {
  try {
    const value = localStorage.getItem(SESSION_KEY);
    return value ? JSON.parse(value) : null;
  } catch {
    localStorage.removeItem(SESSION_KEY);
    window.dispatchEvent(new Event("arsaDuragi:sessionChanged"));
    return null;
  }
}

export function saveSession(authData) {
  if (!authData?.accessToken) {
    throw new Error("Backend authentication response is incomplete.");
  }

  // No refreshToken here on purpose: it stays in the HttpOnly cookie.
  const session = {
    userId: authData.userId,
    fullName: authData.fullName,
    email: authData.email,
    roles: authData.roles ?? [],
    accessToken: authData.accessToken,
    accessTokenExpiresAt: authData.accessTokenExpiresAt,
    refreshTokenExpiresAt: authData.refreshTokenExpiresAt,
  };

  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  window.dispatchEvent(new Event("arsaDuragi:sessionChanged"));
  return session;
}

/** Keeps the stored session (shown in the navbar) in step after the profile was edited. */
export function updateStoredProfile(profile) {
  const session = getSession();
  if (!session) return;

  localStorage.setItem(
    SESSION_KEY,
    JSON.stringify({
      ...session,
      fullName: profile.fullName ?? session.fullName,
      email: profile.email ?? session.email,
      roles: profile.roles ?? session.roles,
    })
  );
  window.dispatchEvent(new Event("arsaDuragi:sessionChanged"));
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY);
  window.dispatchEvent(new Event("arsaDuragi:sessionChanged"));
}

async function readResponse(response) {
  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get("content-type") || "";

  if (!contentType.includes("application/json")) {
    return null;
  }

  return response.json();
}

function createApiError(response, result) {
  return new ApiError(
    result?.message || `Request failed (${response.status}).`,
    response.status,
    result?.errors ?? []
  );
}

/** A refused refresh (bad, expired or reused token) ends the session; a network or server error does not. */
function isAuthFailure(error) {
  return error instanceof ApiError && [400, 401, 403].includes(error.status);
}

/**
 * Tabs share one refresh-token cookie. Two tabs refreshing at once would send the same token twice, and the API
 * treats a reused token as theft. The Web Locks API lets only one tab refresh at a time; the others then pick up
 * the new access token it stored. (Browsers without it simply run the task.)
 */
function withRefreshLock(task) {
  if (typeof navigator !== "undefined" && navigator.locks?.request) {
    return navigator.locks.request("arsaDuragi.refresh", task);
  }
  return task();
}

async function refreshAccessToken(staleToken) {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = withRefreshLock(async () => {
    const session = getSession();

    if (!session) {
      throw new ApiError("Your session has expired. Please log in again.", 401);
    }

    // Another tab may have refreshed while this one was waiting for the lock: use its token.
    if (session.accessToken && session.accessToken !== staleToken && !tokenExpiresSoon(session.accessToken)) {
      return session.accessToken;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          ...AUTH_COOKIE_OPTIONS.headers,
        },
        // Sessions saved before the cookie change still hold the token: send it once, the API then sets the cookie.
        body: JSON.stringify(session.refreshToken ? { refreshToken: session.refreshToken } : {}),
      });

      const result = await readResponse(response);

      if (!response.ok || !result?.success || !result?.data) {
        throw createApiError(response, result);
      }

      const updatedSession = saveSession({
        ...session,
        ...result.data,
      });

      return updatedSession.accessToken;
    } catch (error) {
      // Offline or a server hiccup: keep the session, the next request simply tries again.
      if (isAuthFailure(error)) {
        clearSession();
      }
      throw error;
    }
  }).finally(() => {
    refreshPromise = null;
  });

  return refreshPromise;
}

async function sendRequest(path, options, token) {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const headers = new Headers(options.headers || {});

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  let body = options.body;

  if (
    body !== undefined &&
    body !== null &&
    !(body instanceof FormData) &&
    typeof body !== "string"
  ) {
    headers.set("Content-Type", "application/json");
    body = JSON.stringify(body);
  }

  return fetch(`${API_BASE_URL}${normalizedPath}`, {
    ...options,
    headers,
    body,
  });
}

// Refresh a little before the real expiry, so a request never leaves with a token that dies on the way.
const EXPIRY_MARGIN_MS = 30_000;

/** True when the JWT's "exp" claim is in the past or about to be. Unreadable tokens count as still valid. */
export function tokenExpiresSoon(token, now = Date.now()) {
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const { exp } = JSON.parse(atob(payload));
    return typeof exp === "number" && exp * 1000 - now < EXPIRY_MARGIN_MS;
  } catch {
    return false;
  }
}

export async function apiRequest(path, options = {}) {
  const {
    auth = true,
    retry = true,
    ...fetchOptions
  } = options;

  const isRefreshEndpoint = path.includes("/auth/refresh");
  const isLogoutEndpoint = path.includes("/auth/logout");

  const initialSession = getSession();
  let originalToken = auth ? initialSession?.accessToken : null;

  // An expired access token would only earn a 401 (a red error in the console) before being refreshed:
  // refresh first instead. Parallel requests share the one refresh (refreshPromise).
  if (originalToken && retry && !isRefreshEndpoint && !isLogoutEndpoint && tokenExpiresSoon(originalToken)) {
    originalToken = await refreshAccessToken(originalToken);
  }

  let response = await sendRequest(path, fetchOptions, originalToken);

  if (
    response.status === 401 &&
    auth &&
    retry &&
    originalToken &&
    !isRefreshEndpoint &&
    !isLogoutEndpoint
  ) {
    const currentSession = getSession();
    let newToken;

    if (currentSession?.accessToken !== originalToken) {
      newToken = currentSession?.accessToken;
    } else {
      newToken = await refreshAccessToken(originalToken);
    }

    if (newToken) {
      response = await sendRequest(path, fetchOptions, newToken);
    }
  }

  const result = await readResponse(response);

  if (!response.ok || result?.success === false) {
    throw createApiError(response, result);
  }

  return result?.data ?? null;
}

export async function login(credentials) {
  const data = await apiRequest("/auth/login", {
    method: "POST",
    auth: false,
    body: credentials,
    ...AUTH_COOKIE_OPTIONS,
  });

  return saveSession(data);
}

export function getMyProfile() {
  return apiRequest("/users/me");
}

export function updateMyProfile(profile) {
  return apiRequest("/users/me", {
    method: "PUT",
    body: profile,
  });
}

export function changeMyPassword(passwords) {
  return apiRequest("/users/me/password", {
    method: "PUT",
    body: passwords,
  });
}

export function requestEmailChange(newEmail) {
  return apiRequest("/users/me/email/request-change", {
    method: "POST",
    body: { newEmail },
  });
}

export function confirmEmailChange(newEmail, code) {
  return apiRequest("/users/me/email/confirm", {
    method: "POST",
    body: { newEmail, code },
  });
}

/** Deletes (anonymizes) the signed-in account, then ends the local session. */
export async function deleteMyAccount(password) {
  await apiRequest("/users/me", { method: "DELETE", body: { password } });
  await logout();
}

export async function register(userData) {
  const data = await apiRequest("/auth/register", {
    method: "POST",
    auth: false,
    body: userData,
    ...AUTH_COOKIE_OPTIONS,
  });

  return saveSession(data);
}

export function requestRegistrationVerification(email) {
  return apiRequest("/auth/register/request-verification", {
    method: "POST",
    auth: false,
    body: { email },
  });
}

/** Step 2 of registration: checks the code without using it up. */
export function verifyRegistrationCode(email, code) {
  return apiRequest("/auth/register/verify-code", {
    method: "POST",
    auth: false,
    body: { email, code },
  });
}

/** Step 2 of the password reset: checks the code without using it up. */
export function verifyPasswordResetCode(email, code) {
  return apiRequest("/auth/reset-password/verify-code", {
    method: "POST",
    auth: false,
    body: { email, code },
  });
}

export function requestPasswordReset(email) {
  return apiRequest("/auth/forgot-password", {
    method: "POST",
    auth: false,
    body: { email },
  });
}

export function resetPassword(resetData) {
  return apiRequest("/auth/reset-password", {
    method: "POST",
    auth: false,
    body: resetData,
  });
}

export async function logout() {
  const session = getSession();

  try {
    if (session) {
      await apiRequest("/auth/logout", {
        method: "POST",
        auth: false,
        retry: false,
        body: session.refreshToken ? { refreshToken: session.refreshToken } : {},
        ...AUTH_COOKIE_OPTIONS,
      });
    }
  } catch {
    // The local session is cleared anyway; an expired cookie is not an error for the user.
  } finally {
    clearSession();
  }
}

export function getMyFavoriteIds() {
  return apiRequest("/favorites/ids");
}

export function getMyFavorites(page = 1, pageSize = 50) {
  return apiRequest(`/favorites?page=${page}&pageSize=${pageSize}`);
}

export function addFavorite(propertyId) {
  return apiRequest(`/favorites/${propertyId}`, { method: "POST" });
}

export function removeFavorite(propertyId) {
  return apiRequest(`/favorites/${propertyId}`, { method: "DELETE" });
}
