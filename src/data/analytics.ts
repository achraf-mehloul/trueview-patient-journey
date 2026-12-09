import { addDays, endOfMonth, format, parseISO, startOfMonth, subMonths } from "date-fns";
import type { AppData, ChemoSession, Patient, TreatmentPlan } from "./types";

export const COLORS = {
  primary: "var(--chart-1)",
  success: "var(--chart-2)",
  warning: "var(--chart-3)",
  danger: "var(--chart-4)",
  lavender: "var(--chart-5)",
  navy: "var(--chart-6)",
  muted: "var(--muted-foreground)",
} as const;

export const STATUS_COLOR: Record<string, string> = {
  "Active Treatment": COLORS.primary,
  "Under Observation": COLORS.lavender,
  "Follow-up Required": COLORS.warning,
  "Treatment Completed": COLORS.success,
  Scheduled: COLORS.primary,
  Upcoming: COLORS.primary,
  Active: COLORS.primary,
  Completed: COLORS.success,
  Pending: COLORS.warning,
  Planned: COLORS.lavender,
  "On Hold": COLORS.warning,
  Cancelled: COLORS.danger,
  "In Stock": COLORS.success,
  "Low Stock": COLORS.warning,
  "Out of Stock": COLORS.danger,
};

export function countBy<T>(items: T[], key: (t: T) => string, order?: string[]) {
  const map = new Map<string, number>();
  for (const k of order ?? []) map.set(k, 0);
  for (const it of items) map.set(key(it), (map.get(key(it)) ?? 0) + 1);
  return [...map.entries()].map(([name, value]) => ({ name, value }));
}

export function registrationsByMonth(patients: Patient[], months = 12) {
  const now = new Date();
  return Array.from({ length: months }, (_, i) => {
    const m = subMonths(now, months - 1 - i);
    const from = format(startOfMonth(m), "yyyy-MM-dd");
    const to = format(endOfMonth(m), "yyyy-MM-dd");
    return {
      month: format(m, "MMM"),
      "New registrations": patients.filter((p) => p.registeredAt >= from && p.registeredAt <= to).length,
      "Total patients": patients.filter((p) => p.registeredAt <= to).length,
    };
  });
}

export function sessionsByDay(sessions: ChemoSession[], fromOffset: number, toOffset: number) {
  const now = new Date();
  const out = [];
  for (let i = fromOffset; i <= toOffset; i++) {
    const day = addDays(now, i);
    const key = format(day, "yyyy-MM-dd");
    const list = sessions.filter((s) => s.date === key);
    out.push({
      day: i === 0 ? "Today" : format(day, "MMM d"),
      Completed: list.filter((s) => s.status === "Completed").length,
      Scheduled: list.filter((s) => s.status === "Scheduled").length,
      Pending: list.filter((s) => s.status === "Pending").length,
      Cancelled: list.filter((s) => s.status === "Cancelled").length,
    });
  }
  return out;
}

/** Sessions delivered so far per plan start month: a simple treatment-activity trend. */
export function treatmentTrend(plans: TreatmentPlan[], months = 12) {
  const now = new Date();
  return Array.from({ length: months }, (_, i) => {
    const m = subMonths(now, months - 1 - i);
    const end = endOfMonth(m);
    let delivered = 0;
    let active = 0;
    for (const p of plans) {
      const start = parseISO(p.startDate);
      if (start > end) continue;
      const elapsed = Math.floor((end.getTime() - start.getTime()) / 86_400_000 / p.intervalDays) + 1;
      const doneByThen = Math.min(p.completedSessions, Math.max(0, elapsed));
      const prevEnd = endOfMonth(subMonths(m, 1));
      const prevElapsed =
        start > prevEnd ? 0 : Math.floor((prevEnd.getTime() - start.getTime()) / 86_400_000 / p.intervalDays) + 1;
      const doneBefore = Math.min(p.completedSessions, Math.max(0, prevElapsed));
      delivered += doneByThen - doneBefore;
      if (doneBefore < p.plannedSessions && p.status !== "Planned") active += doneByThen > doneBefore ? 1 : 0;
    }
    return { month: format(m, "MMM"), "Sessions delivered": delivered, "Plans in progress": active };
  });
}

export function inRange<T>(items: T[], date: (t: T) => string, days: number | null) {
  if (days === null) return items;
  const from = format(addDays(new Date(), -days), "yyyy-MM-dd");
  const to = format(addDays(new Date(), days), "yyyy-MM-dd");
  return items.filter((t) => date(t) >= from && date(t) <= to);
}

export type { AppData };
