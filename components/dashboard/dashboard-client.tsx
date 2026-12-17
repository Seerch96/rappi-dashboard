"use client";

import { useEffect, useState } from "react";
import { CalendarDays, Loader2, RefreshCw } from "lucide-react";

import {
  loadOverviewAction,
  loadSeriesAction,
} from "@/app/actions/availability";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CompareDays } from "@/components/dashboard/compare-days";
import { DropsTable } from "@/components/dashboard/drops-table";
import { HourlyChart } from "@/components/dashboard/hourly-chart";
import { KpiCards } from "@/components/dashboard/kpi-cards";
import { SeriesChart } from "@/components/dashboard/series-chart";
import type {
  DropPoint,
  HourlyPoint,
  Kpis,
  SeriesPoint,
} from "@/lib/availability";
import {
  DATASET_END,
  DATASET_START,
  formatBogotaDay,
} from "@/lib/time";

type Overview = {
  kpis: Kpis;
  hourly: HourlyPoint[];
  drops: DropPoint[];
};

type OverviewState = {
  key: string;
  data?: Overview;
  error?: string;
};

type SeriesState = {
  key: string;
  data?: SeriesData;
  error?: string;
};

type SeriesData = {
  points: SeriesPoint[];
  from: string;
  to: string;
  minutes: number;
};

const RANGE_OPTIONS = [
  { value: "1", label: "Último día" },
  { value: "3", label: "Últimos 3 días" },
  { value: "7", label: "Últimos 7 días" },
  { value: "0", label: "Todo el rango" },
];

const MINUTE_OPTIONS = [
  { value: "5", label: "5 min" },
  { value: "15", label: "15 min" },
  { value: "60", label: "60 min" },
];

export function DashboardClient() {
  const [from, setFrom] = useState(DATASET_START);
  const [to, setTo] = useState(DATASET_END);
  const [rangeDays, setRangeDays] = useState("3");
  const [minutes, setMinutes] = useState("15");

  const [overviewState, setOverviewState] = useState<OverviewState | null>(
    null,
  );
  const [seriesState, setSeriesState] = useState<SeriesState | null>(null);

  const invalidRange = from > to;
  const overviewKey = `${from}|${to}`;
  const seriesKey = `${from}|${to}|${minutes}|${rangeDays}`;

  useEffect(() => {
    if (invalidRange) return;

    let cancelled = false;

    loadOverviewAction({ from, to })
      .then((result) => {
        if (cancelled) return;
        if (result.ok) {
          setOverviewState({
            key: overviewKey,
            data: {
              kpis: result.kpis,
              hourly: result.hourly,
              drops: result.drops,
            },
          });
        } else {
          setOverviewState({ key: overviewKey, error: result.error });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setOverviewState({
            key: overviewKey,
            error: "No se pudieron cargar los indicadores.",
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [from, to, invalidRange, overviewKey]);

  useEffect(() => {
    if (invalidRange) return;

    let cancelled = false;

    loadSeriesAction({
      from,
      to,
      minutes: Number(minutes),
      rangeDays: Number(rangeDays),
    })
      .then((result) => {
        if (cancelled) return;
        if (result.ok) {
          setSeriesState({
            key: seriesKey,
            data: {
              points: result.points,
              from: result.from,
              to: result.to,
              minutes: result.minutes,
            },
          });
        } else {
          setSeriesState({ key: seriesKey, error: result.error });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSeriesState({
            key: seriesKey,
            error: "No se pudo cargar la serie.",
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [from, to, minutes, rangeDays, invalidRange, seriesKey]);

  const overview = overviewState?.data ?? null;
  const overviewCurrent =
    overviewState?.key === overviewKey ? overviewState : null;
  const overviewLoading = !invalidRange && !overviewCurrent;
  const overviewError = invalidRange
    ? "La fecha inicial no puede ser posterior a la final."
    : (overviewCurrent?.error ?? null);

  const series = seriesState?.data ?? null;
  const seriesCurrent =
    seriesState?.key === seriesKey ? seriesState : null;
  const seriesLoading = !invalidRange && !seriesCurrent;
  const seriesError = invalidRange ? null : (seriesCurrent?.error ?? null);

  function resetFilters() {
    setFrom(DATASET_START);
    setTo(DATASET_END);
    setRangeDays("3");
    setMinutes("15");
  }

  const error = overviewError ?? seriesError;

  return (
    <div className="space-y-4 sm:space-y-6">
      <Card>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-wrap items-end gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="filter-from" className="text-xs">
                Desde
              </Label>
              <Input
                id="filter-from"
                type="date"
                value={from}
                min={DATASET_START}
                max={DATASET_END}
                onChange={(event) => setFrom(event.target.value)}
                className="w-[150px]"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="filter-to" className="text-xs">
                Hasta
              </Label>
              <Input
                id="filter-to"
                type="date"
                value={to}
                min={DATASET_START}
                max={DATASET_END}
                onChange={(event) => setTo(event.target.value)}
                className="w-[150px]"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Rango del gráfico</Label>
              <Select
                value={rangeDays}
                onValueChange={(value) => {
                  if (typeof value === "string") setRangeDays(value);
                }}
              >
                <SelectTrigger className="w-[160px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {RANGE_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Agregación</Label>
              <Select
                value={minutes}
                onValueChange={(value) => {
                  if (typeof value === "string") setMinutes(value);
                }}
              >
                <SelectTrigger className="w-[120px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MINUTE_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button type="button" variant="outline" onClick={resetFilters}>
              <RefreshCw />
              Restablecer
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="size-3.5" />
              Rango: {formatBogotaDay(from)} – {formatBogotaDay(to)}
            </span>
            {series && (
              <span>
                Serie mostrada: {formatBogotaDay(series.from)} –{" "}
                {formatBogotaDay(series.to)} · {series.minutes} min
              </span>
            )}
            {(overviewLoading || seriesLoading) && (
              <span className="inline-flex items-center gap-1.5 text-primary">
                <Loader2 className="size-3.5 animate-spin" />
                Actualizando…
              </span>
            )}
          </div>
        </CardContent>
      </Card>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <KpiCards kpis={overview?.kpis ?? null} loading={overviewLoading} />

      <SeriesChart
        points={series?.points ?? []}
        minutes={series?.minutes ?? Number(minutes)}
        loading={seriesLoading}
      />

      <HourlyChart
        data={overview?.hourly ?? []}
        loading={overviewLoading}
      />

      <DropsTable drops={overview?.drops ?? []} loading={overviewLoading} />

      <CompareDays />
    </div>
  );
}
