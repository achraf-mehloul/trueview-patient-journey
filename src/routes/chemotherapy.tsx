import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarCheck, CalendarX, CheckCircle2, Hourglass, MoreHorizontal, Pencil, Plus, Search, Syringe, Trash2, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SessionFormDialog } from "@/components/forms/ScheduleForms";
import { Pick } from "@/components/shared/inputs";
import { ScheduleCalendar } from "@/components/shared/ScheduleCalendar";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { ConfirmDialog, EmptyState, InfoRow, PageHeader, StatCard } from "@/components/shared/ui";
import { removeSession, saveSession } from "@/data/actions";
import { byDateTime, fmtDate, fmtTime } from "@/data/helpers";
import { useLookups, useStore } from "@/data/store";
import { SESSION_STATUSES, type ChemoSession, type SessionStatus } from "@/data/types";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/chemotherapy")({
  head: () => pageHead("Chemotherapy Sessions", "Schedule, track and update chemotherapy sessions in daily, weekly and monthly calendar views."),
  component: ChemoPage,
});

function ChemoPage() {
  const { data, mutate } = useStore();
  const { patientName, doctorName } = useLookups();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [doctor, setDoctor] = useState("all");
  const [openId, setOpenId] = useState<string | null>(null);
  const [form, setForm] = useState<{ open: boolean; session: ChemoSession | null; date: string }>({ open: false, session: null, date: "" });
  const [deleting, setDeleting] = useState<ChemoSession | null>(null);

  const count = (s: SessionStatus) => data.sessions.filter((x) => x.status === s).length;
  const sessions = data.sessions
    .filter(
      (s) =>
        (status === "all" || s.status === status) &&
        (doctor === "all" || s.doctorId === doctor) &&
        (!q || `${patientName(s.patientId)} ${s.patientId} ${s.id} ${s.location}`.toLowerCase().includes(q.toLowerCase())),
    )
    .sort(byDateTime);
  const open = data.sessions.find((s) => s.id === openId);

  const changeStatus = (s: ChemoSession, next: SessionStatus) => {
    if (s.status === next) return;
    mutate((d) => saveSession(d, { ...s, status: next }), {
      text: `Session ${s.sessionNumber} for ${patientName(s.patientId)} marked as ${next.toLowerCase()}`,
      patientId: s.patientId,
      kind: "treatment",
    });
    toast.success(`Session marked as ${next.toLowerCase()}`, { description: `${patientName(s.patientId)} · Session ${s.sessionNumber}` });
  };
  const toggle = (s: SessionStatus) => setStatus((cur) => (cur === s ? "all" : s));

  return (
    <div>
      <PageHeader title="Chemotherapy Sessions" description="Scheduling and status tracking for every chemotherapy session.">
        <Button onClick={() => setForm({ open: true, session: null, date: "" })}>
          <Plus /> Add session
        </Button>
      </PageHeader>

      <div className="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Scheduled" value={count("Scheduled")} icon={CalendarCheck} hint="Confirmed sessions" active={status === "Scheduled"} onClick={() => toggle("Scheduled")} />
        <StatCard label="Completed" value={count("Completed")} icon={CheckCircle2} tone="success" hint="Delivered sessions" active={status === "Completed"} onClick={() => toggle("Completed")} />
        <StatCard label="Pending" value={count("Pending")} icon={Hourglass} tone="warning" hint="Awaiting confirmation" active={status === "Pending"} onClick={() => toggle("Pending")} />
        <StatCard label="Cancelled" value={count("Cancelled")} icon={XCircle} tone="danger" hint="Not delivered" active={status === "Cancelled"} onClick={() => toggle("Cancelled")} />
      </div>

      <Tabs defaultValue="calendar">
        <div className="mb-4 grid gap-3 lg:grid-cols-[auto_minmax(0,1fr)_13rem_13rem] lg:items-center">
          <TabsList className="justify-self-start">
            <TabsTrigger value="calendar">Calendar</TabsTrigger>
            <TabsTrigger value="list">List</TabsTrigger>
          </TabsList>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input aria-label="Search sessions" placeholder="Search by patient, ID or location" className="bg-card pl-9" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <Pick label="Filter by session status" value={status} onChange={setStatus} options={[{ value: "all", label: "All statuses" }, ...SESSION_STATUSES.map((s) => ({ value: s, label: s }))]} />
          <Pick label="Filter by doctor" value={doctor} onChange={setDoctor} options={[{ value: "all", label: "All doctors" }, ...data.doctors.map((d) => ({ value: d.id, label: d.name }))]} />
        </div>

        <TabsContent value="calendar" className="mt-0">
          <ScheduleCalendar
            noun="session"
            events={sessions.map((s) => ({
              id: s.id,
              date: s.date,
              time: s.time,
              title: patientName(s.patientId),
              subtitle: `Session ${s.sessionNumber} · ${s.location}`,
              status: s.status,
            }))}
            onSelect={setOpenId}
            onCreate={(date) => setForm({ open: true, session: null, date })}
          />
        </TabsContent>

        <TabsContent value="list" className="mt-0">
          <div className="rounded-lg border bg-card shadow-card">
            {sessions.length === 0 ? (
              <EmptyState icon={CalendarX} title="No sessions match these filters" description="Clear the filters or add a new chemotherapy session.">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setQ("");
                    setStatus("all");
                    setDoctor("all");
                  }}
                >
                  Clear filters
                </Button>
              </EmptyState>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="pl-5">Patient</TableHead>
                      <TableHead>Patient ID</TableHead>
                      <TableHead>Assigned Doctor</TableHead>
                      <TableHead>Session</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Time</TableHead>
                      <TableHead>Location</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="pr-5 text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sessions.map((s) => (
                      <TableRow key={s.id}>
                        <TableCell className="pl-5">
                          <button type="button" className="whitespace-nowrap font-medium hover:text-primary" onClick={() => setOpenId(s.id)}>
                            {patientName(s.patientId)}
                          </button>
                        </TableCell>
                        <TableCell className="tabular text-muted-foreground">{s.patientId}</TableCell>
                        <TableCell className="whitespace-nowrap">{doctorName(s.doctorId)}</TableCell>
                        <TableCell className="tabular">#{s.sessionNumber}</TableCell>
                        <TableCell className="tabular whitespace-nowrap">{fmtDate(s.date)}</TableCell>
                        <TableCell className="tabular whitespace-nowrap">{fmtTime(s.time)}</TableCell>
                        <TableCell className="whitespace-nowrap text-muted-foreground">{s.location}</TableCell>
                        <TableCell>
                          <StatusBadge status={s.status} />
                        </TableCell>
                        <TableCell className="pr-5 text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="size-8" aria-label={`Actions for session ${s.id}`}>
                                <MoreHorizontal />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onSelect={() => setOpenId(s.id)}>
                                <Syringe className="size-4" /> View details
                              </DropdownMenuItem>
                              <DropdownMenuItem onSelect={() => setForm({ open: true, session: s, date: "" })}>
                                <Pencil className="size-4" /> Edit session
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuLabel className="text-xs text-muted-foreground">Change status</DropdownMenuLabel>
                              {SESSION_STATUSES.filter((x) => x !== s.status).map((x) => (
                                <DropdownMenuItem key={x} onSelect={() => changeStatus(s, x)}>
                                  Mark as {x.toLowerCase()}
                                </DropdownMenuItem>
                              ))}
                              <DropdownMenuSeparator />
                              <DropdownMenuItem className="text-destructive focus:text-destructive" onSelect={() => setDeleting(s)}>
                                <Trash2 className="size-4" /> Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>

      <Sheet open={!!open} onOpenChange={(v) => !v && setOpenId(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-md">
          {open ? (
            <>
              <SheetHeader>
                <SheetTitle>Session {open.sessionNumber} · {patientName(open.patientId)}</SheetTitle>
                <SheetDescription>Session reference {open.id}</SheetDescription>
              </SheetHeader>
              <div className="mt-4 space-y-5">
                <StatusBadge status={open.status} />
                <dl className="divide-y rounded-md border px-4">
                  <InfoRow label="Patient name" value={<Link to="/patients/$patientId" params={{ patientId: open.patientId }} className="text-primary hover:underline">{patientName(open.patientId)}</Link>} />
                  <InfoRow label="Patient ID" value={open.patientId} />
                  <InfoRow label="Assigned doctor" value={doctorName(open.doctorId)} />
                  <InfoRow label="Session number" value={`#${open.sessionNumber}`} />
                  <InfoRow label="Scheduled date" value={fmtDate(open.date)} />
                  <InfoRow label="Scheduled time" value={fmtTime(open.time)} />
                  <InfoRow label="Treatment location" value={open.location} />
                  <InfoRow label="Treatment plan" value={open.planId || "Not linked"} />
                  <InfoRow label="Notes" value={open.notes || "No notes recorded"} />
                </dl>
                <div>
                  <p className="mb-1.5 text-xs font-medium text-muted-foreground">Change session status</p>
                  <Pick label="Change session status" value={open.status} onChange={(v) => changeStatus(open, v as SessionStatus)} options={SESSION_STATUSES} />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="outline" onClick={() => setForm({ open: true, session: open, date: "" })}>
                    <Pencil /> Edit
                  </Button>
                  <Button variant="outline" className="text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={() => setDeleting(open)}>
                    <Trash2 /> Delete
                  </Button>
                </div>
              </div>
            </>
          ) : null}
        </SheetContent>
      </Sheet>

      <SessionFormDialog open={form.open} onOpenChange={(v) => setForm((f) => ({ ...f, open: v }))} session={form.session} date={form.date} />
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(v) => !v && setDeleting(null)}
        title="Delete this session?"
        description={deleting ? `Session ${deleting.sessionNumber} for ${patientName(deleting.patientId)} on ${fmtDate(deleting.date)} will be removed.` : ""}
        confirmLabel="Delete session"
        onConfirm={() => {
          if (!deleting) return;
          const t = deleting;
          mutate((d) => removeSession(d, t.id), { text: `Session ${t.sessionNumber} for ${patientName(t.patientId)} deleted`, patientId: t.patientId, kind: "treatment" });
          toast.success("Session deleted");
          setDeleting(null);
          setOpenId(null);
        }}
      />
    </div>
  );
}
