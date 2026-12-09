import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field } from "@/components/shared/ui";
import { DateField, Pick } from "@/components/shared/inputs";
import { nextId, todayStr } from "@/data/helpers";
import { useStore } from "@/data/store";
import { CANCER_TYPES, PATIENT_STATUSES, STAGES, type Patient, type PatientStatus } from "@/data/types";

type Errors = Partial<Record<"name" | "age" | "phone" | "email" | "cancerType" | "doctorId" | "diagnosis", string>>;

function PatientForm({ patient, onDone }: { patient: Patient | null; onDone: () => void }) {
  const { data, mutate } = useStore();
  const [f, setF] = useState({
    name: patient?.name ?? "",
    age: patient ? String(patient.age) : "",
    gender: patient?.gender ?? "Female",
    phone: patient?.phone ?? "",
    email: patient?.email ?? "",
    address: patient?.address ?? "",
    emergencyName: patient?.emergencyName ?? "",
    emergencyRelation: patient?.emergencyRelation ?? "",
    emergencyPhone: patient?.emergencyPhone ?? "",
    diagnosis: patient?.diagnosis ?? "",
    cancerType: patient?.cancerType ?? "",
    diagnosisDate: patient?.diagnosisDate ?? todayStr(),
    stage: patient?.stage ?? "Not staged",
    doctorId: patient?.doctorId ?? "",
    status: (patient?.status ?? "Under Observation") as PatientStatus,
    notes: patient?.notes ?? "",
  });
  const [errors, setErrors] = useState<Errors>({});
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((p) => ({ ...p, [k]: v }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const err: Errors = {};
    const age = Number(f.age);
    if (f.name.trim().length < 2) err.name = "Enter the patient's full name.";
    if (!Number.isInteger(age) || age < 0 || age > 120) err.age = "Enter an age between 0 and 120.";
    if (f.phone.trim().length < 6) err.phone = "Enter a contact phone number.";
    if (f.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) err.email = "Enter a valid email address.";
    if (!f.cancerType) err.cancerType = "Choose a cancer type.";
    if (!f.doctorId) err.doctorId = "Assign an oncologist.";
    if (f.diagnosis.trim().length < 3) err.diagnosis = "Enter the recorded diagnosis.";
    setErrors(err);
    if (Object.keys(err).length > 0) return;

    const base = {
      ...f,
      name: f.name.trim(),
      age,
      email: f.email.trim(),
      diagnosis: f.diagnosis.trim(),
    };
    if (patient) {
      const updated: Patient = { ...patient, ...base };
      mutate((d) => ({ ...d, patients: d.patients.map((p) => (p.id === patient.id ? updated : p)) }), {
        text: `Record updated for ${updated.name}`,
        patientId: patient.id,
        kind: "patient",
      });
      toast.success("Patient record updated");
    } else {
      const id = nextId("TV-", data.patients.map((p) => p.id), 1001);
      const created: Patient = {
        ...base,
        id,
        registeredAt: todayStr(),
        lastAppointment: "",
        documents: [],
        sideEffects: [],
      };
      mutate((d) => ({ ...d, patients: [created, ...d.patients] }), {
        text: `${created.name} registered as a new patient`,
        patientId: id,
        kind: "patient",
      });
      toast.success(`${created.name} added`, { description: `Patient ID ${id}` });
    }
    onDone();
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <div>
        <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Personal information</p>
        <div className="grid gap-4 sm:grid-cols-6">
          <Field label="Full name" htmlFor="p-name" error={errors.name} className="sm:col-span-3">
            <Input id="p-name" value={f.name} onChange={(e) => set("name", e.target.value)} />
          </Field>
          <Field label="Age" htmlFor="p-age" error={errors.age} className="sm:col-span-1">
            <Input id="p-age" inputMode="numeric" value={f.age} onChange={(e) => set("age", e.target.value)} />
          </Field>
          <Field label="Gender" className="sm:col-span-2">
            <Pick label="Gender" value={f.gender} onChange={(v) => set("gender", v as Patient["gender"])} options={["Female", "Male", "Other"]} />
          </Field>
          <Field label="Phone" htmlFor="p-phone" error={errors.phone} className="sm:col-span-3">
            <Input id="p-phone" value={f.phone} onChange={(e) => set("phone", e.target.value)} />
          </Field>
          <Field label="Email" htmlFor="p-email" error={errors.email} className="sm:col-span-3">
            <Input id="p-email" type="email" value={f.email} onChange={(e) => set("email", e.target.value)} />
          </Field>
          <Field label="Emergency contact" htmlFor="p-ename" className="sm:col-span-2">
            <Input id="p-ename" value={f.emergencyName} onChange={(e) => set("emergencyName", e.target.value)} />
          </Field>
          <Field label="Relationship" htmlFor="p-erel" className="sm:col-span-2">
            <Input id="p-erel" value={f.emergencyRelation} onChange={(e) => set("emergencyRelation", e.target.value)} />
          </Field>
          <Field label="Emergency phone" htmlFor="p-ephone" className="sm:col-span-2">
            <Input id="p-ephone" value={f.emergencyPhone} onChange={(e) => set("emergencyPhone", e.target.value)} />
          </Field>
        </div>
      </div>
      <div>
        <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Medical information</p>
        <div className="grid gap-4 sm:grid-cols-6">
          <Field label="Diagnosis" htmlFor="p-diag" error={errors.diagnosis} className="sm:col-span-6">
            <Input id="p-diag" value={f.diagnosis} onChange={(e) => set("diagnosis", e.target.value)} />
          </Field>
          <Field label="Cancer type" error={errors.cancerType} className="sm:col-span-2">
            <Pick label="Cancer type" value={f.cancerType} onChange={(v) => set("cancerType", v)} options={CANCER_TYPES} placeholder="Choose type" />
          </Field>
          <Field label="Disease stage" className="sm:col-span-2">
            <Pick label="Disease stage" value={f.stage} onChange={(v) => set("stage", v)} options={STAGES} />
          </Field>
          <Field label="Diagnosis date" className="sm:col-span-2">
            <DateField label="Diagnosis date" value={f.diagnosisDate} onChange={(v) => set("diagnosisDate", v)} />
          </Field>
          <Field label="Assigned oncologist" error={errors.doctorId} className="sm:col-span-3">
            <Pick
              label="Assigned oncologist"
              value={f.doctorId}
              onChange={(v) => set("doctorId", v)}
              options={data.doctors.map((d) => ({ value: d.id, label: d.name }))}
              placeholder="Choose doctor"
            />
          </Field>
          <Field label="Treatment status" className="sm:col-span-3">
            <Pick label="Treatment status" value={f.status} onChange={(v) => set("status", v as PatientStatus)} options={PATIENT_STATUSES} />
          </Field>
          <Field label="Medical notes" htmlFor="p-notes" className="sm:col-span-6">
            <Textarea id="p-notes" rows={3} value={f.notes} onChange={(e) => set("notes", e.target.value)} />
          </Field>
        </div>
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit">{patient ? "Save changes" : "Add patient"}</Button>
      </DialogFooter>
    </form>
  );
}

export function PatientFormDialog({
  open,
  onOpenChange,
  patient,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  patient: Patient | null;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{patient ? "Edit patient" : "Add new patient"}</DialogTitle>
          <DialogDescription>Fictional demonstration record. Do not enter real patient information.</DialogDescription>
        </DialogHeader>
        {open ? <PatientForm patient={patient} onDone={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}
