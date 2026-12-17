"use client";

import { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Flame } from "lucide-react";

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
  peakHour,
}: {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: HourlyPoint }>;
  peakHour?: number | null;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const datum = payload[0]?.payload;
  if (!datum || datum.value === null || datum.value === undefined) return null;

  return (
    <div className="rounded-2xl border border-border bg-popover/95 px-4 py-3 text-xs text-popover-foreground shadow-xl shadow-black/10 backdrop-blur dark:shadow-black/40">
      <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
        {formatHourLabel(datum.hour)} – {formatHourLabel((datum.hour + 1) % 24)}
        {datum.hour === peakHour && (
          <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
            <Flame className="size-2.5" />
            Hora pico
          </span>
        )}
      </p>
      <div className="flex items-center gap-2">
        <span className="size-2 rounded-full bg-primary" />
        <span className="text-base font-bold tabular-nums">
          {formatNumber(datum.value, 1)}
        </span>
        <span className="text-muted-foreground">tiendas en promedio</span>
      </div>
      {datum.samples !== null && (
        <p className="mt-1 text-muted-foreground">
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
  const peak = useMemo(() => {
    let best: HourlyPoint | null = null;
    for (const item of data) {
      if (item.value !== null && (!best || item.value > (best.value ?? 0))) {
        best = item;
      }
    }
    return best;
  }, [data]);

  return (
    <Card className="overflow-hidden">
      <CardHeader className="gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <CardTitle>Promedio por hora del día</CardTitle>
          <CardDescription>
            Patrón horario en hora Colombia. Las horas sin barra no tienen datos
            (madrugada).
          </CardDescription>
        </div>
        {peak && (
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
            <Flame className="size-3.5" />
            Hora pico: {formatHourLabel(peak.hour)} ·{" "}
            {formatNumber(peak.value ?? 0, 0)}
          </span>
        )}
      </CardHeader>
      <CardContent className="px-2 sm:px-5">
        {loading && !hasData ? (
          <Skeleton className="h-[300px] w-full rounded-2xl" />
        ) : !hasData ? (
          <div className="flex h-[300px] flex-col items-center justify-center gap-2 rounded-2xl bg-muted/40 text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Flame className="size-5" />
            </span>
            <p className="text-sm font-semibold">Sin patrón horario</p>
            <p className="max-w-xs text-xs text-muted-foreground">
              No hay datos horarios para el rango seleccionado.
            </p>
          </div>
        ) : (
          <div className={loading ? "opacity-60 transition-opacity" : ""}>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart
                data={data}
                margin={{ top: 8, right: 12, left: 0, bottom: 4 }}
              >
                <CartesianGrid
                  strokeDasharray="4 6"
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
                  content={<HourlyTooltip peakHour={peak?.hour ?? null} />}
                  cursor={{ fill: "var(--primary)", fillOpacity: 0.05 }}
                />
                <Bar
                  dataKey="value"
                  fill="var(--primary)"
                  radius={[8, 8, 4, 4]}
                  maxBarSize={24}
                  isAnimationActive={false}
                >
                  {data.map((item) => (
                    <Cell
                      key={item.hour}
                      fill="var(--primary)"
                      fillOpacity={item.hour === peak?.hour ? 1 : 0.28}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
