import { OFFSET_PATTERN } from "./calendar.js";

export const MAX_SESSIONS = 5;
export const SESSION_TOUCH_MS = 60_000;

export function clientIp(req) {
  return req.ip ?? req.socket?.remoteAddress ?? "unknown";
}

function describeAgent(agent) {
  if (!agent) return "Unknown device";
  const browser = /Edg\//.test(agent)
    ? "Edge"
    : /OPR\//.test(agent)
      ? "Opera"
      : /Firefox\//.test(agent)
        ? "Firefox"
        : /Chrome\//.test(agent)
          ? "Chrome"
          : /Safari\//.test(agent)
            ? "Safari"
            : "Browser";
  const os = /Windows/.test(agent)
    ? "Windows"
    : /Android/.test(agent)
      ? "Android"
      : /iPhone|iPad|iOS/.test(agent)
        ? "iOS"
        : /Mac OS X/.test(agent)
          ? "Mac"
          : /Linux/.test(agent)
            ? "Linux"
            : "";
  return [browser, os].filter(Boolean).join(" on ");
}

export function sessionMeta(req, extra = {}) {
  const agent = String(req.get("user-agent") ?? "").slice(0, 400);
  return {
    userAgent: agent,
    device: describeAgent(agent),
    ip: clientIp(req),
    ...extra,
  };
}

function offsetMinutesOf(value) {
  const match = OFFSET_PATTERN.exec(String(value ?? ""));
  if (!match) return null;
  const total = Number(match[2]) * 60 + Number(match[3]);
  return match[1] === "-" ? -total : total;
}

export function zoneOffsetMinutes(nullable) {
  if (!nullable) return null;
  if (nullable.offset) return offsetMinutesOf(nullable.offset);
  if (nullable.timeZone) {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: nullable.timeZone,
      timeZoneName: "longOffset",
    }).formatToParts(new Date());
    const name = parts.find((part) => part.type === "timeZoneName")?.value ?? "GMT";
    if (name === "GMT") return 0;
    return offsetMinutesOf(name.slice(3));
  }
  return null;
}

export function dayJumpedBy(session, offset) {
  if (offset === null || offset === undefined) return false;
  const known = session?.zoneOffset;
  if (typeof known !== "number") return false;
  return Math.abs(known - offset) >= 18 * 60;
}

function resetCount(session) {
  if (!(session?.resetAt instanceof Date)) return 0;
  return session.resetAt.getTime() > Date.now() ? session.resets ?? 0 : 0;
}

export function nextSessionState(session, offset) {
  if (offset === null || offset === undefined) return { zoneOffset: session?.zoneOffset };
  const jumped = dayJumpedBy(session, offset);
  const resets = jumped ? resetCount(session) + 1 : resetCount(session);
  return {
    zoneOffset: offset,
    ...(jumped ? { resets, resetAt: new Date(Date.now() + 24 * 60 * 60 * 1000) } : {}),
  };
}
