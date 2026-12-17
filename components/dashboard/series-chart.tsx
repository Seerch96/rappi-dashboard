"use client";

import { useMemo } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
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
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md">
      <p className="mb-1 text-muted-foreground">
        {formatBogotaDateTime(datum.ts)}
      </p>
      <p className="font-semibold tabular-nums">
        {formatNumber(datum.value, 0)} tiendas visibles
      </p>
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
      <CardContent className="px-1 sm:px-4">
        {loading && data.length === 0 ? (
          <Skeleton className="h-[320px] w-full" />
        ) : data.length === 0 ? (
          <div className="flex h-[320px] items-center justify-center text-sm text-muted-foreground">
            Sin datos en el rango seleccionado.
          </div>
        ) : (
          <div className={loading ? "opacity-60 transition-opacity" : ""}>
            <ResponsiveContainer width="100%" height={320}>
              <LineChart
                data={data}
                margin={{ top: 8, right: 16, left: 0, bottom: 4 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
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
                  minTickGap={40}
                />
                <YAxis
                  width={64}
                  tickFormatter={(value: number) => formatNumber(value, 0)}
                  tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                  tickLine={false}
                  axisLine={false}
                  domain={["auto", "auto"]}
                />
                <Tooltip
                  content={<SeriesTooltip />}
                  cursor={{ stroke: "var(--border)" }}
                />
                <Line
                  type="monotone"
                  dataKey="value"
                  stroke="var(--chart-1)"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 3, strokeWidth: 0 }}
                  connectNulls={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
