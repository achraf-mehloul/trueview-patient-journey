import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field } from "@/components/shared/ui";
import { DateField, Pick } from "@/components/shared/inputs";
import { saveSession } from "@/data/actions";
import { fmtDate, nextId, todayStr } from "@/data/helpers";
import { useStore } from "@/data/store";
import {
  APPOINTMENT_STATUSES,
  LOCATIONS,
  SESSION_STATUSES,
  type Appointment,
  type AppointmentStatus,
  type ChemoSession,
  type SessionStatus,
} from "@/data/types";

type Err = Partial<Record<"patientId" | "doctorId" | "date" | "time" | "sessionNumber" | "purpose", string>>;

function SessionForm({ session, date, onDone }: { session: ChemoSession | null; date: string; onDone: () => void }) {
  const { data, mutate } = useStore();
  const [f, setF] = useState({
    patientId: session?.patientId ?? "",
    doctorId: session?.doctorId ?? "",
    sessionNumber: session ? String(session.sessionNumber) : "",
    date: session?.date ?? (date || todayStr()),
    time: session?.time ?? "09:00",
    location: session?.location ?? LOCATIONS[0]!,
    status: (session?.status ?? "Scheduled") as SessionStatus,
    notes: session?.notes ?? "",
  });
  const [errors, setErrors] = useState<Err>({});
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((p) => ({ ...p, [k]: v }));

  const pickPatient = (id: string) => {
    const p = data.patients.find((x) => x.id === id);
    const plan = data.plans.find((x) => x.patientId === id && x.status !== "Completed");
    setF((prev) => ({
      ...prev,
      patientId: id,
      doctorId: p?.doctorId ?? prev.doctorId,
      sessionNumber: plan ? String(Math.min(plan.plannedSessions, plan.completedSessions + 1)) : prev.sessionNumber || "1",
    }));
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const err: Err = {};
    const num = Number(f.sessionNumber);
    if (!f.patientId) err.patientId = "Choose a patient.";
    if (!f.doctorId) err.doctorId = "Choose a doctor.";
    if (!f.date) err.date = "Choose a date.";
    if (!/^\d{2}:\d{2}$/.test(f.time)) err.time = "Enter a time.";
    if (!Number.isInteger(num) || num < 1) err.sessionNumber = "Enter a session number of 1 or more.";
    setErrors(err);
    if (Object.keys(err).length > 0) return;
    const name = data.patients.find((p) => p.id === f.patientId)?.name ?? "patient";
    const planId =
      session?.planId ?? data.plans.find((p) => p.patientId === f.patientId && p.status !== "Completed")?.id ?? "";
    const record: ChemoSession = {
      id: session?.id ?? nextId("CS-", data.sessions.map((s) => s.id), 3001),
      planId,
      patientId: f.patientId,
      doctorId: f.doctorId,
      sessionNumber: num,
      date: f.date,
      time: f.time,
      location: f.location,
      status: f.status,
      notes: f.notes.trim(),
    };
    mutate((d) => saveSession(d, record), {
      text: session
        ? `Session ${num} for ${name} updated`
        : `Session ${num} for ${name} scheduled on ${fmtDate(f.date)}`,
      patientId: f.patientId,
      kind: "treatment",
    });
    toast.success(session ? "Session updated" : "Session scheduled", { description: `${name} · ${fmtDate(f.date)}` });
    onDone();
  };

  return (
    <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
      <Field label="Patient" error={errors.patientId}>
        <Pick
          label="Patient"
          value={f.patientId}
          onChange={pickPatient}
          options={data.patients.map((p) => ({ value: p.id, label: `${p.name} · ${p.id}` }))}
          placeholder="Choose patient"
        />
      </Field>
      <Field label="Assigned doctor" error={errors.doctorId}>
        <Pick
          label="Assigned doctor"
          value={f.doctorId}
          onChange={(v) => set("doctorId", v)}
          options={data.doctors.map((d) => ({ value: d.id, label: d.name }))}
          placeholder="Choose doctor"
        />
      </Field>
      <Field label="Scheduled date" error={errors.date}>
        <DateField label="Scheduled date" value={f.date} onChange={(v) => set("date", v)} />
      </Field>
      <Field label="Scheduled time" htmlFor="s-time" error={errors.time}>
        <Input id="s-time" type="time" value={f.time} onChange={(e) => set("time", e.target.value)} />
      </Field>
      <Field label="Session number" htmlFor="s-num" error={errors.sessionNumber}>
        <Input id="s-num" inputMode="numeric" value={f.sessionNumber} onChange={(e) => set("sessionNumber", e.target.value)} />
      </Field>
      <Field label="Session status">
        <Pick label="Session status" value={f.status} onChange={(v) => set("status", v as SessionStatus)} options={SESSION_STATUSES} />
      </Field>
      <Field label="Treatment location" className="sm:col-span-2">
        <Pick label="Treatment location" value={f.location} onChange={(v) => set("location", v)} options={LOCATIONS} />
      </Field>
      <Field label="Administrative notes" htmlFor="s-notes" className="sm:col-span-2">
        <Textarea id="s-notes" rows={2} value={f.notes} onChange={(e) => set("notes", e.target.value)} />
      </Field>
      <DialogFooter className="sm:col-span-2">
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit">{session ? "Save changes" : "Schedule session"}</Button>
      </DialogFooter>
    </form>
  );
}

