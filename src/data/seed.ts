import { addDays, format, subMinutes } from "date-fns";
import type {
  AppData,
  Appointment,
  ChemoSession,
  MedicalDocument,
  Patient,
  PatientStatus,
  SessionStatus,
  SideEffect,
  TreatmentPlan,
} from "./types";

export const DATA_VERSION = 1;

/** Builds the fictional demonstration dataset, with dates placed around today. */
export function buildSeed(): AppData {
  const now = new Date();
  const d = (n: number) => format(addDays(now, n), "yyyy-MM-dd");
  const ago = (minutes: number) => subMinutes(now, minutes).toISOString();

  const doctors = [
    { id: "DR-01", name: "Dr. Amelia Hartwell", specialty: "Medical Oncology" },
    { id: "DR-02", name: "Dr. Karim Benali", specialty: "Hematology-Oncology" },
    { id: "DR-03", name: "Dr. Sofia Marchetti", specialty: "Radiation Oncology" },
    { id: "DR-04", name: "Dr. Daniel Okafor", specialty: "Surgical Oncology" },
    { id: "DR-05", name: "Dr. Lena Vogel", specialty: "Medical Oncology" },
    { id: "DR-06", name: "Dr. Youssef El Amrani", specialty: "Clinical Oncology" },
  ];

  const docSet = (pid: string, doctor: string, base: number, count: number): MedicalDocument[] => {
    const all: Omit<MedicalDocument, "id">[] = [
      {
        title: "Pathology Report",
        type: "Pathology",
        date: d(base),
        author: "Central Pathology Lab",
        size: "412 KB",
        summary:
          "Fictional pathology record created for demonstration. Specimen received and processed; findings were reviewed by the care team and filed in the patient record.",
      },
      {
        title: "Imaging Summary — CT",
        type: "Imaging",
        date: d(base + 6),
        author: "Radiology Department",
        size: "2.1 MB",
        summary:
          "Fictional imaging summary created for demonstration. Study completed as scheduled and the report was shared with the assigned oncologist.",
      },
      {
        title: "Blood Panel Analysis",
        type: "Laboratory",
        date: d(base + 12),
        author: "Hematology Lab",
        size: "186 KB",
        summary:
          "Fictional laboratory analysis created for demonstration. Panel collected before the treatment cycle and recorded for administrative tracking.",
      },
      {
        title: "Treatment Consent Form",
        type: "Administrative",
        date: d(base + 15),
        author: doctor,
        size: "94 KB",
        summary:
          "Fictional consent record created for demonstration. Signed copy stored with the patient file.",
      },
    ];
    return all.slice(0, count).map((x, i) => ({ ...x, id: `${pid}-DOC-${i + 1}` }));
  };

  const fx = (
    pid: string,
    items: [string, SideEffect["severity"], number, SideEffect["status"], string][],
  ): SideEffect[] =>
    items.map(([symptom, severity, off, status, note], i) => ({
      id: `${pid}-SE-${i + 1}`,
      symptom,
      severity,
      reportedAt: d(off),
      status,
      note,
    }));

  type Row = [
    string, string, number, Patient["gender"], string, string, number, string, PatientStatus,
    number, number, string, number,
  ];
  // id, name, age, gender, cancer type, stage, doctor index, diagnosis, status, registered, last visit, notes, docs
  const rows: Row[] = [
    ["TV-1001", "Nadia Rahmani", 54, "Female", "Breast", "Stage II", 0, "Invasive ductal carcinoma, left breast", "Active Treatment", -160, -6, "Tolerating the current cycle well. Family support in place; transport arranged for session days.", 4],
    ["TV-1002", "Thomas Whitfield", 67, "Male", "Lung", "Stage III", 1, "Non-small cell lung carcinoma", "Active Treatment", -130, -2, "Session 4 was rescheduled at the patient's request. Requires wheelchair assistance on arrival.", 4],
    ["TV-1003", "Elena Castillo", 45, "Female", "Colorectal", "Stage II", 4, "Adenocarcinoma of the sigmoid colon", "Active Treatment", -110, -3, "Nutrition counselling completed. Prefers morning appointments.", 3],
    ["TV-1004", "Marcus Lindqvist", 59, "Male", "Prostate", "Stage I", 3, "Localised prostate adenocarcinoma", "Under Observation", -200, -34, "On active surveillance. Review scheduled every three months.", 0],
    ["TV-1005", "Amina Belkacem", 38, "Female", "Breast", "Stage I", 0, "Early-stage ductal carcinoma", "Treatment Completed", -320, -48, "Completed all planned sessions. Now in the survivorship follow-up programme.", 4],
    ["TV-1006", "Henry Okonkwo", 72, "Male", "Lymphoma", "Stage III", 1, "Diffuse large B-cell lymphoma", "Active Treatment", -90, -2, "Lives alone; community nurse visits twice weekly.", 3],
    ["TV-1007", "Isabelle Fournier", 61, "Female", "Ovarian", "Stage III", 5, "High-grade serous ovarian carcinoma", "Active Treatment", -75, -3, "Session 4 is pending laboratory clearance.", 3],
    ["TV-1008", "Rafael Monteiro", 50, "Male", "Colorectal", "Stage III", 4, "Rectal adenocarcinoma", "Follow-up Required", -240, -62, "Missed the last scheduled review. Care coordinator to confirm the new date.", 2],
    ["TV-1009", "Sara Lindholm", 33, "Female", "Leukemia", "Not staged", 1, "Acute lymphoblastic leukemia", "Active Treatment", -45, -1, "Recently started treatment. Interpreter not required.", 2],
    ["TV-1010", "Omar Haddad", 64, "Male", "Lung", "Stage II", 5, "Lung adenocarcinoma, right upper lobe", "Follow-up Required", -280, -75, "Follow-up imaging review is due.", 3],
    ["TV-1011", "Grace Thornton", 57, "Female", "Breast", "Stage II", 2, "Lobular carcinoma, right breast", "Under Observation", -20, -14, "", 1],
    ["TV-1012", "Viktor Petrov", 69, "Male", "Pancreatic", "Stage II", 3, "Pancreatic ductal adenocarcinoma", "Treatment Completed", -350, -58, "Treatment completed. Annual survivorship review booked.", 4],
  ];

  const effects: Record<string, SideEffect[]> = {
    "TV-1001": fx("TV-1001", [
      ["Fatigue", "Moderate", -6, "Monitoring", "Reported after session 5."],
      ["Nausea", "Mild", -27, "Resolved", "Resolved within three days."],
    ]),
    "TV-1002": fx("TV-1002", [
      ["Shortness of breath", "Moderate", -4, "Escalated", "Flagged to the assigned oncologist for review."],
      ["Loss of appetite", "Mild", -19, "Monitoring", "Dietitian informed."],
    ]),
    "TV-1003": fx("TV-1003", [["Tingling in hands", "Mild", -4, "Monitoring", "Noted at check-in."]]),
    "TV-1006": fx("TV-1006", [
      ["Fever", "Severe", -1, "Escalated", "Reported by community nurse; team notified."],
      ["Fatigue", "Mild", -15, "Resolved", "No longer reported."],
    ]),
    "TV-1007": fx("TV-1007", [["Nausea", "Moderate", -3, "Monitoring", "Reported after session 3."]]),
    "TV-1009": fx("TV-1009", [["Headache", "Mild", -1, "Monitoring", "Reported during first session."]]),
  };

  const patients: Patient[] = rows.map((r, i) => {
    const [id, name, age, gender, cancerType, stage, di, diagnosis, status, reg, last, notes, docs] = r;
    const doctor = doctors[di] ?? doctors[0]!;
    const first = name.split(" ")[0]!.toLowerCase();
    const lastName = name.split(" ")[1]!;
    return {
      id,
      name,
      age,
      gender,
      phone: `+1 (555) 01${String(20 + i * 3).padStart(2, "0")}-${String(1400 + i * 137)}`,
      email: id === "TV-1009" ? "" : `${first}.${lastName.toLowerCase()}@example.com`,
      address: `${120 + i * 14} ${["Maple", "Cedar", "Harbor", "Linden"][i % 4]} Street, Northfield`,
      emergencyName: `${["Samir", "Julia", "Mateo", "Ingrid", "Yasmine", "Chidi"][i % 6]} ${lastName}`,
      emergencyRelation: ["Spouse", "Daughter", "Brother", "Partner", "Sister", "Son"][i % 6]!,
      emergencyPhone: id === "TV-1010" ? "" : `+1 (555) 01${String(60 + i).padStart(2, "0")}-${String(2200 + i * 91)}`,
      diagnosis,
      cancerType,
      diagnosisDate: d(reg + 9),
      stage,
      doctorId: doctor.id,
      status,
      registeredAt: d(reg),
      lastAppointment: d(last),
      notes,
      documents: docSet(id, doctor.name, reg + 4, docs),
      sideEffects: effects[id] ?? [],
    };
  });

  const docOf = (pid: string) => patients.find((p) => p.id === pid)?.doctorId ?? "DR-01";

  const planRows: [string, string, string, number, TreatmentPlan["status"], number, number, number][] = [
    ["TP-201", "Demo Protocol A — Adjuvant Programme", "TV-1001", -120, "Active", 8, 5, 21],
    ["TP-202", "Demo Protocol B — Combined Programme", "TV-1002", -95, "Active", 6, 3, 21],
    ["TP-203", "Demo Protocol C — Biweekly Programme", "TV-1003", -100, "Active", 12, 7, 14],
    ["TP-204", "Demo Protocol D — Six-Cycle Programme", "TV-1006", -60, "Active", 6, 2, 21],
    ["TP-205", "Demo Protocol E — Six-Cycle Programme", "TV-1007", -62, "Active", 6, 3, 21],
    ["TP-206", "Demo Protocol F — Induction Programme", "TV-1009", -30, "Active", 8, 1, 14],
    ["TP-207", "Demo Protocol A — Adjuvant Programme", "TV-1005", -300, "Completed", 6, 6, 21],
    ["TP-208", "Demo Protocol G — Eight-Cycle Programme", "TV-1012", -330, "Completed", 8, 8, 21],
  ];
  const plans: TreatmentPlan[] = planRows.map(
    ([id, name, patientId, start, status, plannedSessions, completedSessions, intervalDays]) => ({
      id,
      name,
      patientId,
      doctorId: docOf(patientId),
      startDate: d(start),
      status,
      plannedSessions,
      completedSessions,
      intervalDays,
      notes: "Fictional treatment plan for demonstration purposes only.",
    }),
  );
  const planOf = (pid: string) => plans.find((p) => p.patientId === pid)?.id ?? "";

  const sessionRows: [string, number, number, string, string, SessionStatus, string][] = [
    ["TV-1001", 5, -6, "09:00", "Day Unit A · Chair 2", "Completed", "Completed without delays."],
    ["TV-1002", 3, -5, "10:30", "Day Unit B · Chair 1", "Completed", "Completed without delays."],
    ["TV-1003", 7, -4, "13:00", "Day Unit A · Chair 4", "Completed", "Completed without delays."],
    ["TV-1007", 3, -3, "09:30", "Chemotherapy Room 3", "Completed", "Completed; nausea reported afterwards."],
    ["TV-1006", 2, -2, "11:00", "Day Unit B · Chair 3", "Completed", "Completed without delays."],
    ["TV-1009", 1, -1, "14:00", "Day Unit A · Chair 1", "Completed", "First session completed."],
    ["TV-1002", 4, -1, "09:00", "Day Unit B · Chair 1", "Cancelled", "Cancelled at the patient's request and rebooked."],
    ["TV-1001", 6, 0, "09:00", "Day Unit A · Chair 2", "Scheduled", ""],
    ["TV-1003", 8, 0, "11:30", "Day Unit A · Chair 4", "Scheduled", ""],
    ["TV-1007", 4, 0, "14:00", "Chemotherapy Room 3", "Pending", "Awaiting laboratory clearance."],
    ["TV-1002", 4, 1, "10:00", "Day Unit B · Chair 1", "Scheduled", "Rebooked session."],
    ["TV-1009", 2, 2, "13:30", "Day Unit A · Chair 1", "Scheduled", ""],
    ["TV-1006", 3, 3, "09:30", "Day Unit B · Chair 3", "Pending", "Awaiting confirmation of transport."],
    ["TV-1001", 7, 7, "09:00", "Day Unit A · Chair 2", "Scheduled", ""],
    ["TV-1009", 3, 8, "13:30", "Chemotherapy Room 2", "Cancelled", "Room unavailable; to be rebooked."],
  ];
  const sessions: ChemoSession[] = sessionRows.map(
    ([patientId, sessionNumber, off, time, location, status, notes], i) => ({
      id: `CS-${3001 + i}`,
      patientId,
      doctorId: docOf(patientId),
      planId: planOf(patientId),
      sessionNumber,
      date: d(off),
      time,
      location,
      status,
      notes,
    }),
  );

  const apptRows: [string, number, string, string, Appointment["status"]][] = [
    ["TV-1004", 0, "08:30", "Observation review", "Upcoming"],
    ["TV-1011", 0, "10:00", "Initial oncology consultation", "Upcoming"],
    ["TV-1008", 0, "15:00", "Follow-up consultation", "Upcoming"],
    ["TV-1010", 1, "09:30", "Follow-up imaging review", "Upcoming"],
    ["TV-1001", 2, "11:00", "Mid-treatment assessment", "Upcoming"],
    ["TV-1005", 4, "14:30", "Post-treatment follow-up", "Upcoming"],
    ["TV-1012", 6, "10:30", "Annual survivorship review", "Upcoming"],
    ["TV-1002", -2, "09:00", "Laboratory results review", "Completed"],
    ["TV-1003", -3, "16:00", "Nutrition counselling", "Completed"],
    ["TV-1006", -5, "11:30", "Treatment check-in", "Completed"],
    ["TV-1009", -7, "13:00", "Care plan discussion", "Completed"],
    ["TV-1007", -1, "10:00", "Symptom review", "Cancelled"],
  ];
  const appointments: Appointment[] = apptRows.map(([patientId, off, time, purpose, status], i) => ({
    id: `AP-${5001 + i}`,
    patientId,
    doctorId: docOf(patientId),
    date: d(off),
    time,
    purpose,
    status,
    notes: "",
  }));

  const medRows: [string, string, string, number, number, string, number][] = [
    ["Ondansetron", "MED-1001", "Antiemetic", 420, 150, "tablets", 400],
    ["Dexamethasone", "MED-1002", "Corticosteroid", 310, 120, "tablets", 300],
    ["Metoclopramide", "MED-1003", "Antiemetic", 75, 80, "tablets", 45],
    ["Cisplatin", "MED-2001", "Cytotoxic agent", 18, 40, "vials", 180],
    ["Paclitaxel", "MED-2002", "Cytotoxic agent", 64, 30, "vials", 220],
    ["Doxorubicin", "MED-2003", "Cytotoxic agent", 0, 25, "vials", 150],
    ["Carboplatin", "MED-2004", "Cytotoxic agent", 52, 30, "vials", 260],
    ["Filgrastim", "MED-3001", "Growth factor", 22, 25, "syringes", 90],
    ["Morphine Sulfate", "MED-4001", "Analgesic", 140, 60, "ampoules", 500],
    ["Saline IV Solution", "MED-5001", "IV fluid", 880, 300, "bags", 600],
  ];
  const medications = medRows.map(([name, code, category, quantity, minStock, unit, exp], i) => ({
    id: `M-${i + 1}`,
    name,
    code,
    category,
    quantity,
    minStock,
    unit,
    expiration: d(exp),
  }));

  const resources = [
    { id: "R-1", name: "Chemotherapy Rooms", type: "Chemotherapy Room" as const, location: "Oncology Day Unit", total: 4, inUse: 3 },
    { id: "R-2", name: "Inpatient Beds — Ward 3A", type: "Bed" as const, location: "Oncology Ward 3A", total: 24, inUse: 19 },
    { id: "R-3", name: "Inpatient Beds — Ward 3B", type: "Bed" as const, location: "Oncology Ward 3B", total: 18, inUse: 11 },
    { id: "R-4", name: "Isolation Beds", type: "Bed" as const, location: "Hematology Unit", total: 6, inUse: 5 },
    { id: "R-5", name: "Treatment Chairs — Day Unit A", type: "Treatment Chair" as const, location: "Oncology Day Unit A", total: 12, inUse: 8 },
    { id: "R-6", name: "Treatment Chairs — Day Unit B", type: "Treatment Chair" as const, location: "Oncology Day Unit B", total: 8, inUse: 3 },
    { id: "R-7", name: "Infusion Pumps", type: "Equipment" as const, location: "Biomedical Store", total: 30, inUse: 21 },
    { id: "R-8", name: "Patient Monitors", type: "Equipment" as const, location: "Biomedical Store", total: 16, inUse: 9 },
  ];

  const notifications = [
    { id: "N-1", title: "Doxorubicin is out of stock", body: "MED-2003 has no remaining units. Reorder is required.", at: ago(18), read: false, kind: "alert" as const },
    { id: "N-2", title: "Session pending clearance", body: "Isabelle Fournier · Session 4 is awaiting laboratory clearance.", at: ago(52), read: false, kind: "schedule" as const },
    { id: "N-3", title: "Side effect escalated", body: "Henry Okonkwo reported fever. The care team has been notified.", at: ago(190), read: false, kind: "alert" as const },
    { id: "N-4", title: "3 appointments today", body: "First appointment starts at 8:30 AM.", at: ago(300), read: true, kind: "schedule" as const },
    { id: "N-5", title: "Weekly summary ready", body: "The administrative summary for last week is available in Reports.", at: ago(1500), read: true, kind: "info" as const },
  ];

  const act = (
    id: number,
    minutes: number,
    text: string,
    patientId: string | null,
    kind: AppData["activity"][number]["kind"],
  ) => ({ id: `A-${id}`, at: ago(minutes), text, patientId, kind });
  const activity = [
    act(1, 35, "Session 4 for Isabelle Fournier marked as pending laboratory clearance", "TV-1007", "treatment"),
    act(2, 95, "Fever reported for Henry Okonkwo and escalated to the care team", "TV-1006", "patient"),
    act(3, 240, "Appointment confirmed for Grace Thornton — initial oncology consultation", "TV-1011", "appointment"),
    act(4, 1440, "Session 1 completed for Sara Lindholm", "TV-1009", "treatment"),
    act(5, 1500, "Session 4 for Thomas Whitfield cancelled and rebooked", "TV-1002", "treatment"),
    act(6, 1560, "Symptom review for Isabelle Fournier cancelled", "TV-1007", "appointment"),
    act(7, 2900, "Session 2 completed for Henry Okonkwo", "TV-1006", "treatment"),
    act(8, 2960, "Laboratory results review completed for Thomas Whitfield", "TV-1002", "appointment"),
    act(9, 4300, "Session 3 completed for Isabelle Fournier", "TV-1007", "treatment"),
    act(10, 4400, "Nutrition counselling completed for Elena Castillo", "TV-1003", "appointment"),
    act(11, 5800, "Session 7 completed for Elena Castillo", "TV-1003", "treatment"),
    act(12, 7200, "Stock count updated for Cisplatin (MED-2001)", null, "medication"),
    act(13, 8650, "Session 5 completed for Nadia Rahmani", "TV-1001", "treatment"),
    act(14, 28800, "Grace Thornton registered as a new patient", "TV-1011", "patient"),
  ];

  return {
    version: DATA_VERSION,
    doctors,
    patients,
    plans,
    sessions,
    appointments,
    medications,
    resources,
    notifications,
    activity,
    conversations: [],
    user: { name: "Dr. Amelia Hartwell", role: "Lead Oncologist", email: "a.hartwell@northfield-demo.org" },
    prefs: { stockAlerts: true, sessionReminders: true, appointmentReminders: true, weeklyDigest: false },
    org: { hospital: "Northfield Cancer Centre", department: "Oncology Department", timezone: "Local time" },
  };
}
