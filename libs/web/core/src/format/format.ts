const money = new Intl.NumberFormat('es-PA', { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' });
const dateTime = new Intl.DateTimeFormat('es-PA', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Panama' });
// Expiry dates are calendar days stored at midnight UTC: another zone would show the day before.
const day = new Intl.DateTimeFormat('es-PA', { dateStyle: 'medium', timeZone: 'UTC' });

export const formatMoney = (cents: number): string => money.format(cents / 100);
export const formatDateTime = (iso: string): string => dateTime.format(new Date(iso));
export const formatDay = (iso: string | null): string => (iso ? day.format(new Date(iso)) : '—');

/** Parses what a person types in a price field. Returns null when it is not an amount. */
export const parseMoney = (text: string): number | null => {
  const normalized = text.trim().replace(',', '.');
  return /^\d+(\.\d{1,2})?$/.test(normalized) ? Math.round(Number(normalized) * 100) : null;
};
