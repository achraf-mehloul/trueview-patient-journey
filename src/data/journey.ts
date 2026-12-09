import { addDays, format, parseISO } from "date-fns";
import { byDateTime, todayStr } from "./helpers";
import type { Appointment, Patient, TreatmentPlan } from "./types";

export interface JourneyStep {
  stage: string;
  date: string;
  description: string;
  state: "done" | "current" | "upcoming";
}

/** Builds the chronological patient journey from the patient's records. */
export function buildJourney(
  p: Patient,
  plan: TreatmentPlan | undefined,
  appointments: Appointment[],
  doctorName: string,
): JourneyStep[] {
  const today = todayStr();
  const plus = (s: string, n: number) => format(addDays(parseISO(s), n), "yyyy-MM-dd");
  const past = (date: string): JourneyStep["state"] => (date <= today ? "done" : "upcoming");
  const consult = plus(p.diagnosisDate, 5);
  const tests = plus(p.diagnosisDate, 11);
  const next = appointments
    .filter((a) => a.patientId === p.id && a.status === "Upcoming" && a.date >= today)
    .sort(byDateTime)[0];
  const followState: JourneyStep["state"] =
    p.status === "Treatment Completed" || p.status === "Follow-up Required" ? "current" : "upcoming";

  return [
    { stage: "Initial Registration", date: p.registeredAt, description: `Patient record ${p.id} created.`, state: "done" },
    { stage: "Diagnosis", date: p.diagnosisDate, description: `${p.diagnosis} · ${p.stage}`, state: past(p.diagnosisDate) },
    { stage: "Medical Consultation", date: consult, description: `Consultation with ${doctorName}.`, state: past(consult) },
    {
      stage: "Medical Tests",
      date: tests,
      description: `${p.documents.length} report${p.documents.length === 1 ? "" : "s"} on file.`,
      state: past(tests),
    },
    plan
      ? { stage: "Treatment Plan Created", date: plan.startDate, description: `${plan.id} · ${plan.name}`, state: "done" }
      : {
          stage: "Treatment Plan Created",
          date: "",
          description: "No treatment plan on record yet.",
          state: p.status === "Under Observation" ? "current" : "upcoming",
        },
    plan
      ? {
          stage: "Chemotherapy Sessions",
          date: plan.startDate,
          description: `${plan.completedSessions} of ${plan.plannedSessions} planned sessions completed.`,
          state: plan.completedSessions >= plan.plannedSessions ? "done" : "current",
        }
      : { stage: "Chemotherapy Sessions", date: "", description: "Not started.", state: "upcoming" },
    {
      stage: "Follow-up Consultations",
      date: next?.date ?? "",
      description: next ? `Next: ${next.purpose}.` : "No follow-up appointment booked.",
      state: followState,
    },
  ];
}
