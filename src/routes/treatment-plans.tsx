import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { addDays, format, parseISO } from "date-fns";
import { CheckCircle2, ClipboardList, ClipboardX, Gauge, HeartPulse, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DateField, Pick } from "@/components/shared/inputs";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { ConfirmDialog, DemoTag, EmptyState, Field, InfoRow, PageHeader, StatCard } from "@/components/shared/ui";
import { fmtDate, nextId, planProgress, relTime, todayStr } from "@/data/helpers";
import { useLookups, useStore } from "@/data/store";
import { PLAN_STATUSES, type PlanStatus, type TreatmentPlan } from "@/data/types";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/treatment-plans")({
  head: () => pageHead("Treatment Plans", "Track fictional treatment plans, assigned oncologists, planned sessions and progress."),
  component: PlansPage,
});

function PlansPage() {
  const { data, mutate } = useStore();
  const { patientName, doctorName } = useLookups();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [openId, setOpenId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<TreatmentPlan | null>(null);

  const plans = data.plans.filter(
    (p) =>
      (status === "all" || p.status === status) &&
      (!q || `${p.id} ${p.name} ${patientName(p.patientId)} ${doctorName(p.doctorId)}`.toLowerCase().includes(q.toLowerCase())),
  );
  const open = data.plans.find((p) => p.id === openId);
  const avg = data.plans.length ? Math.round(data.plans.reduce((a, p) => a + planProgress(p), 0) / data.plans.length) : 0;

  const setPlanStatus = (plan: TreatmentPlan, s: PlanStatus) => {
    mutate((d) => ({ ...d, plans: d.plans.map((p) => (p.id === plan.id ? { ...p, status: s } : p)) }), {
      text: `Treatment plan ${plan.id} for ${patientName(plan.patientId)} set to ${s.toLowerCase()}`,
      patientId: plan.patientId,
      kind: "treatment",
    });
    toast.success(`Plan ${plan.id} set to ${s}`);
  };

  return (
    <div>
      <PageHeader title="Treatment Plans" description="Plans, responsible oncologists and session progress for each patient.">
        <DemoTag>All plans are fictional demonstration data</DemoTag>
        <Button onClick={() => setCreating(true)}>
          <Plus /> New plan
        </Button>
      </PageHeader>

      <div className="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Plans" value={data.plans.length} icon={ClipboardList} hint="In this dataset" />
        <StatCard label="Active Plans" value={data.plans.filter((p) => p.status === "Active").length} icon={HeartPulse} tone="success" hint="Currently in progress" />
        <StatCard label="Completed Plans" value={data.plans.filter((p) => p.status === "Completed").length} icon={CheckCircle2} tone="neutral" hint="All sessions delivered" />
        <StatCard label="Average Progress" value={`${avg}%`} icon={Gauge} hint="Across all plans" />
      </div>

      <div className="rounded-lg border bg-card shadow-card">
        <div className="grid gap-3 border-b p-4 sm:grid-cols-[minmax(0,1fr)_14rem]">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input aria-label="Search treatment plans" placeholder="Search by plan, patient or oncologist" className="pl-9" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <Pick label="Filter by plan status" value={status} onChange={setStatus} options={[{ value: "all", label: "All statuses" }, ...PLAN_STATUSES.map((s) => ({ value: s, label: s }))]} />
        </div>
        {plans.length === 0 ? (
          <EmptyState icon={ClipboardX} title="No treatment plans found" description="Adjust the search or status filter, or create a new demonstration plan." />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">Plan</TableHead>
                  <TableHead>Patient</TableHead>
                  <TableHead>Oncologist</TableHead>
                  <TableHead>Start Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Sessions</TableHead>
                  <TableHead className="w-48">Progress</TableHead>
                  <TableHead className="pr-5 text-right">Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {plans.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="pl-5">
                      <p className="whitespace-nowrap font-medium">{p.name}</p>
                      <p className="tabular text-xs text-muted-foreground">{p.id}</p>
                    </TableCell>
                    <TableCell>
                      <Link to="/patients/$patientId" params={{ patientId: p.patientId }} className="whitespace-nowrap font-medium hover:text-primary">
                        {patientName(p.patientId)}
                      </Link>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{doctorName(p.doctorId)}</TableCell>
                    <TableCell className="tabular whitespace-nowrap text-muted-foreground">{fmtDate(p.startDate)}</TableCell>
                    <TableCell>
                      <StatusBadge status={p.status} />
                    </TableCell>
                    <TableCell className="tabular whitespace-nowrap">
                      {p.completedSessions} / {p.plannedSessions}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <Progress value={planProgress(p)} className="h-1.5" aria-label={`Progress of ${p.id}`} />
                        <span className="tabular w-9 text-right text-xs font-medium">{planProgress(p)}%</span>
                      </div>
                    </TableCell>
                    <TableCell className="pr-5 text-right">
                      <Button variant="outline" size="sm" onClick={() => setOpenId(p.id)}>
                        View plan
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      <Sheet open={!!open} onOpenChange={(v) => !v && setOpenId(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
          {open ? (
            <>
              <SheetHeader>
                <SheetTitle>{open.name}</SheetTitle>
                <SheetDescription>
                  {open.id} · {patientName(open.patientId)}
                </SheetDescription>
              </SheetHeader>
              <div className="mt-4 space-y-5">
                <DemoTag>Fictional plan — not a clinical protocol</DemoTag>
                <div>
                  <div className="mb-2 flex items-end justify-between">
                    <p className="tabular text-2xl font-semibold leading-none">{planProgress(open)}%</p>
                    <p className="tabular text-sm text-muted-foreground">
                      {open.completedSessions} of {open.plannedSessions} sessions
                    </p>
                  </div>
                  <Progress value={planProgress(open)} className="h-2" aria-label="Plan progress" />
                </div>
                <dl className="divide-y rounded-md border px-4">
                  <InfoRow label="Patient" value={<Link to="/patients/$patientId" params={{ patientId: open.patientId }} className="text-primary hover:underline">{patientName(open.patientId)}</Link>} />
                  <InfoRow label="Responsible oncologist" value={doctorName(open.doctorId)} />
                  <InfoRow label="Start date" value={fmtDate(open.startDate)} />
                  <InfoRow label="Session interval" value={`Every ${open.intervalDays} days`} />
                  <InfoRow label="Status" value={<Pick label="Plan status" value={open.status} onChange={(v) => setPlanStatus(open, v as PlanStatus)} options={PLAN_STATUSES} className="h-8" />} />
                </dl>
                <div>
                  <p className="mb-2 text-sm font-semibold">Treatment schedule</p>
                  <ol className="divide-y rounded-md border">
                    {Array.from({ length: open.plannedSessions }, (_, i) => {
                      const n = i + 1;
                      const real = data.sessions.filter((s) => s.planId === open.id && s.sessionNumber === n).sort((a, b) => (a.status === "Cancelled" ? 1 : 0) - (b.status === "Cancelled" ? 1 : 0))[0];
                      const st = n <= open.completedSessions ? "Completed" : (real?.status ?? "Planned");
                      const date = real?.date ?? format(addDays(parseISO(open.startDate), i * open.intervalDays), "yyyy-MM-dd");
                      return (
                        <li key={n} className="flex items-center justify-between gap-3 px-4 py-2.5">
                          <span>
                            <span className="block text-sm font-medium">Session {n}</span>
                            <span className="tabular block text-xs text-muted-foreground">
                              {fmtDate(date)}
                              {real ? ` · ${real.location}` : " · projected date"}
                            </span>
                          </span>
                          <StatusBadge status={st} />
                        </li>
                      );
                    })}
                  </ol>
                </div>
                <div>
                  <p className="mb-2 text-sm font-semibold">Plan history</p>
                  <ul className="space-y-2.5">
                    {data.activity
                      .filter((a) => a.patientId === open.patientId && a.kind === "treatment")
                      .slice(0, 6)
                      .map((a) => (
                        <li key={a.id} className="flex items-start justify-between gap-3 text-sm">
                          <span>{a.text}</span>
                          <span className="whitespace-nowrap text-xs text-muted-foreground">{relTime(a.at)}</span>
                        </li>
                      ))}
                    <li className="flex items-start justify-between gap-3 text-sm">
                      <span>Treatment plan created</span>
                      <span className="whitespace-nowrap text-xs text-muted-foreground">{fmtDate(open.startDate)}</span>
                    </li>
                  </ul>
                </div>
                <Button variant="outline" className="w-full text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={() => setDeleting(open)}>
                  <Trash2 /> Delete plan
                </Button>
              </div>
            </>
          ) : null}
        </SheetContent>
      </Sheet>

      <NewPlanDialog open={creating} onOpenChange={setCreating} />
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(v) => !v && setDeleting(null)}
        title={`Delete plan ${deleting?.id ?? ""}?`}
        description="The demonstration plan is removed. Sessions already on the calendar are kept."
        confirmLabel="Delete plan"
        onConfirm={() => {
          if (!deleting) return;
          const target = deleting;
          mutate((d) => ({ ...d, plans: d.plans.filter((p) => p.id !== target.id) }), {
            text: `Treatment plan ${target.id} for ${patientName(target.patientId)} deleted`,
            patientId: target.patientId,
            kind: "treatment",
          });
          toast.success(`Plan ${target.id} deleted`);
          setDeleting(null);
          setOpenId(null);
        }}
      />
    </div>
  );
}

function NewPlanDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>New treatment plan</DialogTitle>
          <DialogDescription>Creates a fictional plan for scheduling purposes only.</DialogDescription>
        </DialogHeader>
        {open ? <NewPlanForm onDone={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function NewPlanForm({ onDone }: { onDone: () => void }) {
  const { data, mutate } = useStore();
  const [f, setF] = useState({ patientId: "", name: "", startDate: todayStr(), planned: "6", interval: "21" });
  const [err, setErr] = useState<Partial<Record<"patientId" | "name" | "planned" | "interval", string>>>({});
  const eligible = data.patients.filter((p) => !data.plans.some((pl) => pl.patientId === p.id && pl.status !== "Completed"));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const er: typeof err = {};
    const planned = Number(f.planned);
    const interval = Number(f.interval);
    if (!f.patientId) er.patientId = "Choose a patient.";
    if (f.name.trim().length < 3) er.name = "Enter a plan name.";
    if (!Number.isInteger(planned) || planned < 1 || planned > 40) er.planned = "Enter 1 to 40 sessions.";
    if (!Number.isInteger(interval) || interval < 1 || interval > 90) er.interval = "Enter 1 to 90 days.";
    setErr(er);
    if (Object.keys(er).length) return;
    const patient = data.patients.find((p) => p.id === f.patientId);
    const plan: TreatmentPlan = {
      id: nextId("TP-", data.plans.map((p) => p.id), 201),
      name: f.name.trim(),
      patientId: f.patientId,
      doctorId: patient?.doctorId ?? "",
      startDate: f.startDate,
      status: f.startDate > todayStr() ? "Planned" : "Active",
      plannedSessions: planned,
      completedSessions: 0,
      intervalDays: interval,
      notes: "Fictional treatment plan for demonstration purposes only.",
    };
    mutate((d) => ({ ...d, plans: [plan, ...d.plans] }), {
      text: `Treatment plan ${plan.id} created for ${patient?.name ?? "patient"}`,
      patientId: f.patientId,
      kind: "treatment",
    });
    toast.success(`Plan ${plan.id} created`);
    onDone();
  };

  return (
    <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
      <Field label="Patient" error={err.patientId} className="sm:col-span-2">
        <Pick
          label="Patient"
          value={f.patientId}
          onChange={(v) => setF((x) => ({ ...x, patientId: v }))}
          options={eligible.map((p) => ({ value: p.id, label: `${p.name} · ${p.id}` }))}
          placeholder={eligible.length ? "Choose a patient without an open plan" : "Every patient already has an open plan"}
        />
      </Field>
      <Field label="Plan name" htmlFor="pl-name" error={err.name} className="sm:col-span-2">
        <Input id="pl-name" placeholder="e.g. Demo Protocol H — Six-Cycle Programme" value={f.name} onChange={(e) => setF((x) => ({ ...x, name: e.target.value }))} />
      </Field>
      <Field label="Start date" className="sm:col-span-2">
        <DateField label="Start date" value={f.startDate} onChange={(v) => setF((x) => ({ ...x, startDate: v }))} />
      </Field>
      <Field label="Planned sessions" htmlFor="pl-planned" error={err.planned}>
        <Input id="pl-planned" inputMode="numeric" value={f.planned} onChange={(e) => setF((x) => ({ ...x, planned: e.target.value }))} />
      </Field>
      <Field label="Days between sessions" htmlFor="pl-int" error={err.interval}>
        <Input id="pl-int" inputMode="numeric" value={f.interval} onChange={(e) => setF((x) => ({ ...x, interval: e.target.value }))} />
      </Field>
      <DialogFooter className="sm:col-span-2">
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit">Create plan</Button>
      </DialogFooter>
    </form>
  );
}
