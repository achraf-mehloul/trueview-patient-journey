import { byDateTime } from "./helpers";
import type { AppData, SideEffect } from "./types";

/** Demo views share the admin store; patient context is not an authorization boundary. */
export function patientRecords(data: AppData, patientId: string) {
  return {
    plans: data.plans.filter((p) => p.patientId === patientId),
    sessions: data.sessions.filter((s) => s.patientId === patientId).sort(byDateTime),
    appointments: data.appointments.filter((a) => a.patientId === patientId).sort(byDateTime),
    activity: data.activity.filter((a) => a.patientId === patientId),
  };
}

export function reportPatientSymptom(data: AppData, patientId: string, effect: SideEffect): AppData {
  if (effect.symptom.trim().length < 3) throw new Error("Describe the symptom using at least 3 characters.");
  if (!data.patients.some((p) => p.id === patientId)) throw new Error("Patient no longer exists.");
  return { ...data, patients: data.patients.map((p) => p.id === patientId ? { ...p, sideEffects: [{ ...effect, source: "patient", symptom: effect.symptom.trim() }, ...p.sideEffects] } : p) };
}

export function updatePortalStock(data: AppData, medicationId: string, quantity: number): AppData {
  if (!Number.isSafeInteger(quantity) || quantity < 0) throw new Error("Enter a non-negative whole quantity.");
  if (!data.medications.some((m) => m.id === medicationId)) throw new Error("Medication no longer exists.");
  return { ...data, medications: data.medications.map((m) => m.id === medicationId ? { ...m, quantity } : m) };
}