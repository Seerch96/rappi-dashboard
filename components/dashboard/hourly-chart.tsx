"use client";

import {
  Bar,
  BarChart,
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
import type { HourlyPoint } from "@/lib/availability";
import { formatHourLabel, formatNumber } from "@/lib/time";

function HourlyTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: HourlyPoint }>;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const datum = payload[0]?.payload;
  if (!datum || datum.value === null || datum.value === undefined) return null;

  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md">
      <p className="mb-1 text-muted-foreground">
        {formatHourLabel(datum.hour)} – {formatHourLabel((datum.hour + 1) % 24)}
      </p>
      <p className="font-semibold tabular-nums">
        Promedio: {formatNumber(datum.value, 1)} tiendas
      </p>
      {datum.samples !== null && (
        <p className="text-muted-foreground">
          {formatNumber(datum.samples, 0)} muestras
        </p>
      )}
    </div>
  );
}

export function HourlyChart({
  data,
  loading,
}: {
  data: HourlyPoint[];
  loading: boolean;
}) {
  const hasData = data.some((item) => item.value !== null);

  return (
    <Card className="overflow-hidden">
      <CardHeader>
        <CardTitle>Promedio por hora del día</CardTitle>
        <CardDescription>
          Patrón horario en hora Colombia. Las horas sin barra no tienen datos
          (madrugada).
        </CardDescription>
      </CardHeader>
      <CardContent className="px-1 sm:px-4">
        {loading && !hasData ? (
          <Skeleton className="h-[280px] w-full" />
        ) : !hasData ? (
          <div className="flex h-[280px] items-center justify-center text-sm text-muted-foreground">
            Sin datos horarios para el rango.
          </div>
        ) : (
          <div className={loading ? "opacity-60 transition-opacity" : ""}>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart
                data={data}
                margin={{ top: 8, right: 12, left: 0, bottom: 4 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="var(--border)"
                  vertical={false}
                />
                <XAxis
                  dataKey="hour"
                  tickFormatter={(hour: number) =>
                    String(hour).padStart(2, "0")
                  }
                  tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                  tickLine={false}
                  axisLine={false}
                  interval={1}
                />
                <YAxis
                  width={56}
                  tickFormatter={(value: number) => formatNumber(value, 0)}
                  tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  content={<HourlyTooltip />}
                  cursor={{ fill: "var(--muted)", opacity: 0.35 }}
                />
                <Bar
                  dataKey="value"
                  fill="var(--chart-1)"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={22}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
