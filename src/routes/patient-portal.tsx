import { useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarDays, HeartPulse, FileText, Activity } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Pick } from "@/components/shared/inputs";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { DemoTag, EmptyState, Field, Panel, PageHeader, StatCard } from "@/components/shared/ui";
import { useStore, useLookups } from "@/data/store";
import { patientRecords, reportPatientSymptom } from "@/data/portals";
import { fmtDate, fmtTime, planProgress, todayStr, uid } from "@/data/helpers";
import type { SideEffect } from "@/data/types";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/patient-portal")({
  validateSearch: (search: Record<string, unknown>): { patient?: string; tab?: string } => ({ ...(typeof search["patient"] === "string" ? { patient: search["patient"] } : {}), ...(typeof search["tab"] === "string" ? { tab: search["tab"] } : {}) }),
  head: () => pageHead("Patient Portal", "A fictional patient workspace linked to schedules, treatment progress, documents and symptom reports."),
  component: PatientPortal,
});

function PatientPortal() {
  const { data, mutate, notify } = useStore();
  const { doctorName } = useLookups();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const patient = data.patients.find((p) => p.id === search.patient) ?? data.patients[0];
  const [symptom, setSymptom] = useState("");
  const [severity, setSeverity] = useState<SideEffect["severity"]>("Mild");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  if (!patient) return <EmptyState icon={HeartPulse} title="No patient records" description="Add a fictional patient in the Patients workspace first."><Button asChild><Link to="/patients">Open Patients</Link></Button></EmptyState>;
  const records = patientRecords(data, patient.id);
  const tabs = ["schedule", "treatment", "documents", "symptoms"];
  const tab = tabs.includes(search.tab ?? "") ? search.tab! : "schedule";
  const nextSessions = records.sessions.filter((s) => s.date >= todayStr() && ["Scheduled", "Pending"].includes(s.status));
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (symptom.trim().length < 3) { setError("Describe the symptom using at least 3 characters."); return; }
    const effect: SideEffect = { id: `SE-${uid()}`, symptom: symptom.trim(), severity, note: note.trim() || "Reported from the patient demo portal.", status: "Monitoring", reportedAt: todayStr() };
    mutate((d) => reportPatientSymptom(d, patient.id, effect), { text: `${effect.symptom} reported by ${patient.name}`, patientId: patient.id, kind: "patient" });
    notify({ title: "Patient symptom reported", body: `${patient.name}: ${effect.symptom} (${severity}). Demonstration record.`, kind: "info" });
    setSymptom(""); setNote(""); setError(""); toast.success("Symptom shared with care team demo");
  };
  return <div className="space-y-5">
    <PageHeader title="Patient Portal" description="Your records, upcoming visits and care journey in one place."><DemoTag>Patient demo · not a signed-in account</DemoTag></PageHeader>
    <section className="journey-feature flex flex-wrap items-center justify-between gap-4 p-6">
      <div><p className="text-xs text-primary-foreground/80">Welcome back</p><h2 className="mt-1 text-2xl font-semibold">{patient.name}</h2><p className="mt-2 text-xs text-primary-foreground/80">{patient.id} · Care team: {doctorName(patient.doctorId)}</p></div>
      <div className="w-full sm:w-64"><Pick label="Patient demo context" value={patient.id} options={data.patients.map((p) => ({ value: p.id, label: `${p.name} · ${p.id}` }))} onChange={(id) => { setSymptom(""); setNote(""); setError(""); void navigate({ search: { ...search, patient: id } }); }} /></div>
    </section>
    <p className="text-xs text-muted-foreground">This is a shared-browser demonstration, not private patient access. No prescriptions or medical advice are provided.</p>
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4"><StatCard label="Upcoming sessions" value={nextSessions.length} icon={HeartPulse} /><StatCard label="Upcoming visits" value={records.appointments.filter((a) => a.date >= todayStr() && a.status === "Upcoming").length} icon={CalendarDays} tone="success" /><StatCard label="Documents" value={patient.documents.length} icon={FileText} /><StatCard label="Symptom reports" value={patient.sideEffects.length} icon={Activity} tone="warning" /></div>
    <Tabs value={tab} onValueChange={(value) => void navigate({ search: { ...search, tab: value } })}>
      <TabsList className="max-w-full flex-wrap h-auto"><TabsTrigger value="schedule">My schedule</TabsTrigger><TabsTrigger value="treatment">My treatment</TabsTrigger><TabsTrigger value="documents">My documents</TabsTrigger><TabsTrigger value="symptoms">Report symptoms</TabsTrigger></TabsList>
      <TabsContent value="schedule" className="mt-4"><div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Chemotherapy schedule" description="All recorded sessions"><div className="space-y-3">{records.sessions.length ? records.sessions.map((s) => <div key={s.id} className="flex flex-wrap justify-between gap-2 rounded-xl border p-3"><div><p className="text-sm font-medium">Session {s.sessionNumber}</p><p className="mt-1 text-xs text-muted-foreground">{fmtDate(s.date)} · {fmtTime(s.time)} · {s.location}</p></div><StatusBadge status={s.status} /></div>) : <p className="text-sm text-muted-foreground">No sessions booked.</p>}</div></Panel>
        <Panel title="Appointments" description="Visits recorded by your care team"><div className="space-y-3">{records.appointments.length ? records.appointments.map((a) => <div key={a.id} className="flex flex-wrap justify-between gap-2 rounded-xl border p-3"><div><p className="text-sm font-medium">{a.purpose}</p><p className="mt-1 text-xs text-muted-foreground">{fmtDate(a.date)} · {fmtTime(a.time)} · {doctorName(a.doctorId)}</p></div><StatusBadge status={a.status} /></div>) : <p className="text-sm text-muted-foreground">No appointments booked.</p>}</div></Panel>
      </div></TabsContent>
      <TabsContent value="treatment" className="mt-4"><Panel title="Treatment progress" description="Fictional plans recorded by the care team"><div className="space-y-5">{records.plans.map((p) => <div key={p.id} className="rounded-xl border p-4"><div className="flex flex-wrap justify-between gap-2"><h3 className="font-medium">{p.name}</h3><StatusBadge status={p.status} /></div><p className="my-3 text-xs text-muted-foreground">{p.completedSessions} of {p.plannedSessions} sessions completed · {doctorName(p.doctorId)}</p><Progress value={planProgress(p)} aria-label={`${p.name} progress`} /><p className="mt-3 text-sm text-muted-foreground">{p.notes}</p></div>)}{!records.plans.length && <p className="text-sm text-muted-foreground">No treatment plan recorded.</p>}<Button variant="outline" asChild><Link to="/patients/$patientId" params={{ patientId: patient.id }}>Open linked care-team record</Link></Button></div></Panel></TabsContent>
      <TabsContent value="documents" className="mt-4"><Panel title="My documents" description="Fictional summaries only, not real medical reports"><div className="space-y-3">{patient.documents.map((d) => <details key={d.id} className="rounded-xl border p-4"><summary className="cursor-pointer text-sm font-medium">{d.title} · {fmtDate(d.date)}</summary><p className="mt-3 text-xs text-muted-foreground">{d.type} · {d.author}</p><p className="mt-2 text-sm leading-relaxed">{d.summary}</p></details>)}{!patient.documents.length && <p className="text-sm text-muted-foreground">No documents on file.</p>}</div></Panel></TabsContent>
      <TabsContent value="symptoms" className="mt-4"><div className="grid gap-4 lg:grid-cols-2"><Panel title="Report a symptom" description="For record keeping only. Do not use this demo for urgent concerns."><form onSubmit={submit} noValidate className="space-y-4"><Field label="Symptom" htmlFor="portal-symptom" error={error || undefined}><Input id="portal-symptom" value={symptom} onChange={(e) => setSymptom(e.target.value)} /></Field><Field label="Reported severity"><Pick label="Reported severity" value={severity} options={["Mild", "Moderate", "Severe"]} onChange={(v) => setSeverity(v as SideEffect["severity"])} /></Field><Field label="Additional notes" htmlFor="portal-note"><Textarea id="portal-note" value={note} onChange={(e) => setNote(e.target.value)} /></Field><Button type="submit">Share symptom report</Button></form></Panel><Panel title="Reported symptoms" description="The same reports are visible in the care-team patient record"><div className="space-y-3">{patient.sideEffects.map((s) => <div key={s.id} className="rounded-xl border p-3"><p className="text-sm font-medium">{s.symptom}</p><p className="my-2 text-xs text-muted-foreground">{fmtDate(s.reportedAt)} · {s.note}</p><div className="flex gap-2"><StatusBadge status={s.severity} /><StatusBadge status={s.status} /></div></div>)}{!patient.sideEffects.length && <p className="text-sm text-muted-foreground">No symptoms reported.</p>}</div></Panel></div></TabsContent>
    </Tabs>
  </div>;
}