"use client";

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
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import type { DropPoint } from "@/lib/availability";
import {
  formatBogotaDateTime,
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
      <CardHeader>
        <CardTitle>Mayores caídas</CardTitle>
        <CardDescription>
          Caídas detectadas por <code className="text-xs">availability_drops</code>{" "}
          en el rango, ordenadas por magnitud.
        </CardDescription>
      </CardHeader>
      <CardContent className="px-0">
        {loading && drops.length === 0 ? (
          <div className="space-y-2 px-4">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="h-9 w-full" />
            ))}
          </div>
        ) : drops.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-muted-foreground">
            No se registran caídas en el rango.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10 pl-4">#</TableHead>
                  <TableHead>Fecha y hora (Bogotá)</TableHead>
                  <TableHead className="text-right">Valor</TableHead>
                  <TableHead className="text-right">Valor previo</TableHead>
                  <TableHead className="pr-4 text-right">Caída</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {drops.map((drop, index) => (
                  <TableRow key={`${drop.ts}-${index}`}>
                    <TableCell className="pl-4 text-muted-foreground tabular-nums">
                      {index + 1}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-xs sm:text-sm">
                      {formatBogotaDateTime(drop.ts)}
                    </TableCell>
                    <TableCell className="text-right font-medium tabular-nums">
                      {formatNumber(drop.value, 0)}
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground tabular-nums">
                      {drop.previousValue !== null
                        ? formatNumber(drop.previousValue, 0)
                        : "—"}
                    </TableCell>
                    <TableCell className="pr-4 text-right">
                      {drop.dropAbs !== null || drop.dropPct !== null ? (
                        <Badge
                          variant="outline"
                          className="border-red-500/30 bg-red-500/10 font-medium text-red-500 tabular-nums"
                        >
                          {drop.dropAbs !== null
                            ? `−${formatNumber(drop.dropAbs, 0)}`
                            : ""}
                          {drop.dropAbs !== null && drop.dropPct !== null
                            ? " · "
                            : ""}
                          {drop.dropPct !== null
                            ? formatPercent(-Math.abs(drop.dropPct))
                            : ""}
                        </Badge>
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
