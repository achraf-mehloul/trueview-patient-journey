import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Activity,
  ArrowRight,
  CalendarDays,
  CalendarX,
  HeartPulse,
  PackageCheck,
  Sparkles,
  Syringe,
  UserRoundCheck,
  Users,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Progress } from "@/components/ui/progress";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { ChartTooltip, DemoTag, EmptyState, Legend, Panel, PersonAvatar, StatCard } from "@/components/shared/ui";
import { COLORS, countBy, registrationsByMonth, sessionsByDay, STATUS_COLOR } from "@/data/analytics";
import { byDateTime, dashboardStats, fmtShort, fmtTime, relTime, stockStatus, todayStr } from "@/data/helpers";
import { useLookups, useStore } from "@/data/store";
import { PATIENT_STATUSES } from "@/data/types";
import { pageHead } from "@/lib/head";
import { cn } from "@/lib/utils";

// The home route ships no og:image, so serve-time hosting can inject the project's social preview.
export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      "Overview",
      "Executive overview of patients, treatments, chemotherapy sessions, appointments, stock and hospital resources.",
    ),
  component: Overview,
});

const axis = { fontSize: 11, fill: "var(--muted-foreground)" } as const;

const MoreLink = ({ to, label }: { to: "/chemotherapy" | "/appointments" | "/medications" | "/resources" | "/patients"; label: string }) => (
  <Link to={to} className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
    {label} <ArrowRight className="size-3" />
  </Link>
);

