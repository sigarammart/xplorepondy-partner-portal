/**
 * Shared Xplore Pondy display formatters.
 * WordPress event date/time strings are site-local wall-clock values (Asia/Kolkata),
 * not UTC timestamps. Parse those values as calendar components to avoid a
 * browser/server timezone shift. Explicitly zoned ISO strings remain instants.
 */
const DISPLAY_TIME_ZONE = "Asia/Kolkata";

type LocalDateTime = { year: number; month: number; day: number; hour: number; minute: number; second: number };

function parseLocalDateTime(value: string): LocalDateTime | null {
  const match = value.trim().match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
  if (!match) return null;
  const [, y, mo, d, h = "0", mi = "0", sec = "0"] = match;
  const parts: LocalDateTime = { year: Number(y), month: Number(mo), day: Number(d), hour: Number(h), minute: Number(mi), second: Number(sec) };
  const check = new Date(Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second));
  if (check.getUTCFullYear() !== parts.year || check.getUTCMonth() !== parts.month - 1 || check.getUTCDate() !== parts.day || parts.hour > 23 || parts.minute > 59 || parts.second > 59) return null;
  return parts;
}

function formatDateParts(parts: { year: number; month: number; day: number }): string {
  return new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" })
    .format(new Date(Date.UTC(parts.year, parts.month - 1, parts.day))).replaceAll("/", "-");
}

function formatTimeParts(parts: { hour: number; minute: number }): string {
  const suffix = parts.hour >= 12 ? "PM" : "AM";
  const hour = parts.hour % 12 || 12;
  return `${String(hour).padStart(2, "0")}:${String(parts.minute).padStart(2, "0")} ${suffix}`;
}

function zonedDateParts(value: Date): { year: number; month: number; day: number; hour: number; minute: number } {
  const values = new Intl.DateTimeFormat("en-GB", { timeZone: DISPLAY_TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(value);
  const part = (type: string) => Number(values.find((item) => item.type === type)?.value ?? 0);
  return { year: part("year"), month: part("month"), day: part("day"), hour: part("hour"), minute: part("minute") };
}

export function formatDisplayDate(value: string | Date | null | undefined): string {
  if (!value) return "—";
  if (value instanceof Date) { if (Number.isNaN(value.getTime())) return "—"; return formatDateParts(zonedDateParts(value)); }
  const raw = value.trim();
  const local = parseLocalDateTime(raw);
  if (local) return formatDateParts(local);
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw;
  return formatDateParts(zonedDateParts(parsed));
}

export function formatDisplayTime(value: string | null | undefined): string {
  if (!value) return "—";
  const raw = value.trim();
  const timeOnly = raw.match(/^(\\d{1,2}):(\\d{2})(?::(\\d{2}))?$/);
  if (timeOnly) {
    const hour = Number(timeOnly[1]);
    const minute = Number(timeOnly[2]);
    if (hour <= 23 && minute <= 59) return formatTimeParts({ hour, minute });
    return raw;
  }
  const local = parseLocalDateTime(raw);
  if (local) return formatTimeParts(local);
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw;
  return formatTimeParts(zonedDateParts(parsed));
}

export function formatDisplayDateTime(value: string | Date | null | undefined): string {
  if (!value) return "—";
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return "—";
    const parts = zonedDateParts(value);
    return `${formatDateParts(parts)} · ${formatTimeParts(parts)}`;
  }
  const raw = value.trim();
  const local = parseLocalDateTime(raw);
  if (local) return `${formatDateParts(local)} · ${formatTimeParts(local)}`;
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw;
  const parts = zonedDateParts(parsed);
  return `${formatDateParts(parts)} · ${formatTimeParts(parts)}`;
}
