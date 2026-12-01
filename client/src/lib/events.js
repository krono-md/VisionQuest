export function eventCoversDate(event, iso) {
  if (!event?.startDate || !iso) return false;
  const end = event.endDate || event.startDate;
  return event.startDate <= iso && end >= iso;
}

export function eventHasStarted(event, today) {
  if (!event?.startDate || !today) return false;
  return event.startDate <= today;
}

function formatShortDate(iso) {
  if (!iso) return "";
  const [year, month, day] = iso.split("-").map(Number);
  if (!year || !month || !day) return "";
  return new Date(year, month - 1, day).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: year === new Date().getFullYear() ? undefined : "numeric",
  });
}

export function formatEventDates(event) {
  const start = formatShortDate(event?.startDate);
  if (!start) return "Date to be decided";
  const end = formatShortDate(event?.endDate);
  if (end && end !== start) return start + " – " + end;
  return start;
}