function Overview() {
  const { data } = useStore();
  const { patientName, doctorName } = useLookups();
  const today = todayStr();
  const stats = dashboardStats(data);
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  const regs = registrationsByMonth(data.patients, 12);
  const activity = sessionsByDay(data.sessions, -7, 7);
  const journey = countBy(data.patients, (p) => p.status, PATIENT_STATUSES);
  const upcoming = data.sessions
    .filter((s) => s.date >= today && (s.status === "Scheduled" || s.status === "Pending"))
    .sort(byDateTime)
    .slice(0, 5);
  const todays = data.appointments.filter((a) => a.date === today).sort(byDateTime);
  const alerts = data.medications.filter((m) => stockStatus(m) !== "In Stock");
  const todaySessions = data.sessions.filter((s) => s.date === today && s.status !== "Cancelled").length;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-1 text-[11px] font-medium uppercase tracking-[0.16em] text-primary">Your care workspace</p>
          <h1 className="text-[30px] font-semibold tracking-[-0.04em]">
            {greeting}, {data.user.name}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {data.org.hospital} · {todaySessions} chemotherapy session{todaySessions === 1 ? "" : "s"} and{" "}
            {todays.length} appointment{todays.length === 1 ? "" : "s"} today.
          </p>
        </div>
        <DemoTag>Fictional demonstration data</DemoTag>
      </div>

      <div className="overview-metrics grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatCard label="Total Patients" value={stats.totalPatients} hint="Registered in TrueView" icon={Users} />
        <StatCard label="Active Treatments" value={stats.activeTreatments} hint="Plans in progress" icon={HeartPulse} tone="success" />
        <StatCard label="Scheduled Chemotherapy" value={stats.scheduledSessions} hint="Sessions confirmed" icon={Syringe} />
        <StatCard label="Upcoming Appointments" value={stats.upcomingAppointments} hint="From today onwards" icon={CalendarDays} tone="neutral" />
        <StatCard label="Follow-up Required" value={stats.followUp} hint="Patients awaiting review" icon={UserRoundCheck} tone="warning" />
      </div>

      <section className="journey-feature grid items-center gap-5 px-6 py-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:px-7">
        <div className="min-w-0">
          <p className="mb-2 flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.16em] text-primary-foreground/80"><Sparkles className="size-3.5" /> Connected care, clearer insights</p>
          <h2 className="text-[27px] font-medium leading-tight tracking-[-0.04em]">One platform. Every patient journey. Connected.</h2>
          <p className="mt-2 max-w-xl text-xs leading-relaxed text-primary-foreground/80">Bring your team's records, schedules and patient activity into one clear view.</p>
        </div>
        <Link to="/assistant" className="inline-flex w-fit items-center gap-3 rounded-full bg-primary-foreground px-5 py-3 text-xs font-semibold text-primary-deep shadow-sm transition-transform hover:-translate-y-0.5">Explore AI Assistant <ArrowRight className="size-4" /></Link>
      </section>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel
          title="Patient statistics"
          description="New registrations and total patients, last 12 months"
          className="lg:col-span-2"
          action={<Legend items={[{ label: "New registrations", color: COLORS.lavender }, { label: "Total patients", color: COLORS.primary }]} />}
        >
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={regs} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                <CartesianGrid stroke="var(--border)" vertical={false} />
                <XAxis dataKey="month" tick={axis} tickLine={false} axisLine={false} />
                <YAxis tick={axis} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: "var(--muted)" }} />
                <Bar isAnimationActive={false} dataKey="New registrations" fill={COLORS.lavender} radius={[5, 5, 0, 0]} barSize={18} />
                <Line isAnimationActive={false} dataKey="Total patients" stroke={COLORS.primary} strokeWidth={2} dot={{ r: 2.5, fill: COLORS.primary }} type="monotone" />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel title="Patient journey status" description="Distribution across all patients">
          <div className="relative mx-auto h-44 w-44">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie isAnimationActive={false} data={journey} dataKey="value" nameKey="name" innerRadius={56} outerRadius={80} paddingAngle={2} stroke="none">
                  {journey.map((j) => (
                    <Cell key={j.name} fill={STATUS_COLOR[j.name] ?? COLORS.muted} />
                  ))}
                </Pie>
                <Tooltip content={<ChartTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
              <div>
                <p className="tabular text-2xl font-semibold leading-none">{stats.totalPatients}</p>
                <p className="mt-1 text-[11px] text-muted-foreground">patients</p>
              </div>
            </div>
          </div>
          <ul className="mt-4 space-y-2">
            {journey.map((j) => (
              <li key={j.name} className="flex items-center gap-2 text-sm">
                <span className="size-2 rounded-full" style={{ background: STATUS_COLOR[j.name] ?? COLORS.muted }} />
                <span className="text-muted-foreground">{j.name}</span>
                <span className="tabular ml-auto font-semibold">{j.value}</span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <div className="operations-surface grid gap-4 lg:grid-cols-3">
        <Panel
          title="Treatment activity"
          description="Chemotherapy sessions by day, past week and next week"
          className="lg:col-span-2"
          action={
            <Legend
              items={(["Completed", "Scheduled", "Pending", "Cancelled"] as const).map((s) => ({ label: s, color: STATUS_COLOR[s] ?? COLORS.muted }))}
            />
          }
        >
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={activity} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                <CartesianGrid stroke="var(--border)" vertical={false} />
                <XAxis dataKey="day" tick={axis} tickLine={false} axisLine={false} interval={1} />
                <YAxis tick={axis} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: "var(--muted)" }} />
                {(["Completed", "Scheduled", "Pending", "Cancelled"] as const).map((s) => (
                  <Bar isAnimationActive={false} key={s} dataKey={s} stackId="a" fill={STATUS_COLOR[s] ?? COLORS.muted} barSize={22} radius={[3, 3, 0, 0]} />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel title="Today's appointments" description={fmtShort(today)} action={<MoreLink to="/appointments" label="All appointments" />} bodyClassName="px-0 pb-2">
          {todays.length === 0 ? (
            <EmptyState icon={CalendarX} title="No appointments today" description="Booked appointments for today will appear here." />
          ) : (
            <ul className="divide-y">
              {todays.map((a) => (
                <li key={a.id} className="grid grid-cols-[4.25rem_minmax(0,1fr)_auto] items-center gap-3 px-5 py-2.5">
                  <span className="tabular text-sm font-medium">{fmtTime(a.time)}</span>
                  <span className="min-w-0">
                    <Link to="/patients/$patientId" params={{ patientId: a.patientId }} className="block truncate text-sm font-semibold hover:text-primary">
                      {patientName(a.patientId)}
                    </Link>
                    <span className="block truncate text-xs text-muted-foreground">
                      {a.purpose} · {doctorName(a.doctorId)}
                    </span>
                  </span>
                  <StatusBadge status={a.status} />
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <Panel title="Upcoming chemotherapy sessions" description="Next confirmed and pending sessions" action={<MoreLink to="/chemotherapy" label="Open schedule" />} bodyClassName="px-0 pb-2">
          {upcoming.length === 0 ? (
            <EmptyState icon={Syringe} title="No upcoming sessions" description="Scheduled sessions will be listed here." />
          ) : (
            <ul className="divide-y">
              {upcoming.map((s) => (
                <li key={s.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-5 py-2.5">
                  <PersonAvatar name={patientName(s.patientId)} />
                  <span className="min-w-0">
                    <Link to="/patients/$patientId" params={{ patientId: s.patientId }} className="block truncate text-sm font-semibold hover:text-primary">
                      {patientName(s.patientId)}
                    </Link>
                    <span className="block truncate text-xs text-muted-foreground">
                      Session {s.sessionNumber} · {s.date === today ? "Today" : fmtShort(s.date)}, {fmtTime(s.time)}
                    </span>
                  </span>
                  <StatusBadge status={s.status} />
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Medication stock alerts" description={`${alerts.length} item${alerts.length === 1 ? "" : "s"} need attention`} action={<MoreLink to="/medications" label="Inventory" />} bodyClassName="px-0 pb-2">
          {alerts.length === 0 ? (
            <EmptyState icon={PackageCheck} title="Stock levels are healthy" description="No medication is below its minimum stock." />
          ) : (
            <ul className="divide-y">
              {alerts.map((m) => (
                <li key={m.id} className="px-5 py-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">{m.name}</span>
                      <span className="tabular block text-xs text-muted-foreground">
                        {m.code} · {m.quantity} of {m.minStock} minimum {m.unit}
                      </span>
                    </span>
                    <StatusBadge status={stockStatus(m)} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Hospital resource availability" description="Units currently in use" action={<MoreLink to="/resources" label="Manage" />} className="lg:col-span-2 xl:col-span-1">
          <ul className="space-y-3.5">
            {data.resources.map((r) => {
              const pct = r.total ? Math.round((r.inUse / r.total) * 100) : 0;
              return (
                <li key={r.id}>
                  <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
                    <span className="truncate font-medium">{r.name}</span>
                    <span className="tabular shrink-0 text-xs text-muted-foreground">
                      <span className="font-semibold text-foreground">{r.total - r.inUse}</span> free of {r.total}
                    </span>
                  </div>
                  <Progress
                    value={pct}
                    aria-label={`${r.name} occupancy`}
                    className={cn("h-1.5", pct >= 90 ? "[&>div]:bg-destructive" : pct >= 75 ? "[&>div]:bg-warning" : "[&>div]:bg-primary")}
                  />
                </li>
              );
            })}
          </ul>
        </Panel>
      </div>

      <Panel title="Recent patient activity" description="Latest changes recorded across the platform" action={<MoreLink to="/patients" label="All patients" />} bodyClassName="px-0 pb-2">
        <ul className="divide-y">
          {data.activity.slice(0, 7).map((a) => (
            <li key={a.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-5 py-2.5">
              <span className="grid size-7 place-items-center rounded-md bg-accent text-primary">
                <Activity className="size-3.5" />
              </span>
              {a.patientId ? (
                <Link to="/patients/$patientId" params={{ patientId: a.patientId }} className="truncate text-sm hover:text-primary">
                  {a.text}
                </Link>
              ) : (
                <span className="truncate text-sm">{a.text}</span>
              )}
              <span className="whitespace-nowrap text-xs text-muted-foreground">{relTime(a.at)}</span>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
