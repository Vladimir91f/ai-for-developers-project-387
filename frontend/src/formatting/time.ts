/** Подпись календарного дня: дата уже календарная в поясе владельца. */
const dayFormatter = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
  weekday: 'short',
});

/** Время в часовом поясе владельца: `HH:mm`. */
export function formatTime(instant: string, timeZone: string): string {
  return new Intl.DateTimeFormat('ru-RU', {
    hour: '2-digit',
    hourCycle: 'h23',
    minute: '2-digit',
    timeZone,
  }).format(new Date(instant));
}

/** Календарный день мгновения в часовом поясе владельца: `YYYY-MM-DD`. */
export function formatDayKey(instant: string, timeZone: string): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone,
  }).formatToParts(new Date(instant));

  const value = (type: 'day' | 'month' | 'year'): string =>
    parts.find((part) => part.type === type)?.value ?? '';

  return `${value('year')}-${value('month')}-${value('day')}`;
}

const bookingCountRules = new Intl.PluralRules('ru-RU');

/** Количество записей с русским склонением слова «запись». */
function formatBookingCount(count: number): string {
  const form = bookingCountRules.select(count);

  if (form === 'one') {
    return `${count} запись`;
  }

  if (form === 'few') {
    return `${count} записи`;
  }

  return `${count} записей`;
}

/** Заголовок дня со счётчиком: `5 января, понедельник · 2 записи`. */
export function formatDayHeading(instant: string, timeZone: string, count: number): string {
  const parts = new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
    weekday: 'long',
    timeZone,
  }).formatToParts(new Date(instant));

  const value = (type: 'day' | 'month' | 'weekday'): string =>
    parts.find((part) => part.type === type)?.value ?? '';

  return `${value('day')} ${value('month')}, ${value('weekday')} · ${formatBookingCount(count)}`;
}

/** День недели, дата и время в часовом поясе владельца. */
export function formatDayAndTime(instant: string, timeZone: string): string {
  const moment = new Date(instant);
  const date = new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
    timeZone,
    weekday: 'short',
  }).format(moment);

  return `${date}, ${formatTime(instant, timeZone)}`;
}

/** Подпись дня в ленте окна записи. */
export function formatDayLabel(date: string): string {
  return dayFormatter.format(new Date(`${date}T00:00:00.000Z`));
}
