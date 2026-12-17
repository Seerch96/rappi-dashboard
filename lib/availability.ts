import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import {
  bogotaDayEndIso,
  bogotaDayStartIso,
  bogotaHour,
  bogotaMinuteOfDay,
  chartWindow,
  daysBetweenInclusive,
  formatBogotaTime,
  previousPeriod,
} from "@/lib/time";

export type SeriesPoint = {
  ts: string;
  value: number;
};

export type HourlyPoint = {
  hour: number;
  value: number | null;
  samples: number | null;
};

export type DropPoint = {
  ts: string;
  value: number;
  previousValue: number | null;
  dropAbs: number | null;
  dropPct: number | null;
};

export type RangeStats = {
  max: number | null;
  avg: number | null;
  minPositive: number | null;
  samples: number;
  peak: { value: number; ts: string } | null;
};

export type Kpis = {
  max: number | null;
  avg: number | null;
  minPositive: number | null;
  samples: number;
  peak: { value: number; ts: string } | null;
  previousAvg: number | null;
  variationPct: number | null;
  variationLabel: string;
  lastDayPeak: { value: number; ts: string } | null;
  days: number;
};

type RawRow = Record<string, unknown>;

function normalizeRow(row: RawRow) {
  const normalized: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(row)) {
    normalized[key.toLowerCase()] = value;
  }
  return normalized;
}

function pick(row: Record<string, unknown>, keys: string[]) {
  for (const key of keys) {
    const value = row[key.toLowerCase()];
    if (value !== null && value !== undefined && value !== "") {
      return value;
    }
  }
  return undefined;
}

function toNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function toIsoTimestamp(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value === "number") {
    const ms = value > 10_000_000_000 ? value : value * 1000;
    const date = new Date(ms);
    return Number.isNaN(date.getTime()) ? null : date.toISOString();
  }
  if (typeof value === "string") {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date.toISOString();
  }
  return null;
}

function assertNoError(error: { message?: string } | null, context: string) {
  if (error) {
    throw new Error(`Error en ${context}: ${error.message ?? "desconocido"}`);
  }
}

async function rpcRows(
  fn: string,
  params: Record<string, unknown>,
): Promise<RawRow[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase.rpc(fn, params);
  assertNoError(error, fn);
  if (Array.isArray(data)) return data as RawRow[];
  if (data && typeof data === "object") return [data as RawRow];
  return [];
}

export async function getSeries(
  fromIso: string,
  toIso: string,
  minutes: number,
): Promise<SeriesPoint[]> {
  const rows = await rpcRows("availability_series", {
    p_from: fromIso,
    p_to: toIso,
    p_minutes: minutes,
  });

  const points: SeriesPoint[] = [];
  for (const raw of rows) {
    const row = normalizeRow(raw);
    const ts = toIsoTimestamp(
      pick(row, [
        "ts",
        "bucket",
        "time",
        "timestamp",
        "t",
        "minute",
        "window",
        "bucket_start",
        "window_start",
        "ts_bucket",
      ]),
    );
    const value = toNumber(
      pick(row, [
        "value",
        "avg_value",
        "avg",
        "mean",
        "val",
        "stores",
        "avg_visible_stores",
        "avg_stores",
        "visible_stores",
      ]),
    );
    if (ts && value !== null) {
      points.push({ ts, value });
    }
  }

  return points.sort(
    (a, b) => new Date(a.ts).getTime() - new Date(b.ts).getTime(),
  );
}

export async function getHourlyPattern(
  fromIso: string,
  toIso: string,
): Promise<HourlyPoint[]> {
  const rows = await rpcRows("availability_hourly", {
    p_from: fromIso,
    p_to: toIso,
  });

  const byHour = new Map<number, HourlyPoint>();
  for (const raw of rows) {
    const row = normalizeRow(raw);
    const rawHour = pick(row, [
      "hour",
      "hora",
      "hour_of_day",
      "hr",
      "h",
      "bucket",
    ]);
    let hour: number | null = null;
    if (typeof rawHour === "number" && rawHour >= 0 && rawHour <= 23) {
      hour = Math.trunc(rawHour);
    } else if (typeof rawHour === "string") {
      if (/^\d{1,2}$/.test(rawHour.trim())) {
        const parsed = Number(rawHour);
        if (parsed >= 0 && parsed <= 23) hour = parsed;
      } else {
        const ts = toIsoTimestamp(rawHour);
        if (ts) hour = bogotaHour(ts);
      }
    }
    if (hour === null) continue;

    const rawValue = toNumber(
      pick(row, [
        "value",
        "avg_value",
        "avg",
        "average",
        "mean",
        "promedio",
        "avg_stores",
        "avg_visible_stores",
        "visible_stores",
      ]),
    );
    const samples = toNumber(
      pick(row, [
        "samples",
        "count",
        "n",
        "total",
        "points",
        "num_samples",
        "sample_count",
        "n_samples",
      ]),
    );

    byHour.set(hour, {
      hour,
      value: rawValue !== null && rawValue > 0 ? rawValue : null,
      samples: samples !== null ? Math.round(samples) : null,
    });
  }

  return Array.from({ length: 24 }, (_, hour) => {
    return (
      byHour.get(hour) ?? {
        hour,
        value: null,
        samples: null,
      }
    );
  });
}

