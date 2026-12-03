// The session itself is an httpOnly cookie the page can never read. This
// readable twin is only a CSRF token: the server compares it with the header
// below, and a cross-site request cannot read it to send a matching copy.
const CSRF_COOKIE = "vq_csrf";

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

// Kept for a token left behind by the older localStorage build.
export function clearToken() {
  try {
    localStorage.removeItem("visionquest-token");
  } catch {

  }
}

// The server needs the browser's zone to decide when the user's day starts and ends.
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
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers,
      // Send and store the session cookies; this also keeps the API usable
      // when the client runs on its own dev origin behind the Vite proxy.
      credentials: "same-origin",
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError("Cannot reach the VisionQuest server. Is it running?", 0);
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
  addEventPhoto: (id, body) => request(`/events/${id}/photos`, { method: "POST", body }),
  deleteEventPhoto: (id, photoId) =>
    request(`/events/${id}/photos/${photoId}`, { method: "DELETE" }),
  setEventCover: (id, photoId) =>
    request(`/events/${id}/photos/${photoId}/cover`, { method: "PATCH" }),
};
