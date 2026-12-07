const CSRF_COOKIE = "vq_csrf";
const REQUEST_TIMEOUT_MS = 20000;

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

function readCookie(name) {
  try {
    for (const part of document.cookie.split(";")) {
      const index = part.indexOf("=");
      if (index === -1) continue;
      if (part.slice(0, index).trim() !== name) continue;
      return decodeURIComponent(part.slice(index + 1).trim());
    }
  } catch {
    return null;
  }
  return null;
}

export function hasCsrfToken() {
  return Boolean(readCookie(CSRF_COOKIE));
}

export function clearToken() {
  try {
    localStorage.removeItem("visionquest-token");
  } catch {

  }
}

function timeZoneHeader() {
  try {
    const offset = -new Date().getTimezoneOffset();
    const sign = offset < 0 ? "-" : "+";
    const hours = String(Math.floor(Math.abs(offset) / 60)).padStart(2, "0");
    const minutes = String(Math.abs(offset) % 60).padStart(2, "0");
    return `${sign}${hours}:${minutes}`;
  } catch {
    return null;
  }
}

async function request(path, { method = "GET", body, auth = true } = {}) {
  const headers = { "content-type": "application/json" };
  const zone = timeZoneHeader();
  if (zone) headers["x-vq-timezone"] = zone;
  if (auth) {
    const csrf = readCookie(CSRF_COOKIE);
    if (csrf) headers["x-vq-csrf"] = csrf;
  }

  let response;
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), REQUEST_TIMEOUT_MS);
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers,
      credentials: "same-origin",
      signal: abort.signal,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    if (abort.signal.aborted) {
      throw new ApiError("The server took too long to answer. Try again.", 0);
    }
    throw new ApiError("Cannot reach the VisionQuest server. Is it running?", 0);
  } finally {
    clearTimeout(timer);
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(data?.error ?? "The server could not handle that request.", response.status);
  }
  return data;
}

export const api = {
  register: (body) => request("/auth/register", { method: "POST", body, auth: false }),
  login: (body) => request("/auth/login", { method: "POST", body, auth: false }),
  loginDemo: () => request("/auth/demo", { method: "POST", body: {}, auth: false }),
  requestPasswordReset: (email) =>
    request("/auth/password/forgot", { method: "POST", body: { email }, auth: false }),
  resetPassword: (body) => request("/auth/password/reset", { method: "POST", body, auth: false }),
  logout: () => request("/auth/logout", { method: "POST" }),
  session: () => request("/auth/session"),

  updateProfile: (body) => request("/me", { method: "PATCH", body }),
  updatePreferences: (body) => request("/me/preferences", { method: "PATCH", body }),
  updateAvatar: (avatar) => request("/me/avatar", { method: "PATCH", body: { avatar } }),
  updateJourney: (characterId) => request("/me/journey", { method: "PATCH", body: { characterId } }),
  deleteAccount: () => request("/me", { method: "DELETE" }),

  createTask: (body) => request("/tasks", { method: "POST", body }),
  updateTask: (id, body) => request(`/tasks/${id}`, { method: "PATCH", body }),
  deleteTask: (id) => request(`/tasks/${id}`, { method: "DELETE" }),
  toggleTask: (id) => request(`/tasks/${id}/toggle`, { method: "POST" }),

  createEvent: (body) => request("/events", { method: "POST", body }),
  updateEvent: (id, body) => request(`/events/${id}`, { method: "PATCH", body }),
  toggleEventItem: (id, itemId) =>
    request(`/events/${id}/items/${itemId}/toggle`, { method: "POST" }),
  addEventItem: (id, item) => request(`/events/${id}/items`, { method: "POST", body: item }),
  updateEventItem: (id, itemId, body) =>
    request(`/events/${id}/items/${itemId}`, { method: "PATCH", body }),
  removeEventItem: (id, itemId) =>
    request(`/events/${id}/items/${itemId}`, { method: "DELETE" }),
  deleteEvent: (id) => request(`/events/${id}`, { method: "DELETE" }),
  deleteAllEvents: () => request("/events", { method: "DELETE" }),
  addEventPhoto: (id, body) => request(`/events/${id}/photos`, { method: "POST", body }),
  deleteEventPhoto: (id, photoId) =>
    request(`/events/${id}/photos/${photoId}`, { method: "DELETE" }),
};
