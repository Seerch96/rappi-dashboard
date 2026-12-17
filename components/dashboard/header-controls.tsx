"use client";

import {
  MINUTE_OPTIONS,
  RANGE_OPTIONS,
  useDashboardControls,
} from "@/components/dashboard/dashboard-controls";
import { cn } from "@/lib/utils";

function SegmentedControl({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex shrink-0 items-center gap-0.5 rounded-full border border-border bg-card/80 p-1"
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={cn(
              "rounded-full px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
              active
                ? "bg-primary/10 font-semibold text-primary ring-1 ring-primary/20"
                : "text-muted-foreground hover:bg-primary/5 hover:text-foreground",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export function HeaderControls() {
  const { rangeDays, minutes, setRangeDays, setMinutes } =
    useDashboardControls();

  return (
    <div className="order-3 flex w-full items-center gap-2 overflow-x-auto pb-0.5 lg:order-none lg:ml-auto lg:w-auto lg:overflow-visible lg:pb-0">
      <SegmentedControl
        label="Rango del gráfico"
        value={rangeDays}
        options={RANGE_OPTIONS}
        onChange={setRangeDays}
      />
      <SegmentedControl
        label="Agregación"
        value={minutes}
        options={MINUTE_OPTIONS}
        onChange={setMinutes}
      />
    </div>
  );
}
