export function eventCoversDate(event, iso) {
  if (!event?.startDate || !iso) return false;
  const end = event.endDate || event.startDate;
  return event.startDate <= iso && end >= iso;
}
