import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Ban, CalendarClock, CalendarDays, CalendarX, Check, CheckCircle2, Pencil, Plus, Sun, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AppointmentFormDialog } from "@/components/forms/ScheduleForms";
import { ScheduleCalendar } from "@/components/shared/ScheduleCalendar";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { ConfirmDialog, EmptyState, PageHeader, StatCard } from "@/components/shared/ui";
import { byDateTime, fmtDate, fmtTime, todayStr } from "@/data/helpers";
import { useLookups, useStore } from "@/data/store";
import type { Appointment, AppointmentStatus } from "@/data/types";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/appointments")({
  head: () => pageHead("Appointments", "Book, edit and cancel appointments, with a calendar and lists for today, upcoming, completed and cancelled."),
  component: AppointmentsPage,
});

function AppointmentsPage() {
  const { data, mutate } = useStore();
  const { patientName, doctorName } = useLookups();
  const today = todayStr();
  const [tab, setTab] = useState("calendar");
  const [form, setForm] = useState<{ open: boolean; appt: Appointment | null; date: string }>({ open: false, appt: null, date: "" });
  const [cancelling, setCancelling] = useState<Appointment | null>(null);

  const all = [...data.appointments].sort(byDateTime);
  const lists: Record<string, Appointment[]> = {
    today: all.filter((a) => a.date === today),
    upcoming: all.filter((a) => a.status === "Upcoming" && a.date >= today),
    completed: all.filter((a) => a.status === "Completed").reverse(),
    cancelled: all.filter((a) => a.status === "Cancelled").reverse(),
  };
  const n = (k: string) => lists[k]?.length ?? 0;

  const setStatus = (a: Appointment, status: AppointmentStatus) => {
    mutate((d) => ({ ...d, appointments: d.appointments.map((x) => (x.id === a.id ? { ...x, status } : x)) }), {
      text: `${a.purpose} for ${patientName(a.patientId)} marked as ${status.toLowerCase()}`,
      patientId: a.patientId,
      kind: "appointment",
    });
    toast.success(`Appointment ${status.toLowerCase()}`, { description: `${patientName(a.patientId)} · ${fmtDate(a.date)}` });
  };

  const table = (rows: Appointment[], empty: string) =>
    rows.length === 0 ? (
      <div className="rounded-lg border bg-card shadow-card">
        <EmptyState icon={CalendarX} title={empty} description="Appointments will be listed here as they are booked or updated.">
          <Button size="sm" onClick={() => setForm({ open: true, appt: null, date: "" })}>
            <Plus /> New appointment
          </Button>
        </EmptyState>
      </div>
    ) : (
      <div className="overflow-x-auto rounded-lg border bg-card shadow-card">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="pl-5">Patient</TableHead>
              <TableHead>Doctor</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Time</TableHead>
              <TableHead>Purpose</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="pr-5 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((a) => (
              <TableRow key={a.id}>
                <TableCell className="pl-5">
                  <Link to="/patients/$patientId" params={{ patientId: a.patientId }} className="whitespace-nowrap font-medium hover:text-primary">
                    {patientName(a.patientId)}
                  </Link>
                  <p className="tabular text-xs text-muted-foreground">{a.patientId}</p>
                </TableCell>
                <TableCell className="whitespace-nowrap">{doctorName(a.doctorId)}</TableCell>
                <TableCell className="tabular whitespace-nowrap">{a.date === today ? "Today" : fmtDate(a.date)}</TableCell>
                <TableCell className="tabular whitespace-nowrap">{fmtTime(a.time)}</TableCell>
                <TableCell className="min-w-40">{a.purpose}</TableCell>
                <TableCell>
                  <StatusBadge status={a.status} />
                </TableCell>
                <TableCell className="pr-5">
                  <div className="flex justify-end gap-1">
                    <Button variant="ghost" size="sm" onClick={() => setForm({ open: true, appt: a, date: "" })}>
                      <Pencil /> Edit
                    </Button>
                    {a.status === "Upcoming" ? (
                      <>
                        <Button variant="ghost" size="sm" onClick={() => setStatus(a, "Completed")}>
                          <Check /> Complete
                        </Button>
                        <Button variant="ghost" size="sm" className="text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={() => setCancelling(a)}>
                          <Ban /> Cancel
                        </Button>
                      </>
                    ) : null}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    );

  return (
    <div>
      <PageHeader title="Appointments" description="Consultations, reviews and follow-up visits across the department.">
        <Button onClick={() => setForm({ open: true, appt: null, date: "" })}>
          <Plus /> New appointment
        </Button>
      </PageHeader>

      <div className="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Today" value={n("today")} icon={Sun} hint="Booked for today" active={tab === "today"} onClick={() => setTab("today")} />
        <StatCard label="Upcoming" value={n("upcoming")} icon={CalendarClock} hint="From today onwards" active={tab === "upcoming"} onClick={() => setTab("upcoming")} />
        <StatCard label="Completed" value={n("completed")} icon={CheckCircle2} tone="success" hint="Visits held" active={tab === "completed"} onClick={() => setTab("completed")} />
        <StatCard label="Cancelled" value={n("cancelled")} icon={XCircle} tone="danger" hint="Not held" active={tab === "cancelled"} onClick={() => setTab("cancelled")} />
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <div className="overflow-x-auto">
          <TabsList>
            <TabsTrigger value="calendar">
              <CalendarDays className="mr-1.5 size-3.5" /> Calendar
            </TabsTrigger>
            <TabsTrigger value="today">Today</TabsTrigger>
            <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
            <TabsTrigger value="completed">Completed</TabsTrigger>
            <TabsTrigger value="cancelled">Cancelled</TabsTrigger>
          </TabsList>
        </div>
        <TabsContent value="calendar" className="mt-4">
          <ScheduleCalendar
            noun="appointment"
            initialView="month"
            events={all.map((a) => ({ id: a.id, date: a.date, time: a.time, title: patientName(a.patientId), subtitle: a.purpose, status: a.status }))}
            onSelect={(id) => {
              const appt = data.appointments.find((a) => a.id === id);
              if (appt) setForm({ open: true, appt, date: "" });
            }}
            onCreate={(date) => setForm({ open: true, appt: null, date })}
          />
        </TabsContent>
        <TabsContent value="today" className="mt-4">{table(lists["today"] ?? [], "No appointments today")}</TabsContent>
        <TabsContent value="upcoming" className="mt-4">{table(lists["upcoming"] ?? [], "No upcoming appointments")}</TabsContent>
        <TabsContent value="completed" className="mt-4">{table(lists["completed"] ?? [], "No completed appointments")}</TabsContent>
        <TabsContent value="cancelled" className="mt-4">{table(lists["cancelled"] ?? [], "No cancelled appointments")}</TabsContent>
      </Tabs>

      <AppointmentFormDialog open={form.open} onOpenChange={(v) => setForm((f) => ({ ...f, open: v }))} appt={form.appt} date={form.date} />
      <ConfirmDialog
        open={!!cancelling}
        onOpenChange={(v) => !v && setCancelling(null)}
        title="Cancel this appointment?"
        description={cancelling ? `${cancelling.purpose} for ${patientName(cancelling.patientId)} on ${fmtDate(cancelling.date)} will be marked as cancelled.` : ""}
        confirmLabel="Cancel appointment"
        onConfirm={() => {
          if (cancelling) setStatus(cancelling, "Cancelled");
          setCancelling(null);
        }}
      />
    </div>
  );
}
