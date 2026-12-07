import { toISO } from "../../client/src/lib/date.js";

export const OFFSET_PATTERN = /^([+-])(\d{2}):?(\d{2})$/;
export const MAX_ZONE_DRIFT_MINUTES = 14 * 60;

function parseOffset(value) {
  const match = OFFSET_PATTERN.exec(String(value ?? ""));
  if (!match) return null;
  const hours = Number(match[2]);
  const minutes = Number(match[3]);
  if (hours > 14 || minutes > 59 || hours * 60 + minutes > 14 * 60) return null;
  return { sign: match[1], total: hours * 60 + minutes };
}

export function requestTimeZone(req) {
  const header = String(req.get("x-vq-timezone") ?? "").trim();
  if (!header) return null;
  if (parseOffset(header)) return { offset: header };
  if (OFFSET_PATTERN.test(header)) return null;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: header });
    return { timeZone: header };
  } catch {
    return null;
  }
}

function offsetMinutes(date, offset) {
  const parsed = parseOffset(offset);
  if (!parsed) return 0;
  return parsed.sign === "-" ? -parsed.total : parsed.total;
}

function shifted(date, offset) {
  return new Date(date.getTime() + offsetMinutes(date, offset) * 60 * 1000);
}

function zoneParts(date, timeZone) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return { year: Number(values.year), month: Number(values.month), day: Number(values.day) };
}

export function userToday(zone = null, now = new Date()) {
  if (!zone) return toISO(now);
  if (zone.offset) return shifted(now, zone.offset).toISOString().slice(0, 10);
  try {
    const { year, month, day } = zoneParts(now, zone.timeZone);
    return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  } catch {
    return toISO(now);
  }
}

export function userWeekday(zone = null, now = new Date()) {
  if (!zone) return now.getDay();
  if (zone.offset) return shifted(now, zone.offset).getUTCDay();
  try {
    const { year, month, day } = zoneParts(now, zone.timeZone);
    return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  } catch {
    return now.getDay();
  }
}

export function withToday(req, user) {
  if (!user) return user;
  return { ...user, today: userToday(requestTimeZone(req)) };
}
