import { addDays, format, formatDistanceToNow, parseISO } from "date-fns";
import type {
  AppData,
  Appointment,
  ChemoSession,
  Medication,
  Patient,
  StockStatus,
  TreatmentPlan,
} from "./types";

export const todayStr = () => format(new Date(), "yyyy-MM-dd");
export const offsetDate = (days: number) => format(addDays(new Date(), days), "yyyy-MM-dd");
export const fmtDate = (s: string) => (s ? format(parseISO(s), "MMM d, yyyy") : "—");
export const fmtShort = (s: string) => (s ? format(parseISO(s), "EEE, MMM d") : "—");
export const relTime = (iso: string) => formatDistanceToNow(parseISO(iso), { addSuffix: true });

export function fmtTime(t: string) {
  const [h, m] = t.split(":");
  const hh = Number(h ?? 0);
  return `${((hh + 11) % 12) + 1}:${m ?? "00"} ${hh >= 12 ? "PM" : "AM"}`;
}

export function initials(name: string) {
  return name
    .replace(/^Dr\.\s*/, "")
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join("");
}

/** Stock rule: nothing left is "Out of Stock"; at or below the minimum is "Low Stock". */
export function stockStatus(m: Pick<Medication, "quantity" | "minStock">): StockStatus {
  if (m.quantity <= 0) return "Out of Stock";
  if (m.quantity <= m.minStock) return "Low Stock";
  return "In Stock";
}

export function nextId(prefix: string, ids: string[], start: number) {
  const max = ids.reduce((acc, id) => {
    const n = Number(id.replace(/\D/g, ""));
    return Number.isFinite(n) && n > acc ? n : acc;
  }, start - 1);
  return `${prefix}${max + 1}`;
}

export const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

export function planProgress(p: TreatmentPlan) {
  if (p.plannedSessions <= 0) return 0;
  return Math.min(100, Math.round((p.completedSessions / p.plannedSessions) * 100));
}

export function byDateTime<T extends { date: string; time: string }>(a: T, b: T) {
  return `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`);
}

/** Most recent completed visit (appointment or chemotherapy session) for a patient. */
export function lastVisit(patient: Patient, appointments: Appointment[], sessions: ChemoSession[]) {
  const dates = [
    ...appointments
      .filter((a) => a.patientId === patient.id && a.status === "Completed")
      .map((a) => a.date),
    ...sessions.filter((s) => s.patientId === patient.id && s.status === "Completed").map((s) => s.date),
    patient.lastAppointment,
  ].filter(Boolean);
  return dates.sort().at(-1) ?? "";
}

export function dashboardStats(data: AppData) {
  const today = todayStr();
  return {
    totalPatients: data.patients.length,
    activeTreatments: data.plans.filter((p) => p.status === "Active").length,
    scheduledSessions: data.sessions.filter((s) => s.status === "Scheduled").length,
    upcomingAppointments: data.appointments.filter((a) => a.status === "Upcoming" && a.date >= today)
      .length,
    followUp: data.patients.filter((p) => p.status === "Follow-up Required").length,
  };
}

export function toCsv(rows: (string | number)[][]) {
  return rows
    .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
    .join("\n");
}

export function downloadFile(filename: string, content: string, mime = "text/csv;charset=utf-8") {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
