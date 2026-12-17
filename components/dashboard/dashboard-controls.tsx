"use client";

import {
  createContext,
  useContext,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";

import { DATASET_END, DATASET_START } from "@/lib/time";

export const RANGE_OPTIONS = [
  { value: "1", label: "1 día" },
  { value: "3", label: "3 días" },
  { value: "7", label: "7 días" },
  { value: "0", label: "Todo" },
];

export const MINUTE_OPTIONS = [
  { value: "5", label: "5 min" },
  { value: "15", label: "15 min" },
  { value: "60", label: "60 min" },
];

type DashboardControlsValue = {
  from: string;
  to: string;
  rangeDays: string;
  minutes: string;
  setFrom: Dispatch<SetStateAction<string>>;
  setTo: Dispatch<SetStateAction<string>>;
  setRangeDays: Dispatch<SetStateAction<string>>;
  setMinutes: Dispatch<SetStateAction<string>>;
};

const DashboardControlsContext = createContext<DashboardControlsValue | null>(
  null,
);

export function DashboardProvider({ children }: { children: ReactNode }) {
  const [from, setFrom] = useState(DATASET_START);
  const [to, setTo] = useState(DATASET_END);
  const [rangeDays, setRangeDays] = useState("3");
  const [minutes, setMinutes] = useState("15");

  return (
    <DashboardControlsContext
      value={{
        from,
        to,
        rangeDays,
        minutes,
        setFrom,
        setTo,
        setRangeDays,
        setMinutes,
      }}
    >
      {children}
    </DashboardControlsContext>
  );
}

export function useDashboardControls() {
  const context = useContext(DashboardControlsContext);
  if (!context) {
    throw new Error(
      "useDashboardControls debe usarse dentro de DashboardProvider",
    );
  }
  return context;
}
