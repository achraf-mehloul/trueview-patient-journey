import type { AppData, ChemoSession } from "./types";

/**
 * Saves a chemotherapy session (new or edited) and keeps the linked treatment plan's
 * completed-session count in step when a session becomes, or stops being, Completed.
 */
export function saveSession(d: AppData, session: ChemoSession): AppData {
  const prev = d.sessions.find((s) => s.id === session.id);
  const delta = (session.status === "Completed" ? 1 : 0) - (prev?.status === "Completed" ? 1 : 0);
  const sessions = prev
    ? d.sessions.map((s) => (s.id === session.id ? session : s))
    : [...d.sessions, session];
  const plans =
    delta === 0
      ? d.plans
      : d.plans.map((p) =>
          p.id === session.planId
            ? { ...p, completedSessions: Math.max(0, Math.min(p.plannedSessions, p.completedSessions + delta)) }
            : p,
        );
  return { ...d, sessions, plans };
}

export function removeSession(d: AppData, id: string): AppData {
  const prev = d.sessions.find((s) => s.id === id);
  if (!prev) return d;
  const plans =
    prev.status === "Completed"
      ? d.plans.map((p) =>
          p.id === prev.planId ? { ...p, completedSessions: Math.max(0, p.completedSessions - 1) } : p,
        )
      : d.plans;
  return { ...d, plans, sessions: d.sessions.filter((s) => s.id !== id) };
}

/** Removes a patient together with their plans, sessions and appointments. */
export function removePatient(d: AppData, id: string): AppData {
  return {
    ...d,
    patients: d.patients.filter((p) => p.id !== id),
    plans: d.plans.filter((p) => p.patientId !== id),
    sessions: d.sessions.filter((s) => s.patientId !== id),
    appointments: d.appointments.filter((a) => a.patientId !== id),
  };
}
