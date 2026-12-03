import { toISO } from "../../client/src/lib/date.js";

const OFFSET_PATTERN = /^([+-])(\d{2}):?(\d{2})$/;

// Quest days roll over at the user's local midnight, so the client sends its
// UTC offset (like "+05:30") or IANA zone with every date-sensitive request.
export function requestTimeZone(req) {
  const header = String(req.get("x-vq-timezone") ?? "").trim();
  if (!header) return null;
  if (OFFSET_PATTERN.test(header)) return { offset: header };
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: header });
    return { timeZone: header };
  } catch {
    return null;
  }
}

function offsetMinutes(date, offset) {
  const match = OFFSET_PATTERN.exec(offset);
  if (!match) return 0;
  const total = Number(match[2]) * 60 + Number(match[3]);
  return match[1] === "-" ? -total : total;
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
