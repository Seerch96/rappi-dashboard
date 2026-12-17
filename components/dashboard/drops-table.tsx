"use client";

import { TrendingDown } from "lucide-react";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { DropPoint } from "@/lib/availability";
import {
  bogotaDayKey,
  formatBogotaDay,
  formatBogotaTime,
  formatNumber,
  formatPercent,
} from "@/lib/time";

export function DropsTable({
  drops,
  loading,
}: {
  drops: DropPoint[];
  loading: boolean;
}) {
  return (
    <Card className="overflow-hidden">
      <CardHeader className="gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <CardTitle>Mayores caídas</CardTitle>
          <CardDescription>
            Caídas detectadas por{" "}
            <code className="rounded bg-muted px-1 py-0.5 text-[11px]">
              availability_drops
            </code>{" "}
            en el rango, ordenadas por magnitud.
          </CardDescription>
        </div>
        {drops.length > 0 && !loading && (
          <span className="inline-flex w-fit items-center rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
            {formatNumber(drops.length, 0)}{" "}
            {drops.length === 1 ? "registro" : "registros"}
          </span>
        )}
      </CardHeader>
      <CardContent className="px-0">
        {loading && drops.length === 0 ? (
          <div className="space-y-2 px-4">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="h-11 w-full rounded-xl" />
            ))}
          </div>
        ) : drops.length === 0 ? (
          <div className="mx-4 flex h-56 flex-col items-center justify-center gap-2 rounded-2xl bg-muted/40 text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <TrendingDown className="size-5" />
            </span>
            <p className="text-sm font-semibold">Todo tranquilo por aquí</p>
            <p className="max-w-xs text-xs text-muted-foreground">
              No se registran caídas en el rango seleccionado.
            </p>
          </div>
        ) : (
          <div className={loading ? "opacity-60 transition-opacity" : ""}>
            <Table>
              <TableHeader>
                <TableRow className="border-border/80 bg-muted/30 hover:bg-muted/30">
                  <TableHead className="h-11 w-12 pl-5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                    #
                  </TableHead>
                  <TableHead className="h-11 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                    Fecha y hora (Bogotá)
                  </TableHead>
                  <TableHead className="h-11 text-right text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                    Valor
                  </TableHead>
                  <TableHead className="hidden h-11 text-right text-[11px] font-semibold tracking-wide text-muted-foreground uppercase sm:table-cell">
                    Valor previo
                  </TableHead>
                  <TableHead className="h-11 pr-5 text-right text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                    Caída
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {drops.map((drop, index) => (
                  <TableRow
                    key={`${drop.ts}-${index}`}
                    className="group border-border/70 transition-colors hover:bg-primary/[0.04]"
                  >
                    <TableCell className="py-3.5 pl-5">
                      <span className="flex size-6 items-center justify-center rounded-full bg-primary/10 text-[11px] font-bold text-primary">
                        {index + 1}
                      </span>
                    </TableCell>
                    <TableCell className="py-3.5 text-xs sm:text-sm">
                      <span className="inline-flex flex-wrap items-center gap-x-1.5">
                        <span className="font-medium">
                          {formatBogotaDay(bogotaDayKey(drop.ts))}
                        </span>
                        <span className="text-muted-foreground">·</span>
                        <span className="text-muted-foreground tabular-nums">
                          {formatBogotaTime(drop.ts)}
                        </span>
                      </span>
                    </TableCell>
                    <TableCell className="py-3.5 text-right font-semibold tabular-nums">
                      {formatNumber(drop.value, 0)}
                    </TableCell>
                    <TableCell className="hidden py-3.5 text-right text-muted-foreground tabular-nums sm:table-cell">
                      {drop.previousValue !== null
                        ? formatNumber(drop.previousValue, 0)
                        : "—"}
                    </TableCell>
                    <TableCell className="py-3.5 pr-5 text-right">
                      {drop.dropAbs !== null || drop.dropPct !== null ? (
                        <span className="inline-flex items-center justify-end gap-2">
                          {drop.dropAbs !== null && (
                            <span className="text-sm font-semibold text-foreground tabular-nums">
                              −{formatNumber(drop.dropAbs, 0)}
                            </span>
                          )}
                          {drop.dropPct !== null && (
                            <span className="inline-flex items-center rounded-full bg-red-500/10 px-2 py-0.5 text-[11px] font-semibold text-red-600 tabular-nums dark:text-red-400">
                              {formatPercent(-Math.abs(drop.dropPct))}
                            </span>
                          )}
                        </span>
                      ) : (
                        "—"
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
