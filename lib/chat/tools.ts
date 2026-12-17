import "server-only";

import type { FunctionDeclaration } from "@google/genai";

import {
  compareDays,
  getBiggestDrops,
  getHourlyPattern,
  getSummaryData,
} from "@/lib/availability";
import {
  bogotaDayEndIso,
  bogotaDayStartIso,
  formatBogotaDateTime,
  formatHourLabel,
  isValidDateString,
} from "@/lib/time";

export const TOOL_DECLARATIONS: FunctionDeclaration[] = [
  {
    name: "getSummary",
    description:
      "Obtiene el resumen estadístico de tiendas visibles para un rango de fechas en hora Colombia: máximo, promedio (sobre valores > 0), mínimo > 0, número de muestras y pico con su fecha/hora, calculados en SQL sobre todo el rango.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        from: {
          type: "string",
          description: "Fecha inicial en formato YYYY-MM-DD (hora Colombia).",
        },
        to: {
          type: "string",
          description: "Fecha final en formato YYYY-MM-DD (hora Colombia).",
        },
      },
      required: ["from", "to"],
    },
  },
  {
    name: "getHourlyPattern",
    description:
      "Devuelve el promedio de tiendas visibles por hora del día (0 a 23, hora Colombia) para un rango de fechas. Las horas sin datos aparecen con valor null.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        from: {
          type: "string",
          description: "Fecha inicial en formato YYYY-MM-DD (hora Colombia).",
        },
        to: {
          type: "string",
          description: "Fecha final en formato YYYY-MM-DD (hora Colombia).",
        },
      },
      required: ["from", "to"],
    },
  },
  {
    name: "getBiggestDrops",
    description:
      "Devuelve las mayores caídas de tiendas visibles registradas por availability_drops en un rango de fechas, incluyendo fecha/hora Colombia, valor, valor previo y magnitud de la caída.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        from: {
          type: "string",
          description: "Fecha inicial en formato YYYY-MM-DD (hora Colombia).",
        },
        to: {
          type: "string",
          description: "Fecha final en formato YYYY-MM-DD (hora Colombia).",
        },
        limit: {
          type: "integer",
          description: "Número máximo de caídas a devolver (1 a 50).",
        },
      },
      required: ["from", "to"],
    },
  },
  {
    name: "compareDays",
    description:
      "Compara dos días calendario (hora Colombia) devolviendo promedio, máximo, mínimo > 0 y la variación porcentual del promedio del día B respecto al día A.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        dayA: {
          type: "string",
          description: "Primer día en formato YYYY-MM-DD (hora Colombia).",
        },
        dayB: {
          type: "string",
          description: "Segundo día en formato YYYY-MM-DD (hora Colombia).",
        },
      },
      required: ["dayA", "dayB"],
    },
  },
];

function getStringArg(
  args: Record<string, unknown> | undefined,
  key: string,
): string | null {
  const value = args?.[key];
  return typeof value === "string" ? value.trim() : null;
}

