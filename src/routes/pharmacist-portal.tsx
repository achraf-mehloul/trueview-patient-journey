import { useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Pill, PackageCheck, TriangleAlert, PackageX } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Pick } from "@/components/shared/inputs";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { PageHeader, Panel, DemoTag, Field, StatCard } from "@/components/shared/ui";
import { useStore } from "@/data/store";
import { patientRecords, updatePortalStock } from "@/data/portals";
import { fmtDate, stockStatus } from "@/data/helpers";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/pharmacist-portal")({
  head: () => pageHead("Pharmacist Portal", "A demonstration pharmacy workspace with shared stock, alerts and patient context."),
  component: PharmacistPortal,
});

function PharmacistPortal() {
  const { data, mutate } = useStore();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [patientId, setPatientId] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [quantity, setQuantity] = useState("");
  const [error, setError] = useState("");
  const patient = data.patients.find((p) => p.id === patientId);
  const records = patient ? patientRecords(data, patient.id) : null;
  const medication = data.medications.find((m) => m.id === editing);
  const medications = data.medications.filter((m) => `${m.name} ${m.code}`.toLowerCase().includes(q.toLowerCase()) && (status === "all" || stockStatus(m) === status));
  const save = (event: FormEvent) => {
    event.preventDefault();
    if (!medication) return;
    if (!quantity.trim() || !Number.isSafeInteger(Number(quantity)) || Number(quantity) < 0) { setError("Enter a non-negative whole quantity."); return; }
    mutate((d) => updatePortalStock(d, medication.id, Number(quantity)), { text: `Pharmacy updated ${medication.name} stock to ${quantity} ${medication.unit}`, kind: "medication" });
    setEditing(null); toast.success("Stock updated across demo workspaces");
  };
  return <div className="space-y-5">
    <PageHeader title="Pharmacist Portal" description="Inventory readiness, stock alerts and linked patient context."><DemoTag>Pharmacy demonstration workspace</DemoTag><Button variant="outline" asChild><Link to="/medications">Full inventory management</Link></Button></PageHeader>
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4"><StatCard label="Medications" value={data.medications.length} icon={Pill} /><StatCard label="In stock" value={data.medications.filter((m) => stockStatus(m) === "In Stock").length} icon={PackageCheck} tone="success" /><StatCard label="Low stock" value={data.medications.filter((m) => stockStatus(m) === "Low Stock").length} icon={TriangleAlert} tone="warning" /><StatCard label="Out of stock" value={data.medications.filter((m) => !m.quantity).length} icon={PackageX} tone="danger" /></div>
    <Panel title="Patient coordination" description="Select a fictional patient to review linked schedules; no prescription or dispensing workflow is implied."><div className="grid gap-4 lg:grid-cols-[280px_minmax(0,1fr)]"><Pick label="Pharmacy patient context" value={patientId || "none"} options={[{ value: "none", label: "Select a patient" }, ...data.patients.map((p) => ({ value: p.id, label: `${p.name} · ${p.id}` }))]} onChange={(v) => setPatientId(v === "none" ? "" : v)} /><div>{patient && records ? <div className="space-y-3"><div className="flex flex-wrap items-center justify-between gap-3"><p className="text-sm font-semibold">{patient.name} · {patient.id}</p><Button variant="outline" size="sm" asChild><Link to="/patient-portal" search={{ patient: patient.id }}>Open patient portal</Link></Button></div><p className="text-xs text-muted-foreground">{records.plans.length} recorded plans · {records.sessions.length} sessions · {patient.sideEffects.length} symptom reports</p><div className="flex flex-wrap gap-2">{records.sessions.filter((s) => s.status === "Scheduled" || s.status === "Pending").map((s) => <span key={s.id} className="rounded-xl border bg-glass px-3 py-2 text-xs">Session {s.sessionNumber} · {fmtDate(s.date)} · {s.location}</span>)}</div><p className="text-xs text-muted-foreground">Inventory below is hospital-wide, not a list of medications prescribed to this patient.</p></div> : <p className="text-sm text-muted-foreground">Choose a patient to view care coordination information.</p>}</div></div></Panel>
    <Panel title="Shared medication inventory" description="Updates here appear in Medications and overview stock alerts"><div className="mb-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_220px]"><Input aria-label="Search pharmacy inventory" placeholder="Search medication name or code" value={q} onChange={(e) => setQ(e.target.value)} /><Pick label="Pharmacy stock filter" value={status} onChange={setStatus} options={[{ value: "all", label: "All stock statuses" }, "In Stock", "Low Stock", "Out of Stock"]} /></div><Table><TableHeader><TableRow><TableHead>Medication</TableHead><TableHead>Available quantity</TableHead><TableHead>Minimum stock</TableHead><TableHead>Expiry</TableHead><TableHead>Status</TableHead><TableHead>Action</TableHead></TableRow></TableHeader><TableBody>{medications.map((m) => <TableRow key={m.id}><TableCell><p className="whitespace-nowrap font-medium">{m.name}</p><p className="text-xs text-muted-foreground">{m.code} · {m.category}</p></TableCell><TableCell className="tabular whitespace-nowrap">{m.quantity} {m.unit}</TableCell><TableCell>{m.minStock}</TableCell><TableCell className="whitespace-nowrap">{fmtDate(m.expiration)}</TableCell><TableCell><StatusBadge status={stockStatus(m)} /></TableCell><TableCell><Button size="sm" variant="outline" aria-label={`Update stock for ${m.name}`} onClick={() => { setEditing(m.id); setQuantity(String(m.quantity)); setError(""); }}>Update stock</Button></TableCell></TableRow>)}</TableBody></Table>{!medications.length && <p className="py-8 text-center text-sm text-muted-foreground">No medications match these filters.</p>}</Panel>
    <p className="text-xs text-muted-foreground">Fictional inventory only. No dispensing, prescriptions, dosage recommendations or real pharmacy integrations.</p>
    <Dialog open={!!medication} onOpenChange={(v) => !v && setEditing(null)}><DialogContent><DialogHeader><DialogTitle>Update pharmacy stock</DialogTitle><DialogDescription>{medication?.name} · Shared hospital inventory demonstration</DialogDescription></DialogHeader><form onSubmit={save} noValidate className="space-y-4"><Field label="Available quantity" htmlFor="pharmacy-quantity" error={error || undefined}><Input id="pharmacy-quantity" type="number" min="0" step="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} /></Field><div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setEditing(null)}>Cancel</Button><Button type="submit">Save stock</Button></div></form></DialogContent></Dialog>
  </div>;
}