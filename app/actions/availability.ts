"use server";

import {
  compareDays,
  getBiggestDrops,
  getHourlyPattern,
  getKpis,
  getSeriesForChart,
} from "@/lib/availability";
import { createClient } from "@/lib/supabase/server";
import { isValidDateString } from "@/lib/time";

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("No autorizado. Inicia sesión nuevamente.");
  }
}

function validateDay(value: string, field: string) {
  if (!isValidDateString(value)) {
    throw new Error(`Fecha inválida en ${field}. Usa el formato AAAA-MM-DD.`);
  }
}

function validateRange(from: string, to: string) {
  validateDay(from, "desde");
  validateDay(to, "hasta");
  if (from > to) {
    throw new Error("La fecha inicial no puede ser posterior a la final.");
  }
  const start = new Date(`${from}T12:00:00Z`).getTime();
  const end = new Date(`${to}T12:00:00Z`).getTime();
  const days = Math.round((end - start) / 86_400_000) + 1;
  if (days > 62) {
    throw new Error("El rango máximo permitido es de 62 días.");
  }
}

export async function loadOverviewAction(input: { from: string; to: string }) {
  await requireUser();
  const { from, to } = input;
  validateRange(from, to);

  try {
    const [kpis, hourly, drops] = await Promise.all([
      getKpis(from, to),
      getHourlyPattern(from, to),
      getBiggestDrops(from, to, 10),
    ]);
    return { ok: true as const, kpis, hourly, drops, from, to };
  } catch (error) {
    return {
      ok: false as const,
      error:
        error instanceof Error
          ? error.message
          : "No se pudieron cargar los datos.",
    };
  }
}

export async function loadSeriesAction(input: {
  from: string;
  to: string;
  minutes: number;
  rangeDays: number;
}) {
  await requireUser();
  validateRange(input.from, input.to);
  const allowedMinutes = [5, 15, 60];
  if (!allowedMinutes.includes(input.minutes)) {
    throw new Error("Agregación no permitida.");
  }
  if (![0, 1, 3, 7].includes(input.rangeDays)) {
    throw new Error("Rango no permitido.");
  }

  try {
    const result = await getSeriesForChart(input);
    return { ok: true as const, ...result };
  } catch (error) {
    return {
      ok: false as const,
      error:
        error instanceof Error
          ? error.message
          : "No se pudo cargar la serie.",
    };
  }
}

export async function compareDaysAction(input: { dayA: string; dayB: string }) {
  await requireUser();
  validateDay(input.dayA, "día A");
  validateDay(input.dayB, "día B");

  try {
    const result = await compareDays(input.dayA, input.dayB);
    return { ok: true as const, ...result };
  } catch (error) {
    return {
      ok: false as const,
      error:
        error instanceof Error
          ? error.message
          : "No se pudo comparar los días.",
    };
  }
}
