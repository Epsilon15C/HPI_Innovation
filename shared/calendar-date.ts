export const HPI_TIME_ZONE = 'America/Lima';
export const HPI_UTC_OFFSET = '-05:00';
export function localDateISO(value = new Date()): string {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: HPI_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(value);
  const get = (key: string) => parts.find((part) => part.type === key)!.value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}
export function peruDateTime(value = new Date()): string {
  return (
    new Intl.DateTimeFormat('es-PE', {
      timeZone: HPI_TIME_ZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    }).format(value) + ' · UTC−05:00'
  );
}
export function calendarDayISO(year: number, month: number, day: number) {
  return new Date(Date.UTC(year, month, day, 12)).toISOString().slice(0, 10);
}
export function currentPeruMonth() {
  return new Date(localDateISO().slice(0, 7) + '-01T12:00:00Z');
}
export function monthCalendar(year: number, month: number) {
  return {
    offset: (new Date(Date.UTC(year, month, 1, 12)).getUTCDay() + 6) % 7,
    days: new Date(Date.UTC(year, month + 1, 0, 12)).getUTCDate(),
  };
}