function getNumberArg(
  args: Record<string, unknown> | undefined,
  key: string,
): number | null {
  const value = args?.[key];
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function validateRangeArgs(args: Record<string, unknown> | undefined) {
  const from = getStringArg(args, "from");
  const to = getStringArg(args, "to");
  if (!from || !to) {
    return { error: "Debes indicar 'from' y 'to' en formato YYYY-MM-DD." } as const;
  }
  if (!isValidDateString(from) || !isValidDateString(to)) {
    return {
      error: "Las fechas deben ser válidas y usar el formato YYYY-MM-DD.",
    } as const;
  }
  if (from > to) {
    return {
      error: "La fecha inicial ('from') no puede ser posterior a la final ('to').",
    } as const;
  }
  const start = new Date(`${from}T12:00:00Z`).getTime();
  const end = new Date(`${to}T12:00:00Z`).getTime();
  const days = Math.round((end - start) / 86_400_000) + 1;
  if (days > 62) {
    return { error: "El rango máximo permitido es de 62 días." } as const;
  }
  return { from, to } as const;
}

function validateDayArg(
  args: Record<string, unknown> | undefined,
  key: string,
) {
  const value = getStringArg(args, key);
  if (!value || !isValidDateString(value)) {
    return {
      error: `Debes indicar '${key}' en formato YYYY-MM-DD.`,
    } as const;
  }
  return { value } as const;
}

export async function executeTool(
  name: string,
  args: Record<string, unknown> | undefined,
): Promise<Record<string, unknown>> {
  try {
    switch (name) {
      case "getSummary": {
        const range = validateRangeArgs(args);
        if ("error" in range) return { error: range.error };
        const summary = await getSummaryData(range.from, range.to);
        return {
          from: summary.from,
          to: summary.to,
          days: summary.days,
          timezone: "America/Bogota",
          points: summary.totalSamples,
          max: summary.stats.max,
          avgVisibleStores: summary.stats.avg,
          minPositive: summary.stats.minPositive,
          positiveSamples: summary.stats.samples,
          peak: summary.stats.peak
            ? {
                value: summary.stats.peak.value,
                timestamp: formatBogotaDateTime(summary.stats.peak.ts),
                ts: summary.stats.peak.ts,
              }
            : null,
          note: "Métricas agregadas en SQL sobre todo el rango y calculadas solo sobre valores > 0. Los valores ~0 corresponden a bordes de la ventana diaria, no a caídas. Los huecos de la madrugada son ausencia de datos.",
        };
      }

      case "getHourlyPattern": {
        const range = validateRangeArgs(args);
        if ("error" in range) return { error: range.error };
        const hours = await getHourlyPattern(
          bogotaDayStartIso(range.from),
          bogotaDayEndIso(range.to),
        );
        return {
          from: range.from,
          to: range.to,
          timezone: "America/Bogota",
          hours: hours.map((item) => ({
            hour: item.hour,
            label: formatHourLabel(item.hour),
            avgVisibleStores: item.value,
            samples: item.samples,
          })),
          note: "Las horas con avgVisibleStores null no tienen datos (madrugada): es ausencia de datos, no una caída.",
        };
      }

      case "getBiggestDrops": {
        const range = validateRangeArgs(args);
        if ("error" in range) return { error: range.error };
        const rawLimit = getNumberArg(args, "limit");
        const limit =
          rawLimit === null
            ? 10
            : Math.min(50, Math.max(1, Math.round(rawLimit)));
        const drops = await getBiggestDrops(
          bogotaDayStartIso(range.from),
          bogotaDayEndIso(range.to),
          limit,
        );
        return {
          from: range.from,
          to: range.to,
          timezone: "America/Bogota",
          count: drops.length,
          drops: drops.map((drop) => ({
            timestamp: formatBogotaDateTime(drop.ts),
            ts: drop.ts,
            value: drop.value,
            previousValue: drop.previousValue,
            dropAbs: drop.dropAbs,
            dropPct: drop.dropPct,
          })),
          note: "Datos devueltos por availability_drops. Los huecos nocturnos son ausencia de datos, no caídas.",
        };
      }

      case "compareDays": {
        const a = validateDayArg(args, "dayA");
        if ("error" in a) return { error: a.error };
        const b = validateDayArg(args, "dayB");
        if ("error" in b) return { error: b.error };
        const result = await compareDays(a.value, b.value);
        return {
          timezone: "America/Bogota",
          dayA: result.dayA,
          dayB: result.dayB,
          deltaPctAvgBvsA: result.deltaPct,
          note: "Promedios, máximos y mínimos agregados en SQL sobre cada día completo y calculados solo sobre valores > 0. Los huecos de la madrugada son ausencia de datos, no caídas.",
        };
      }

      default:
        return { error: `Herramienta desconocida: ${name}` };
    }
  } catch (error) {
    return {
      error:
        error instanceof Error
          ? error.message
          : "Error al ejecutar la herramienta.",
    };
  }
}
