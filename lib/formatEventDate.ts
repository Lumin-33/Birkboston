// lib/formatEventDate.ts
// Utilitaire de formatage de dates événements multi‑locale basé sur Intl & patterns dans messages.{locale}.json
// Les patterns ajoutés: tm.date.patterns.{long,longWeekday,rangeSameMonth,rangeDiffMonth,rangeDiffYear}

export type EventDateRange = { start: Date; end?: Date };

// Helper: pad number
const pad = (n: number) => n.toString();

function getMonthName(locale: string, monthIndex0: number, style: 'long' | 'short' = 'long') {
  return new Intl.DateTimeFormat(locale, { month: style }).format(new Date(2024, monthIndex0, 1));
}
function getWeekdayName(locale: string, date: Date) {
  return new Intl.DateTimeFormat(locale, { weekday: 'long' }).format(date);
}

export interface DatePatterns {
  long: string;
  longWeekday: string;
  rangeSameMonth: string;
  rangeDiffMonth: string;
  rangeDiffYear: string;
}

// Extract patterns from loaded messages object (next-intl) — pass t or messagesRoot
export function getDatePatterns(messages: any): DatePatterns | null {
  const p = messages?.tm?.date?.patterns;
  if (!p) return null;
  return p as DatePatterns;
}

export function formatEventDate(range: EventDateRange, locale: string, messages?: any, withWeekday = false): string {
  const start = range.start;
  const end = range.end && range.end.getTime() !== range.start.getTime() ? range.end : undefined;
  const patterns = getDatePatterns(messages);
  const monthNameStart = getMonthName(locale, start.getMonth());
  const weekdayStart = getWeekdayName(locale, start);
  const tokensBase: Record<string, string> = {
    day: pad(start.getDate()),
    monthName: monthNameStart,
    year: String(start.getFullYear()),
    weekday: weekdayStart,
  };

  if (!end) {
    const pattern = withWeekday ? patterns?.longWeekday : patterns?.long;
    if (pattern) {
      return substitute(pattern, tokensBase);
    }
    // fallback simple
    return new Intl.DateTimeFormat(locale, { weekday: withWeekday ? 'long' : undefined, day: 'numeric', month: 'long', year: 'numeric' } as any).format(start);
  }

  const monthNameEnd = getMonthName(locale, end.getMonth());
  const weekdayEnd = getWeekdayName(locale, end);
  const sameYear = start.getFullYear() === end.getFullYear();
  const sameMonth = sameYear && start.getMonth() === end.getMonth();

  const tokensRange: Record<string, string> = {
    ...tokensBase,
    dayStart: pad(start.getDate()),
    dayEnd: pad(end.getDate()),
    monthNameStart,
    monthNameEnd,
    yearStart: String(start.getFullYear()),
    yearEnd: String(end.getFullYear()),
  };

  let pattern: string | undefined;
  if (sameYear && sameMonth) pattern = patterns?.rangeSameMonth;
  else if (sameYear) pattern = patterns?.rangeDiffMonth;
  else pattern = patterns?.rangeDiffYear;

  if (pattern) return substitute(pattern, tokensRange);

  // fallback generic
  const fmt = (d: Date) => new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric' }).format(d);
  return `${fmt(start)} – ${fmt(end)}`;
}

function substitute(pattern: string, tokens: Record<string, string>): string {
  return pattern.replace(/\{(\w+)\}/g, (_, key) => (key in tokens ? tokens[key] : `{${key}}`));
}
