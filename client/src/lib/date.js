// Date helpers — all dates are stored as local "YYYY-MM-DD" strings

export function toISO(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function todayISO() {
  return toISO(new Date());
}

export function isoDaysAgo(days) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return toISO(d);
}

export function isoDaysFromNow(days) {
  return isoDaysAgo(-days);
}

// Whole days from `fromISO` to `toISO` (positive when toISO is later)
export function dayDiff(fromISO, toISO) {
  const from = new Date(`${fromISO}T12:00:00`);
  const to = new Date(`${toISO}T12:00:00`);
  return Math.round((to - from) / 86400000);
}

// ISO week key like "2026-W46" (used for weekly task streaks)
export function weekKey(iso) {
  const d = new Date(`${iso}T12:00:00`);
  const target = new Date(d);
  const dayNr = (d.getDay() + 6) % 7; // Mon=0 .. Sun=6
  target.setDate(target.getDate() - dayNr + 3); // this week's Thursday

  const firstThursday = new Date(target.getFullYear(), 0, 4);
  const firstDayNr = (firstThursday.getDay() + 6) % 7;
  firstThursday.setDate(firstThursday.getDate() - firstDayNr + 3);

  const week = 1 + Math.round((target - firstThursday) / (7 * 86400000));
  return `${target.getFullYear()}-W${String(week).padStart(2, "0")}`;
}

export function formatDate(iso) {
  if (!iso) return "";
  const d = new Date(`${iso}T12:00:00`);
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function formatDateLong(iso) {
  if (!iso) return "";
  const d = new Date(`${iso}T12:00:00`);
  return d.toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

export function formatRange(startISO, endISO) {
  if (!startISO) return "";
  if (!endISO || startISO === endISO) return formatDate(startISO);
  return `${formatDate(startISO)} – ${formatDate(endISO)}`;
}

export function greeting(date = new Date()) {
  const h = date.getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}
