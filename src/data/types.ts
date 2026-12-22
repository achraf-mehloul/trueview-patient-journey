export type PatientStatus =
  | "Active Treatment"
  | "Under Observation"
  | "Follow-up Required"
  | "Treatment Completed";
export type SessionStatus = "Scheduled" | "Completed" | "Pending" | "Cancelled";
export type AppointmentStatus = "Upcoming" | "Completed" | "Cancelled";
export type PlanStatus = "Active" | "Planned" | "On Hold" | "Completed";
export type ResourceType = "Chemotherapy Room" | "Bed" | "Treatment Chair" | "Equipment";
export type StockStatus = "In Stock" | "Low Stock" | "Out of Stock";

export const PATIENT_STATUSES: PatientStatus[] = [
  "Active Treatment",
  "Under Observation",
  "Follow-up Required",
  "Treatment Completed",
];
export const SESSION_STATUSES: SessionStatus[] = ["Scheduled", "Completed", "Pending", "Cancelled"];
export const APPOINTMENT_STATUSES: AppointmentStatus[] = ["Upcoming", "Completed", "Cancelled"];
export const PLAN_STATUSES: PlanStatus[] = ["Active", "Planned", "On Hold", "Completed"];
export const CANCER_TYPES = [
  "Breast",
  "Lung",
  "Colorectal",
  "Prostate",
  "Lymphoma",
  "Ovarian",
  "Leukemia",
  "Pancreatic",
];
export const STAGES = ["Stage I", "Stage II", "Stage III", "Stage IV", "Not staged"];
export const LOCATIONS = [
  "Day Unit A · Chair 1",
  "Day Unit A · Chair 2",
  "Day Unit A · Chair 4",
  "Day Unit B · Chair 1",
  "Day Unit B · Chair 3",
  "Chemotherapy Room 2",
  "Chemotherapy Room 3",
];

export interface Doctor {
  id: string;
  name: string;
  specialty: string;
}

export interface SideEffect {
  id: string;
  symptom: string;
  severity: "Mild" | "Moderate" | "Severe";
  reportedAt: string;
  status: "Monitoring" | "Resolved" | "Escalated";
  note: string;
  source?: "patient" | "team";
  duration?: string;
  change?: string;
}

export interface MedicalDocument {
  id: string;
  title: string;
  type: string;
  date: string;
  author: string;
  size: string;
  summary: string;
}

export interface Patient {
  id: string;
  name: string;
  age: number;
  gender: "Female" | "Male" | "Other";
  phone: string;
  email: string;
  address: string;
  emergencyName: string;
  emergencyRelation: string;
  emergencyPhone: string;
  diagnosis: string;
  cancerType: string;
  diagnosisDate: string;
  stage: string;
  doctorId: string;
  status: PatientStatus;
  registeredAt: string;
  lastAppointment: string;
  notes: string;
  documents: MedicalDocument[];
  sideEffects: SideEffect[];
  care?: import("./care").PatientCare;
}

export interface TreatmentPlan {
  id: string;
  name: string;
  patientId: string;
  doctorId: string;
  startDate: string;
  status: PlanStatus;
  plannedSessions: number;
  completedSessions: number;
  intervalDays: number;
  notes: string;
}

export interface ChemoSession {
  id: string;
  patientId: string;
  doctorId: string;
  planId: string;
  sessionNumber: number;
  date: string;
  time: string;
  location: string;
  status: SessionStatus;
  notes: string;
}

export interface Appointment {
  id: string;
  patientId: string;
  doctorId: string;
  date: string;
  time: string;
  purpose: string;
  status: AppointmentStatus;
  notes: string;
}

export interface Medication {
  id: string;
  name: string;
  code: string;
  category: string;
  quantity: number;
  minStock: number;
  unit: string;
  expiration: string;
}

export interface Resource {
  id: string;
  name: string;
  type: ResourceType;
  location: string;
  total: number;
  inUse: number;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  at: string;
  read: boolean;
  kind: "alert" | "schedule" | "info";
}

export interface Activity {
  id: string;
  at: string;
  text: string;
  patientId: string | null;
  kind: "patient" | "treatment" | "appointment" | "medication" | "resource" | "system";
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  at: string;
}

export interface Conversation {
  id: string;
  title: string;
  patientId: string | null;
  updatedAt: string;
  messages: ChatMessage[];
}

export interface UserProfile {
  name: string;
  role: string;
  email: string;
}

export interface Preferences {
  stockAlerts: boolean;
  sessionReminders: boolean;
  appointmentReminders: boolean;
  weeklyDigest: boolean;
}

export interface Organization {
  hospital: string;
  department: string;
  timezone: string;
}

export interface AppData {
  version: number;
  doctors: Doctor[];
  patients: Patient[];
  plans: TreatmentPlan[];
  sessions: ChemoSession[];
  appointments: Appointment[];
  medications: Medication[];
  resources: Resource[];
  notifications: AppNotification[];
  activity: Activity[];
  conversations: Conversation[];
  user: UserProfile;
  prefs: Preferences;
  org: Organization;
}
