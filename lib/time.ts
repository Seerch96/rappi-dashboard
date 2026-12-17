export const TIMEZONE = "America/Bogota";
export const TIMEZONE_LABEL = "America/Bogota (UTC-5)";
export const DATASET_START = "2026-02-01";
export const DATASET_END = "2026-02-11";

const BOGOTA_OFFSET_MS = -5 * 60 * 60 * 1000;

export function isValidDateString(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

export function bogotaDayStartIso(day: string) {
  return `${day}T00:00:00.000-05:00`;
}

export function bogotaDayEndIso(day: string) {
  return `${day}T23:59:59.999-05:00`;
}

export function addDays(day: string, delta: number) {
  const date = new Date(`${day}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + delta);
  return date.toISOString().slice(0, 10);
}

export function daysBetweenInclusive(from: string, to: string) {
  const start = new Date(`${from}T12:00:00Z`).getTime();
  const end = new Date(`${to}T12:00:00Z`).getTime();
  return Math.round((end - start) / 86_400_000) + 1;
}

export function previousPeriod(from: string, to: string) {
  const days = daysBetweenInclusive(from, to);
  const prevTo = addDays(from, -1);
  const prevFrom = addDays(prevTo, -(days - 1));
  return { from: prevFrom, to: prevTo, days };
}

export function chartWindow(from: string, to: string, rangeDays: number) {
  if (!rangeDays || rangeDays <= 0) return { from, to };
  const start = addDays(to, -(rangeDays - 1));
  return { from: start < from ? from : start, to };
}

function toBogotaShifted(ts: string | number | Date) {
  return new Date(new Date(ts).getTime() + BOGOTA_OFFSET_MS);
}

export function bogotaHour(ts: string | number | Date) {
  return toBogotaShifted(ts).getUTCHours();
}

export function bogotaMinuteOfDay(ts: string | number | Date) {
  const date = toBogotaShifted(ts);
  return date.getUTCHours() * 60 + date.getUTCMinutes();
}

export function bogotaDayKey(ts: string | number | Date) {
  return toBogotaShifted(ts).toISOString().slice(0, 10);
}

const dateTimeFormatter = new Intl.DateTimeFormat("es-CO", {
  timeZone: TIMEZONE,
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const shortDateTimeFormatter = new Intl.DateTimeFormat("es-CO", {
  timeZone: TIMEZONE,
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const timeFormatter = new Intl.DateTimeFormat("es-CO", {
  timeZone: TIMEZONE,
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const dayFormatter = new Intl.DateTimeFormat("es-CO", {
  timeZone: TIMEZONE,
  day: "2-digit",
  month: "short",
  year: "numeric",
});

const axisDateFormatter = new Intl.DateTimeFormat("es-CO", {
  timeZone: TIMEZONE,
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

export function formatBogotaDateTime(ts: string | number | Date) {
  return dateTimeFormatter.format(new Date(ts));
}

export function formatBogotaShort(ts: string | number | Date) {
  return shortDateTimeFormatter.format(new Date(ts));
}

export function formatBogotaTime(ts: string | number | Date) {
  return timeFormatter.format(new Date(ts));
}

export function formatBogotaDay(day: string) {
  return dayFormatter.format(new Date(`${day}T12:00:00-05:00`));
}

export function formatBogotaAxis(ts: number) {
  return axisDateFormatter.format(new Date(ts));
}

export function formatHourLabel(hour: number) {
  return `${String(hour).padStart(2, "0")}:00`;
}

export function formatMinuteLabel(minute: number) {
  const hours = Math.floor(minute / 60);
  const mins = minute % 60;
  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

export function formatNumber(value: number, maximumFractionDigits = 1) {
  return new Intl.NumberFormat("es-CO", {
    maximumFractionDigits,
  }).format(value);
}

export function formatPercent(value: number, maximumFractionDigits = 1) {
  const sign = value > 0 ? "+" : "";
  return `${sign}${new Intl.NumberFormat("es-CO", {
    maximumFractionDigits,
  }).format(value)}%`;
}
