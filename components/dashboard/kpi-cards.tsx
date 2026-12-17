"use client";

import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Flame,
  Store,
  TrendingDown,
} from "lucide-react";
import type { ReactNode } from "react";

import type { Kpis } from "@/lib/availability";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatBogotaShort, formatNumber, formatPercent } from "@/lib/time";
import { cn } from "@/lib/utils";

function KpiCard({
  title,
  value,
  hint,
  icon,
  footer,
}: {
  title: string;
  value: ReactNode;
  hint: string;
  icon: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <Card className="min-w-0 p-0">
      <CardContent className="flex h-full flex-col gap-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary [&_svg]:size-[18px]">
            {icon}
          </span>
          {footer}
        </div>
        <div className="space-y-1">
          <p className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
            {title}
          </p>
          <div className="text-3xl leading-none font-bold tracking-tight text-foreground tabular-nums">
            {value}
          </div>
          <p
            className="line-clamp-2 pt-0.5 text-xs text-muted-foreground"
            title={hint}
          >
            {hint}
          </p>
        </div>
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
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {Array.from({ length: 5 }).map((_, index) => (
          <Skeleton key={index} className="h-[156px] rounded-2xl" />
        ))}
      </div>
    );
  }

  if (!kpis) return null;

  const variation = kpis.variationPct;
  const variationPositive = variation !== null && variation >= 0;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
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
        hint={`${formatNumber(kpis.samples, 0)} muestras con valor > 0`}
        icon={<TrendingDown />}
      />
      <KpiCard
        title="Variación"
        value={
          variation !== null ? (
            <span
              className={cn(
                "inline-flex items-center gap-1",
                variationPositive
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-red-600 dark:text-red-400",
              )}
            >
              {variationPositive ? (
                <ArrowUpRight className="size-6 stroke-[2.5]" />
              ) : (
                <ArrowDownRight className="size-6 stroke-[2.5]" />
              )}
              {formatPercent(variation)}
            </span>
          ) : (
            "—"
          )
        }
        hint={`${kpis.variationLabel}${
          kpis.previousAvg !== null
            ? ` · prom. previo ${formatNumber(kpis.previousAvg, 1)}`
            : ""
        }`}
        icon={variationPositive ? <ArrowUpRight /> : <ArrowDownRight />}
      />
      <KpiCard
        title="Pico del día"
        value={
          kpis.lastDayPeak ? formatNumber(kpis.lastDayPeak.value, 0) : "—"
        }
        hint={
          kpis.lastDayPeak
            ? `${formatBogotaShort(kpis.lastDayPeak.ts)} (último día)`
            : "Sin datos el último día"
        }
        icon={<Flame />}
      />
    </div>
  );
}