export async function getBiggestDrops(
  fromIso: string,
  toIso: string,
  limit: number,
): Promise<DropPoint[]> {
  const rows = await rpcRows("availability_drops", {
    p_from: fromIso,
    p_to: toIso,
    p_limit: limit,
  });

  const drops: DropPoint[] = [];
  for (const raw of rows) {
    const row = normalizeRow(raw);
    const ts = toIsoTimestamp(
      pick(row, [
        "drop_ts",
        "ts",
        "timestamp",
        "time",
        "dropped_at",
        "started_at",
        "at",
        "bucket",
        "ts_to",
        "end_ts",
        "ts_from",
        "start_ts",
        "drop_at",
        "detected_at",
        "drop_start",
        "start_time",
      ]),
    );
    const value = toNumber(
      pick(row, [
        "new_value",
        "value",
        "min_value",
        "low_value",
        "current_value",
        "min",
        "trough",
        "value_after",
        "min_val",
        "current",
        "lowest",
      ]),
    );
    if (!ts || value === null) continue;

    const previousValue = toNumber(
      pick(row, [
        "previous_value",
        "prev_value",
        "before_value",
        "prior_value",
        "peak_value",
        "max_value",
        "high_value",
        "value_before",
        "previous",
        "prev",
        "before",
      ]),
    );
    let dropAbs = toNumber(
      pick(row, [
        "drop",
        "drop_value",
        "delta",
        "fall",
        "decrease",
        "diff",
        "drop_amount",
        "drop_abs",
      ]),
    );
    let dropPct = toNumber(
      pick(row, [
        "drop_pct",
        "drop_percentage",
        "pct",
        "percent",
        "percentage",
        "pct_drop",
        "drop_percent",
        "pct_change",
      ]),
    );

    if (dropAbs === null && previousValue !== null) {
      dropAbs = previousValue - value;
    }
    if (dropPct === null && previousValue !== null && previousValue > 0) {
      dropPct = ((previousValue - value) / previousValue) * 100;
    }
    if (dropAbs !== null && dropAbs < 0) dropAbs = Math.abs(dropAbs);
    if (dropPct !== null && dropPct < 0) dropPct = Math.abs(dropPct);

    drops.push({
      ts,
      value,
      previousValue,
      dropAbs,
      dropPct,
    });
  }

  return drops;
}

type RangeStatsWithTotal = RangeStats & {
  totalSamples: number;
};

function parseStatsRow(raw: RawRow): RangeStatsWithTotal {
  const row = normalizeRow(raw);
  const max = toNumber(pick(row, ["max_value", "max"]));
  const avg = toNumber(pick(row, ["avg_value", "avg"]));
  const minPositive = toNumber(
    pick(row, ["min_positive", "min_value", "min_positive_value"]),
  );
  const samples = toNumber(
    pick(row, ["positive_samples", "samples", "count"]),
  );
  const totalSamples = toNumber(pick(row, ["total_samples", "total_count"]));
  const peakTs = toIsoTimestamp(pick(row, ["peak_ts", "peak_timestamp"]));

  return {
    max,
    avg,
    minPositive,
    samples: samples !== null ? Math.max(0, Math.round(samples)) : 0,
    totalSamples:
      totalSamples !== null ? Math.max(0, Math.round(totalSamples)) : 0,
    peak: peakTs && max !== null ? { value: max, ts: peakTs } : null,
  };
}

async function getRangeStats(
  fromIso: string,
  toIso: string,
): Promise<RangeStatsWithTotal> {
  const rows = await rpcRows("availability_stats", {
    p_from: fromIso,
    p_to: toIso,
  });
  return parseStatsRow(rows[0] ?? {});
}

