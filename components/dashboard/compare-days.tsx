"use client";

import { useEffect, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { compareDaysAction } from "@/app/actions/availability";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import type { CompareSeriesPoint, DaySummary } from "@/lib/availability";
import {
  DATASET_END,
  DATASET_START,
  formatBogotaDay,
  formatMinuteLabel,
  formatNumber,
  formatPercent,
} from "@/lib/time";

type CompareResult = {
  dayA: DaySummary;
  dayB: DaySummary;
  series: CompareSeriesPoint[];
  deltaPct: number | null;
};

function CompareTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: CompareSeriesPoint }>;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const datum = payload[0]?.payload;
  if (!datum) return null;

  return (
    <div className="rounded-2xl border border-border bg-popover/95 px-4 py-3 text-xs text-popover-foreground shadow-xl shadow-black/10 backdrop-blur dark:shadow-black/40">
      <p className="mb-1 text-muted-foreground">{datum.label}</p>
      {datum.a !== null && (
        <p className="tabular-nums">
          <span className="mr-1.5 inline-block size-2 rounded-full bg-[var(--chart-1)]" />
          Día A: {formatNumber(datum.a, 0)}
        </p>
      )}
      {datum.b !== null && (
        <p className="tabular-nums">
          <span className="mr-1.5 inline-block size-2 rounded-full bg-[var(--chart-2)]" />
          Día B: {formatNumber(datum.b, 0)}
        </p>
      )}
    </div>
  );
}

function DaySummaryCard({
  title,
  summary,
  color,
}: {
  title: string;
  summary: DaySummary;
  color: string;
}) {
  return (
    <div className="rounded-2xl border border-border bg-muted/30 p-4">
      <div className="mb-3 flex items-center gap-2">
        <span
          className="inline-block size-2.5 rounded-full"
          style={{ backgroundColor: color }}
        />
        <p className="text-sm font-medium">{title}</p>
      </div>
      <dl className="grid grid-cols-3 gap-2 text-sm">
        <div>
          <dt className="text-xs text-muted-foreground">Promedio</dt>
          <dd className="font-semibold tabular-nums">
            {summary.avg !== null ? formatNumber(summary.avg, 1) : "—"}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Máx.</dt>
          <dd className="font-semibold tabular-nums">
            {summary.max !== null ? formatNumber(summary.max, 0) : "—"}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Mín. &gt; 0</dt>
          <dd className="font-semibold tabular-nums">
            {summary.minPositive !== null
              ? formatNumber(summary.minPositive, 0)
              : "—"}
          </dd>
        </div>
      </dl>
    </div>
  );
}

type CompareState = {
  key: string;
  data?: CompareResult;
  error?: string;
};

export function CompareDays() {
  const [dayA, setDayA] = useState("2026-02-10");
  const [dayB, setDayB] = useState("2026-02-11");
  const [state, setState] = useState<CompareState | null>(null);
  const key = `${dayA}|${dayB}`;

  useEffect(() => {
    let cancelled = false;

    compareDaysAction({ dayA, dayB })
      .then((result) => {
        if (cancelled) return;
        if (result.ok) {
          setState({
            key,
            data: {
              dayA: result.dayA,
              dayB: result.dayB,
              series: result.series,
              deltaPct: result.deltaPct,
            },
          });
        } else {
          setState({ key, error: result.error });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setState({ key, error: "No se pudo comparar los días." });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [dayA, dayB, key]);

  const current = state?.key === key ? state : null;
  const data = current?.data ?? null;
  const error = current?.error ?? null;
  const loading = !current;
  const delta = data?.deltaPct ?? null;

  return (
    <Card className="overflow-hidden">
      <CardHeader className="gap-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <CardTitle>Comparador de dos días</CardTitle>
            <CardDescription>
              Superposición por hora del día (America/Bogota). Cada línea
              corresponde a un día calendario.
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <div className="space-y-1">
              <Label htmlFor="compare-day-a" className="text-xs">
                Día A
              </Label>
              <Input
                id="compare-day-a"
                type="date"
                value={dayA}
                min={DATASET_START}
                max={DATASET_END}
                onChange={(event) => setDayA(event.target.value)}
                className="h-9 w-[145px] px-3"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="compare-day-b" className="text-xs">
                Día B
              </Label>
              <Input
                id="compare-day-b"
                type="date"
                value={dayB}
                min={DATASET_START}
                max={DATASET_END}
                onChange={(event) => setDayB(event.target.value)}
                className="h-9 w-[145px] px-3"
              />
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && <p className="text-sm text-destructive">{error}</p>}
        {loading && !data ? (
          <Skeleton className="h-[320px] w-full" />
        ) : data ? (
          <>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-[1fr_1fr_auto] lg:items-center">
              <DaySummaryCard
                title={`Día A · ${formatBogotaDay(dayA)}`}
                summary={data.dayA}
                color="var(--chart-1)"
              />
              <DaySummaryCard
                title={`Día B · ${formatBogotaDay(dayB)}`}
                summary={data.dayB}
                color="var(--chart-2)"
              />
              <div className="flex items-center gap-2 rounded-2xl border border-border bg-muted/30 px-4 py-3 md:col-span-2 lg:col-span-1 lg:flex-col lg:items-start">
                <span className="text-xs text-muted-foreground">
                  Promedio B vs A
                </span>
                <Badge
                  variant="outline"
                  className={
                    delta === null
                      ? "tabular-nums"
                      : delta >= 0
                        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-500 tabular-nums"
                        : "border-red-500/30 bg-red-500/10 text-red-500 tabular-nums"
                  }
                >
                  {delta !== null ? formatPercent(delta) : "—"}
                </Badge>
              </div>
            </div>

            <div
              className={`px-1 sm:px-2 ${loading ? "opacity-60" : ""} transition-opacity`}
            >
              {data.series.length === 0 ? (
                <div className="flex h-[280px] items-center justify-center text-sm text-muted-foreground">
                  Sin datos para comparar.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart
                    data={data.series}
                    margin={{ top: 8, right: 16, left: 0, bottom: 4 }}
                  >
                    <CartesianGrid
                      strokeDasharray="4 6"
                      stroke="var(--border)"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="minute"
                      type="number"
                      domain={[0, 1440]}
                      ticks={[0, 180, 360, 540, 720, 900, 1080, 1260, 1440]}
                      tickFormatter={(minute: number) => formatMinuteLabel(minute)}
                      tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      width={60}
                      tickFormatter={(value: number) => formatNumber(value, 0)}
                      tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip
                      content={<CompareTooltip />}
                      cursor={{ stroke: "var(--primary)", strokeOpacity: 0.25 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="a"
                      name="Día A"
                      stroke="var(--chart-1)"
                      strokeWidth={2}
                      dot={false}
                      connectNulls={false}
                      isAnimationActive={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="b"
                      name="Día B"
                      stroke="var(--chart-2)"
                      strokeWidth={2}
                      dot={false}
                      connectNulls={false}
                      isAnimationActive={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <span className="inline-block size-2 rounded-full bg-[var(--chart-1)]" />
                Día A · {formatBogotaDay(dayA)}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block size-2 rounded-full bg-[var(--chart-2)]" />
                Día B · {formatBogotaDay(dayB)}
              </span>
            </div>
          </>
        ) : null}
      </CardContent>
    </Card>
  );
}
