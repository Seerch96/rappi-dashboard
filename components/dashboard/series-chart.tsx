"use client";

import { useMemo } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { SeriesPoint } from "@/lib/availability";
import {
  formatBogotaAxis,
  formatBogotaDateTime,
  formatNumber,
} from "@/lib/time";

type ChartDatum = {
  ts: number;
  value: number | null;
};

function buildChartData(points: SeriesPoint[], minutes: number): ChartDatum[] {
  const gapThreshold = Math.max(minutes * 3, 30) * 60 * 1000;
  const data: ChartDatum[] = [];

  for (let index = 0; index < points.length; index += 1) {
    const point = points[index];
    const ts = new Date(point.ts).getTime();
    const previous = points[index - 1];

    if (previous) {
      const previousTs = new Date(previous.ts).getTime();
      if (ts - previousTs > gapThreshold) {
        data.push({
          ts: Math.round((previousTs + ts) / 2),
          value: null,
        });
      }
    }

    data.push({ ts, value: point.value });
  }

  return data;
}

function SeriesTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: ChartDatum }>;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const datum = payload[0]?.payload;
  if (!datum || datum.value === null || datum.value === undefined) return null;

  return (
    <div className="rounded-2xl border border-border bg-popover/95 px-4 py-3 text-xs text-popover-foreground shadow-xl shadow-black/10 backdrop-blur dark:shadow-black/40">
      <p className="mb-1.5 text-[11px] font-medium text-muted-foreground">
        {formatBogotaDateTime(datum.ts)}
      </p>
      <div className="flex items-center gap-2">
        <span className="size-2 rounded-full bg-primary" />
        <span className="text-base font-bold tabular-nums">
          {formatNumber(datum.value, 0)}
        </span>
        <span className="text-muted-foreground">tiendas visibles</span>
      </div>
    </div>
  );
}

export function SeriesChart({
  points,
  minutes,
  loading,
}: {
  points: SeriesPoint[];
  minutes: number;
  loading: boolean;
}) {
  const data = useMemo(
    () => buildChartData(points, minutes),
    [points, minutes],
  );

  return (
    <Card className="overflow-hidden">
      <CardHeader>
        <CardTitle>Serie de tiendas visibles</CardTitle>
        <CardDescription>
          Agregación de {minutes} min · hora Colombia (America/Bogota). Los
          huecos de la madrugada se muestran como cortes, no como caídas.
        </CardDescription>
      </CardHeader>
      <CardContent className="px-2 sm:px-5">
        {loading && data.length === 0 ? (
          <Skeleton className="h-[340px] w-full rounded-2xl" />
        ) : data.length === 0 ? (
          <div className="flex h-[340px] flex-col items-center justify-center gap-2 rounded-2xl bg-muted/40 text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="size-5"
                aria-hidden
              >
                <path d="M3 17l5-6 4 3 4-7 5 5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <p className="text-sm font-semibold">Sin datos en este rango</p>
            <p className="max-w-xs text-xs text-muted-foreground">
              Prueba con otras fechas entre el 1 y el 11 de febrero de 2026.
            </p>
          </div>
        ) : (
          <div
            className={`px-0 transition-opacity sm:px-0 ${loading ? "opacity-60" : ""}`}
          >
            <ResponsiveContainer width="100%" height={340}>
              <AreaChart
                data={data}
                margin={{ top: 10, right: 14, left: 0, bottom: 4 }}
              >
                <defs>
                  <linearGradient id="fillVisibleStores" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#FF441F" stopOpacity={0.32} />
                    <stop offset="65%" stopColor="#FF441F" stopOpacity={0.08} />
                    <stop offset="100%" stopColor="#FF441F" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="4 6"
                  stroke="var(--border)"
                  vertical={false}
                />
                <XAxis
                  dataKey="ts"
                  type="number"
                  scale="time"
                  domain={["dataMin", "dataMax"]}
                  tickFormatter={(value: number) => formatBogotaAxis(value)}
                  tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                  tickLine={false}
                  axisLine={false}
                  minTickGap={48}
                />
                <YAxis
                  width={62}
                  tickFormatter={(value: number) => formatNumber(value, 0)}
                  tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                  tickLine={false}
                  axisLine={false}
                  domain={["auto", "auto"]}
                />
                <Tooltip
                  content={<SeriesTooltip />}
                  cursor={{
                    stroke: "var(--primary)",
                    strokeOpacity: 0.25,
                    strokeWidth: 1,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke="var(--primary)"
                  strokeWidth={2.5}
                  fill="url(#fillVisibleStores)"
                  dot={false}
                  activeDot={{
                    r: 4,
                    fill: "var(--primary)",
                    stroke: "var(--card)",
                    strokeWidth: 2,
                  }}
                  connectNulls={false}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