export async function getKpis(from: string, to: string): Promise<Kpis> {
  const currentRange = {
    fromIso: bogotaDayStartIso(from),
    toIso: bogotaDayEndIso(to),
  };
  const previous = previousPeriod(from, to);

  const [current, prev, lastDayStats] = await Promise.all([
    getRangeStats(currentRange.fromIso, currentRange.toIso),
    getRangeStats(
      bogotaDayStartIso(previous.from),
      bogotaDayEndIso(previous.to),
    ),
    getRangeStats(bogotaDayStartIso(to), bogotaDayEndIso(to)),
  ]);

  let variationPct: number | null = null;
  if (current.avg !== null && prev.avg !== null && prev.avg > 0) {
    variationPct = ((current.avg - prev.avg) / prev.avg) * 100;
  }

  const days = daysBetweenInclusive(from, to);

  return {
    max: current.max,
    avg: current.avg,
    minPositive: current.minPositive,
    samples: current.samples,
    peak: current.peak,
    previousAvg: prev.avg,
    variationPct,
    variationLabel: days === 1 ? "vs día anterior" : "vs periodo anterior",
    lastDayPeak: lastDayStats.peak,
    days,
  };
}

export async function getSeriesForChart(options: {
  from: string;
  to: string;
  minutes: number;
  rangeDays: number;
}) {
  const { from, to } = chartWindow(options.from, options.to, options.rangeDays);
  const points = await getSeries(
    bogotaDayStartIso(from),
    bogotaDayEndIso(to),
    options.minutes,
  );
  return { points, from, to, minutes: options.minutes };
}

export type DaySummary = {
  day: string;
  avg: number | null;
  max: number | null;
  minPositive: number | null;
  samples: number;
};

export type CompareSeriesPoint = {
  minute: number;
  label: string;
  a: number | null;
  b: number | null;
};

export async function compareDays(dayA: string, dayB: string) {
  const [pointsA, pointsB, statsA, statsB] = await Promise.all([
    getSeries(bogotaDayStartIso(dayA), bogotaDayEndIso(dayA), 5),
    getSeries(bogotaDayStartIso(dayB), bogotaDayEndIso(dayB), 5),
    getRangeStats(bogotaDayStartIso(dayA), bogotaDayEndIso(dayA)),
    getRangeStats(bogotaDayStartIso(dayB), bogotaDayEndIso(dayB)),
  ]);

  const mapA = new Map<number, number>();
  const mapB = new Map<number, number>();
  const labels = new Map<number, string>();

  for (const point of pointsA) {
    const minute = bogotaMinuteOfDay(point.ts);
    mapA.set(minute, point.value);
    labels.set(minute, formatBogotaTime(point.ts));
  }
  for (const point of pointsB) {
    const minute = bogotaMinuteOfDay(point.ts);
    mapB.set(minute, point.value);
  }

  const minutes = Array.from(mapA.keys())
    .filter((minute) => mapB.has(minute))
    .sort((a, b) => a - b);

  const series: CompareSeriesPoint[] = minutes.map((minute) => ({
    minute,
    label: labels.get(minute) ?? "",
    a: mapA.get(minute) as number,
    b: mapB.get(minute) as number,
  }));

  const summaryA: DaySummary = {
    day: dayA,
    avg: statsA.avg,
    max: statsA.max,
    minPositive: statsA.minPositive,
    samples: statsA.samples,
  };
  const summaryB: DaySummary = {
    day: dayB,
    avg: statsB.avg,
    max: statsB.max,
    minPositive: statsB.minPositive,
    samples: statsB.samples,
  };

  let deltaPct: number | null = null;
  if (statsA.avg !== null && statsB.avg !== null && statsA.avg > 0) {
    deltaPct = ((statsB.avg - statsA.avg) / statsA.avg) * 100;
  }

  return { dayA: summaryA, dayB: summaryB, series, deltaPct };
}

export type ChatSeriesSummary = {
  from: string;
  to: string;
  stats: RangeStats;
  days: number;
};

export async function getSummaryData(from: string, to: string) {
  const stats = await getRangeStats(
    bogotaDayStartIso(from),
    bogotaDayEndIso(to),
  );
  return {
    from,
    to,
    days: daysBetweenInclusive(from, to),
    stats: {
      max: stats.max,
      avg: stats.avg,
      minPositive: stats.minPositive,
      samples: stats.samples,
      peak: stats.peak,
    } satisfies RangeStats,
    totalSamples: stats.totalSamples,
  };
}