export function SessionFormDialog({
  open,
  onOpenChange,
  session,
  date = "",
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  session: ChemoSession | null;
  date?: string;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{session ? "Edit chemotherapy session" : "Add chemotherapy session"}</DialogTitle>
          <DialogDescription>Scheduling details only. No clinical protocol is recorded here.</DialogDescription>
        </DialogHeader>
        {open ? <SessionForm session={session} date={date} onDone={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function AppointmentForm({ appt: initial, date, isNew, onDone }: { appt: Appointment | null; date: string; isNew: boolean; onDone: () => void }) {
  const appt = isNew ? null : initial;
  const seed = initial;
  const { data, mutate } = useStore();
  const [f, setF] = useState({
    patientId: seed?.patientId ?? "",
    doctorId: seed?.doctorId ?? "",
    date: seed?.date ?? (date || todayStr()),
    time: seed?.time ?? "09:00",
    purpose: seed?.purpose ?? "",
    status: (seed?.status ?? "Upcoming") as AppointmentStatus,
    notes: seed?.notes ?? "",
  });
  const [errors, setErrors] = useState<Err>({});
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((p) => ({ ...p, [k]: v }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const err: Err = {};
    if (!f.patientId) err.patientId = "Choose a patient.";
    if (!f.doctorId) err.doctorId = "Choose a doctor.";
    if (!f.date) err.date = "Choose a date.";
    if (!/^\d{2}:\d{2}$/.test(f.time)) err.time = "Enter a time.";
    if (f.purpose.trim().length < 3) err.purpose = "Describe the purpose of the appointment.";
    setErrors(err);
    if (Object.keys(err).length > 0) return;
    const name = data.patients.find((p) => p.id === f.patientId)?.name ?? "patient";
    const record: Appointment = {
      ...f,
      purpose: f.purpose.trim(),
      notes: f.notes.trim(),
      id: appt?.id ?? nextId("AP-", data.appointments.map((a) => a.id), 5001),
    };
    mutate(
      (d) => ({
        ...d,
        appointments: appt ? d.appointments.map((a) => (a.id === appt.id ? record : a)) : [...d.appointments, record],
      }),
      {
        text: appt
          ? `Appointment for ${name} updated — ${record.purpose}`
          : `Appointment booked for ${name} — ${record.purpose}`,
        patientId: f.patientId,
        kind: "appointment",
      },
    );
    toast.success(appt ? "Appointment updated" : "Appointment booked", { description: `${name} · ${fmtDate(f.date)}` });
    onDone();
  };

  return (
    <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
      <Field label="Patient" error={errors.patientId}>
        <Pick
          label="Patient"
          value={f.patientId}
          onChange={(id) =>
            setF((p) => ({ ...p, patientId: id, doctorId: data.patients.find((x) => x.id === id)?.doctorId ?? p.doctorId }))
          }
          options={data.patients.map((p) => ({ value: p.id, label: `${p.name} · ${p.id}` }))}
          placeholder="Choose patient"
        />
      </Field>
      <Field label="Doctor" error={errors.doctorId}>
        <Pick
          label="Doctor"
          value={f.doctorId}
          onChange={(v) => set("doctorId", v)}
          options={data.doctors.map((d) => ({ value: d.id, label: d.name }))}
          placeholder="Choose doctor"
        />
      </Field>
      <Field label="Date" error={errors.date}>
        <DateField label="Date" value={f.date} onChange={(v) => set("date", v)} />
      </Field>
      <Field label="Time" htmlFor="a-time" error={errors.time}>
        <Input id="a-time" type="time" value={f.time} onChange={(e) => set("time", e.target.value)} />
      </Field>
      <Field label="Purpose" htmlFor="a-purpose" error={errors.purpose} className="sm:col-span-2">
        <Input id="a-purpose" value={f.purpose} onChange={(e) => set("purpose", e.target.value)} placeholder="e.g. Follow-up consultation" />
      </Field>
      <Field label="Status" className="sm:col-span-2">
        <Pick label="Status" value={f.status} onChange={(v) => set("status", v as AppointmentStatus)} options={APPOINTMENT_STATUSES} />
      </Field>
      <Field label="Notes" htmlFor="a-notes" className="sm:col-span-2">
        <Textarea id="a-notes" rows={2} value={f.notes} onChange={(e) => set("notes", e.target.value)} />
      </Field>
      <DialogFooter className="sm:col-span-2">
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit">{appt ? "Save changes" : "Book appointment"}</Button>
      </DialogFooter>
    </form>
  );
}

export function AppointmentFormDialog({
  open,
  onOpenChange,
  appt,
  date = "",
  isNew = false,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  appt: Appointment | null;
  date?: string;
  isNew?: boolean;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{appt && !isNew ? "Edit appointment" : "New appointment"}</DialogTitle>
          <DialogDescription>Fictional demonstration record.</DialogDescription>
        </DialogHeader>
        {open ? <AppointmentForm appt={appt} date={date} isNew={isNew} onDone={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}
