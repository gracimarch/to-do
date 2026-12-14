/** Get local YYYY-MM-DD accurately avoiding UTC offset shifts */
export function getLocalISODate(date) {
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().split('T')[0];
}

export function getToday() {
  return getLocalISODate(new Date());
}

export function getTomorrow() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return getLocalISODate(d);
}

export function getEndOfWeek(startOfWeek = 'sunday') {
  const d = new Date();
  const day = d.getDay();
  const diff =
    startOfWeek === 'monday'
      ? 7 - (day === 0 ? 7 : day)
      : 6 - day;

  d.setDate(d.getDate() + diff);
  return getLocalISODate(d);
}

export function isOverdue(dateStr) {
  return dateStr < getToday();
}

export function formatTaskDate(dateStr, locale = 'es-AR', todayLabel = 'Hoy', tomorrowLabel = 'Mañana') {
  const today = getToday();
  const tomorrow = getTomorrow();
  if (dateStr === today) return todayLabel;
  if (dateStr === tomorrow) return tomorrowLabel;

  const d = new Date(`${dateStr}T12:00:00`);
  return d.toLocaleDateString(locale, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

export function formatHeaderDate(locale = 'es-AR') {
  const formatted = new Date().toLocaleDateString(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function getGreetingKey() {
  const hour = new Date().getHours();
  if (hour < 12) return 'greetingMorning';
  if (hour < 18) return 'greetingAfternoon';
  return 'greetingEvening';
}

export function getGreetingSubKey() {
  const hour = new Date().getHours();
  if (hour < 12) return 'greetingSubMorning';
  if (hour < 18) return 'greetingSubAfternoon';
  return 'greetingSubEvening';
}
