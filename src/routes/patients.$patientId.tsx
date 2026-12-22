import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, CalendarPlus, Check, Download, Eye, FileText, FolderOpen, History, Pencil, Plus, SmilePlus, UserX } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PatientFormDialog } from "@/components/forms/PatientFormDialog";
import { AppointmentFormDialog } from "@/components/forms/ScheduleForms";
import { Pick } from "@/components/shared/inputs";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { DemoTag, EmptyState, Field, InfoRow, Panel, PersonAvatar } from "@/components/shared/ui";
import { byDateTime, downloadFile, fmtDate, fmtTime, lastVisit, planProgress, relTime, todayStr, uid } from "@/data/helpers";
import { buildJourney } from "@/data/journey";
import { useLookups, useStore } from "@/data/store";
import type { MedicalDocument, Patient, SideEffect } from "@/data/types";
import { pageHead } from "@/lib/head";
import { cn } from "@/lib/utils";
import { CareWorkspace } from "@/components/shared/CareWorkspace";

export const Route = createFileRoute("/patients/$patientId")({
  head: () => pageHead("Patient profile", "Patient record with journey timeline, treatment progress, documents and side effects."),
  component: PatientProfile,
});

function PatientProfile() {
  const { patientId } = Route.useParams();
  const { data } = useStore();
  const patient = data.patients.find((p) => p.id === patientId);
  if (!patient) {
    return (
      <div className="rounded-lg border bg-card">
        <EmptyState icon={UserX} title="Patient not found" description={`No demonstration record exists with the ID ${patientId}.`}>
          <Button asChild variant="outline" size="sm">
            <Link to="/patients">
              <ArrowLeft /> Back to patients
            </Link>
          </Button>
        </EmptyState>
      </div>
    );
  }
  return <Profile patient={patient} />;
}

