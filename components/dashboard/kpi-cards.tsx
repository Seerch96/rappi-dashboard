"use client";

import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Clock,
  Store,
  TrendingDown,
} from "lucide-react";

import type { Kpis } from "@/lib/availability";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatBogotaShort, formatNumber, formatPercent } from "@/lib/time";

function KpiCard({
  title,
  value,
  hint,
  icon,
  accent,
}: {
  title: string;
  value: string;
  hint: string;
  icon: React.ReactNode;
  accent?: React.ReactNode;
}) {
  return (
    <Card size="sm" className="min-w-0">
      <CardHeader className="pb-1">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-xs font-medium text-muted-foreground">
            {title}
          </CardTitle>
          <span className="text-muted-foreground/80 [&_svg]:size-4">{icon}</span>
        </div>
      </CardHeader>
      <CardContent className="space-y-1">
        <div className="flex flex-wrap items-baseline gap-2">
          <span className="text-2xl font-semibold tracking-tight tabular-nums">
            {value}
          </span>
          {accent}
        </div>
        <p className="truncate text-xs text-muted-foreground" title={hint}>
          {hint}
        </p>
      </CardContent>
    </Card>
  );
}

export function KpiCards({
  kpis,
  loading,
}: {
  kpis: Kpis | null;
  loading: boolean;
}) {
  if (loading && !kpis) {
    return (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, index) => (
          <Skeleton key={index} className="h-[104px] rounded-xl" />
        ))}
      </div>
    );
  }

  if (!kpis) return null;

  const variation = kpis.variationPct;
  const variationPositive = variation !== null && variation >= 0;

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
      <KpiCard
        title="Tiendas visibles máx."
        value={kpis.max !== null ? formatNumber(kpis.max, 0) : "—"}
        hint={
          kpis.peak
            ? `Pico del rango: ${formatBogotaShort(kpis.peak.ts)}`
            : "Sin datos en el rango"
        }
        icon={<Store />}
      />
      <KpiCard
        title="Promedio"
        value={kpis.avg !== null ? formatNumber(kpis.avg, 1) : "—"}
        hint="Sobre valores > 0 (sin bordes ~0)"
        icon={<Activity />}
      />
      <KpiCard
        title="Mínimo > 0"
        value={
          kpis.minPositive !== null ? formatNumber(kpis.minPositive, 0) : "—"
        }
        hint={`${formatNumber(kpis.samples, 0)} puntos agregados`}
        icon={<TrendingDown />}
      />
      <KpiCard
        title="Variación"
        value={
          variation !== null ? formatPercent(variation) : "—"
        }
        hint={`${kpis.variationLabel}${
          kpis.previousAvg !== null
            ? ` · prom. previo ${formatNumber(kpis.previousAvg, 1)}`
            : ""
        }`}
        icon={
          variation === null ? (
            <Activity />
          ) : variationPositive ? (
            <ArrowUpRight />
          ) : (
            <ArrowDownRight />
          )
        }
        accent={
          variation !== null ? (
            <span
              className={
                variationPositive
                  ? "text-xs font-medium text-emerald-500"
                  : "text-xs font-medium text-red-500"
              }
            >
              {variationPositive ? "▲" : "▼"}
            </span>
          ) : null
        }
      />
      <KpiCard
        title="Pico del día"
        value={
          kpis.lastDayPeak
            ? formatNumber(kpis.lastDayPeak.value, 0)
            : "—"
        }
        hint={
          kpis.lastDayPeak
            ? `${formatBogotaShort(kpis.lastDayPeak.ts)} (último día)`
            : "Sin datos el último día"
        }
        icon={<Clock />}
      />
    </div>
  );
}