function Profile({ patient: p }: { patient: Patient }) {
  const { data, mutate } = useStore();
  const { doctorName } = useLookups();
  const [editOpen, setEditOpen] = useState(false);
  const [apptOpen, setApptOpen] = useState(false);
  const [doc, setDoc] = useState<MedicalDocument | null>(null);
  const [fxOpen, setFxOpen] = useState(false);
  const [fx, setFx] = useState({ symptom: "", severity: "Mild" as SideEffect["severity"] });
  const [fxError, setFxError] = useState("");
  const today = todayStr();

  const plan = data.plans.find((x) => x.patientId === p.id);
  const sessions = data.sessions.filter((s) => s.patientId === p.id).sort(byDateTime);
  const upcomingSessions = sessions.filter((s) => s.date >= today && (s.status === "Scheduled" || s.status === "Pending"));
  const pastSessions = sessions.filter((s) => !upcomingSessions.includes(s)).reverse();
  const journey = buildJourney(p, plan, data.appointments, doctorName(p.doctorId));
  const history = data.activity.filter((a) => a.patientId === p.id);
  const nextAppt = data.appointments.filter((a) => a.patientId === p.id && a.status === "Upcoming" && a.date >= today).sort(byDateTime)[0];

  const patchPatient = (fn: (x: Patient) => Patient, text: string) =>
    mutate((d) => ({ ...d, patients: d.patients.map((x) => (x.id === p.id ? fn(x) : x)) }), { text, patientId: p.id, kind: "patient" });

  const addEffect = (e: React.FormEvent) => {
    e.preventDefault();
    if (fx.symptom.trim().length < 3) {
      setFxError("Describe the reported symptom.");
      return;
    }
    const entry: SideEffect = { id: `SE-${uid()}`, symptom: fx.symptom.trim(), severity: fx.severity, reportedAt: today, status: "Monitoring", source: "team", note: "Recorded by the care team." };
    patchPatient((x) => ({ ...x, sideEffects: [entry, ...x.sideEffects] }), `${entry.symptom} reported for ${p.name}`);
    toast.success("Side effect recorded");
    setFx({ symptom: "", severity: "Mild" });
    setFxError("");
    setFxOpen(false);
  };

  return (
    <div className="space-y-5">
      <Link to="/patients" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> All patients
      </Link>

      <section className="rounded-lg border bg-card p-5 shadow-card">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <PersonAvatar name={p.name} className="size-14 text-lg" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="truncate text-xl font-semibold tracking-tight">{p.name}</h1>
                <StatusBadge status={p.status} />
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                <span className="tabular">{p.id}</span> · {p.age} years · {p.gender} · {p.cancerType} cancer, {p.stage}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setApptOpen(true)}>
              <CalendarPlus /> Book appointment
            </Button>
            <Button onClick={() => setEditOpen(true)}>
              <Pencil /> Edit record
            </Button>
          </div>
        </div>
        <dl className="mt-5 grid gap-4 border-t pt-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["Assigned oncologist", doctorName(p.doctorId)],
            ["Last visit", fmtDate(lastVisit(p, data.appointments, data.sessions))],
            ["Next appointment", nextAppt ? `${fmtDate(nextAppt.date)}, ${fmtTime(nextAppt.time)}` : "None booked"],
            ["Treatment progress", plan ? `${plan.completedSessions} of ${plan.plannedSessions} sessions` : "No plan on record"],
          ].map(([k, v]) => (
            <div key={k}>
              <dt className="text-xs text-muted-foreground">{k}</dt>
              <dd className="mt-0.5 text-sm font-semibold">{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <Tabs defaultValue="overview">
        <div className="overflow-x-auto">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="journey">Journey</TabsTrigger>
            <TabsTrigger value="treatment">Treatment</TabsTrigger>
            <TabsTrigger value="documents">Documents</TabsTrigger>
            <TabsTrigger value="effects">Side Effects</TabsTrigger>
            <TabsTrigger value="history">Activity</TabsTrigger>
            <TabsTrigger value="care">المتابعة وتسليم الفريق</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="care" className="mt-4"><CareWorkspace key={p.id} patientId={p.id} /></TabsContent>
        <TabsContent value="overview" className="mt-4 grid gap-4 lg:grid-cols-2">
          <Panel title="Personal information">
            <dl className="divide-y">
              <InfoRow label="Patient ID" value={p.id} />
              <InfoRow label="Full name" value={p.name} />
              <InfoRow label="Age" value={`${p.age} years`} />
              <InfoRow label="Gender" value={p.gender} />
              <InfoRow label="Phone" value={p.phone} />
              <InfoRow label="Email" value={p.email || <span className="text-warning-foreground">Not on record</span>} />
              <InfoRow label="Address" value={p.address} />
              <InfoRow
                label="Emergency contact"
                value={
                  p.emergencyName ? (
                    <>
                      {p.emergencyName}
                      {p.emergencyRelation ? ` (${p.emergencyRelation})` : ""}
                      <span className="block font-normal text-muted-foreground">{p.emergencyPhone || "Phone not on record"}</span>
                    </>
                  ) : (
                    ""
                  )
                }
              />
            </dl>
          </Panel>
          <Panel title="Medical information" action={<DemoTag>Fictional record</DemoTag>}>
            <dl className="divide-y">
              <InfoRow label="Diagnosis" value={p.diagnosis} />
              <InfoRow label="Cancer type" value={p.cancerType} />
              <InfoRow label="Diagnosis date" value={fmtDate(p.diagnosisDate)} />
              <InfoRow label="Disease stage" value={p.stage} />
              <InfoRow label="Assigned oncologist" value={doctorName(p.doctorId)} />
              <InfoRow label="Registered" value={fmtDate(p.registeredAt)} />
            </dl>
            <div className="mt-3 rounded-md bg-muted/60 p-3">
              <p className="text-xs font-semibold text-muted-foreground">Medical notes</p>
              <p className="mt-1 text-sm">{p.notes || "No notes have been recorded for this patient."}</p>
            </div>
          </Panel>
        </TabsContent>

        <TabsContent value="journey" className="mt-4">
          <Panel title="Patient journey timeline" description="From registration to long-term follow-up">
            <ol className="relative mt-2">
              {journey.map((j, i) => (
                <li key={j.stage} className="relative grid grid-cols-[2rem_minmax(0,1fr)] gap-4 pb-6 last:pb-0">
                  {i < journey.length - 1 ? (
                    <span className={cn("absolute top-8 bottom-0 left-[15px] w-0.5", j.state === "done" ? "bg-primary" : "bg-border")} aria-hidden />
                  ) : null}
                  <span
                    className={cn(
                      "z-10 grid size-8 place-items-center rounded-full border-2 text-xs font-semibold",
                      j.state === "done" && "border-primary bg-primary text-primary-foreground",
                      j.state === "current" && "border-primary bg-card text-primary",
                      j.state === "upcoming" && "border-border bg-card text-muted-foreground",
                    )}
                  >
                    {j.state === "done" ? <Check className="size-4" /> : i + 1}
                  </span>
                  <div className="min-w-0 pt-1">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <p className="text-sm font-semibold">{j.stage}</p>
                      {j.state === "current" ? <span className="rounded bg-accent px-1.5 py-0.5 text-[11px] font-medium text-accent-foreground">In progress</span> : null}
                      <span className="tabular text-xs text-muted-foreground">{j.date ? fmtDate(j.date) : "Not yet scheduled"}</span>
                    </div>
                    <p className="mt-0.5 text-sm text-muted-foreground">{j.description}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Panel>
        </TabsContent>

        <TabsContent value="treatment" className="mt-4 grid gap-4 lg:grid-cols-3">
          <Panel title="Treatment progress" action={<DemoTag />} className="lg:col-span-1">
            {plan ? (
              <>
                <p className="text-sm font-semibold">{plan.name}</p>
                <p className="tabular mt-0.5 text-xs text-muted-foreground">
                  {plan.id} · started {fmtDate(plan.startDate)}
                </p>
                <div className="mt-5 flex items-end justify-between">
                  <p className="tabular text-3xl font-semibold leading-none">{planProgress(plan)}%</p>
                  <StatusBadge status={plan.status} />
                </div>
                <Progress value={planProgress(plan)} className="mt-3 h-2" aria-label="Treatment progress" />
                <dl className="mt-5 grid grid-cols-3 gap-3 text-center">
                  {[
                    ["Completed", plan.completedSessions],
                    ["Upcoming", upcomingSessions.length],
                    ["Planned", plan.plannedSessions],
                  ].map(([k, v]) => (
                    <div key={k} className="rounded-md bg-muted/60 py-2.5">
                      <dd className="tabular text-lg font-semibold">{v}</dd>
                      <dt className="text-[11px] text-muted-foreground">{k}</dt>
                    </div>
                  ))}
                </dl>
              </>
            ) : (
              <EmptyState icon={FolderOpen} title="No treatment plan" description="This patient does not have a treatment plan on record." />
            )}
          </Panel>
          <div className="space-y-4 lg:col-span-2">
            <Panel title="Upcoming sessions" bodyClassName="px-0 pb-2">
              {upcomingSessions.length === 0 ? (
                <p className="px-5 pb-3 text-sm text-muted-foreground">No upcoming chemotherapy sessions.</p>
              ) : (
                <SessionRows sessions={upcomingSessions} />
              )}
            </Panel>
            <Panel title="Treatment history" bodyClassName="px-0 pb-2">
              {pastSessions.length === 0 ? (
                <p className="px-5 pb-3 text-sm text-muted-foreground">No past sessions recorded in this dataset.</p>
              ) : (
                <SessionRows sessions={pastSessions} />
              )}
            </Panel>
          </div>
        </TabsContent>

        <TabsContent value="documents" className="mt-4">
          <Panel
            title="Medical documents"
            description="Fictional reports and analysis records"
            bodyClassName="px-0 pb-2"
            action={
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  const entry: MedicalDocument = {
                    id: `DOC-${uid()}`,
                    title: "Clinical Summary Note",
                    type: "Administrative",
                    date: today,
                    author: data.user.name,
                    size: "38 KB",
                    summary: "Fictional administrative note added during the demonstration.",
                  };
                  patchPatient((x) => ({ ...x, documents: [entry, ...x.documents] }), `Document added to ${p.name}'s record`);
                  toast.success("Demonstration document added");
                }}
              >
                <Plus /> Add document
              </Button>
            }
          >
            {p.documents.length === 0 ? (
              <EmptyState icon={FileText} title="No documents on file" description="Reports and analysis records added to this patient will appear here." />
            ) : (
              <ul className="divide-y">
                {p.documents.map((d) => (
                  <li key={d.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-5 py-3">
                    <span className="grid size-9 place-items-center rounded-md bg-accent text-primary">
                      <FileText className="size-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">{d.title}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {d.type} · {fmtDate(d.date)} · {d.author} · {d.size}
                      </span>
                    </span>
                    <span className="flex gap-1">
                      <Button variant="ghost" size="sm" onClick={() => setDoc(d)}>
                        <Eye /> View
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-8"
                        aria-label={`Download ${d.title}`}
                        onClick={() => {
                          downloadFile(
                            `${p.id}-${d.title.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.txt`,
                            `TRUEVIEW — DEMONSTRATION DOCUMENT\n\n${d.title}\nPatient: ${p.name} (${p.id})\nType: ${d.type}\nDate: ${fmtDate(d.date)}\nAuthor: ${d.author}\n\n${d.summary}\n\nThis is fictional content and not a medical record.`,
                            "text/plain;charset=utf-8",
                          );
                          toast.success("Document downloaded");
                        }}
                      >
                        <Download />
                      </Button>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </TabsContent>

        <TabsContent value="effects" className="mt-4">
          <Panel
            title="Side effects monitoring"
            description="Symptoms reported by the patient or care team"
            bodyClassName="px-0 pb-2"
            action={
              <Button size="sm" variant="outline" onClick={() => setFxOpen(true)}>
                <Plus /> Record symptom
              </Button>
            }
          >
            {p.sideEffects.length === 0 ? (
              <EmptyState icon={SmilePlus} title="No side effects reported" description="Reported symptoms and their status will be tracked here." />
            ) : (
              <ul className="divide-y">
                {p.sideEffects.map((s) => (
                  <li key={s.id} className="grid gap-3 px-5 py-3 sm:grid-cols-[minmax(0,1fr)_auto_10rem] sm:items-center">
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold">{s.symptom}</span>
                      <span className="block text-xs text-muted-foreground">
                        Reported {fmtDate(s.reportedAt)} · {s.note}
                      </span>
                    </span>
                    <StatusBadge status={s.severity} className="justify-self-start" />
                    <Pick
                      label={`Status of ${s.symptom}`}
                      value={s.status}
                      options={["Monitoring", "Resolved", "Escalated"]}
                      onChange={(v) => {
                        patchPatient(
                          (x) => ({ ...x, sideEffects: x.sideEffects.map((e) => (e.id === s.id ? { ...e, status: v as SideEffect["status"] } : e)) }),
                          `${s.symptom} for ${p.name} marked as ${v.toLowerCase()}`,
                        );
                        toast.success(`${s.symptom} marked as ${v.toLowerCase()}`);
                      }}
                    />
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </TabsContent>

        <TabsContent value="history" className="mt-4">
          <Panel title="Activity history" description="Changes and medical events, newest first" bodyClassName="px-0 pb-2">
            {history.length === 0 ? (
              <EmptyState icon={History} title="No activity yet" description="Changes to this patient's record will be listed here." />
            ) : (
              <ul className="divide-y">
                {history.map((a) => (
                  <li key={a.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-5 py-3">
                    <span className="text-sm">{a.text}</span>
                    <span className="whitespace-nowrap text-xs text-muted-foreground">{relTime(a.at)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </TabsContent>
      </Tabs>

      <PatientFormDialog open={editOpen} onOpenChange={setEditOpen} patient={p} />
      <AppointmentFormDialog
        open={apptOpen}
        onOpenChange={setApptOpen}
        appt={apptOpen ? { id: "", patientId: p.id, doctorId: p.doctorId, date: today, time: "09:00", purpose: "", status: "Upcoming", notes: "" } : null}
        isNew
      />

      <Dialog open={!!doc} onOpenChange={(v) => !v && setDoc(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{doc?.title}</DialogTitle>
            <DialogDescription>
              {doc?.type} · {doc ? fmtDate(doc.date) : ""} · {doc?.author}
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-md border bg-muted/40 p-4 text-sm leading-relaxed">{doc?.summary}</div>
          <DemoTag>Fictional document — not a medical record</DemoTag>
        </DialogContent>
      </Dialog>

      <Dialog open={fxOpen} onOpenChange={setFxOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Record a reported symptom</DialogTitle>
            <DialogDescription>For tracking only. This does not provide clinical guidance.</DialogDescription>
          </DialogHeader>
          <form onSubmit={addEffect} noValidate className="space-y-4">
            <Field label="Symptom" htmlFor="fx-symptom" error={fxError || undefined}>
              <Input id="fx-symptom" value={fx.symptom} onChange={(e) => setFx((x) => ({ ...x, symptom: e.target.value }))} />
            </Field>
            <Field label="Severity">
              <Pick label="Severity" value={fx.severity} onChange={(v) => setFx((x) => ({ ...x, severity: v as SideEffect["severity"] }))} options={["Mild", "Moderate", "Severe"]} />
            </Field>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setFxOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Record symptom</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function SessionRows({ sessions }: { sessions: { id: string; sessionNumber: number; date: string; time: string; location: string; status: string }[] }) {
  return (
    <ul className="divide-y">
      {sessions.map((s) => (
        <li key={s.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-5 py-2.5">
          <span className="min-w-0">
            <span className="block text-sm font-semibold">Session {s.sessionNumber}</span>
            <span className="tabular block truncate text-xs text-muted-foreground">
              {fmtDate(s.date)}, {fmtTime(s.time)} · {s.location}
            </span>
          </span>
          <StatusBadge status={s.status} />
        </li>
      ))}
    </ul>
  );
}
