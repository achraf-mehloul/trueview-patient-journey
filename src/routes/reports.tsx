import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { CalendarCheck, Download, FileSpreadsheet, FileText, HeartPulse, Syringe, Users } from "lucide-react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Pick } from "@/components/shared/inputs";
import { ChartTooltip, DemoTag, Legend, PageHeader, Panel, StatCard } from "@/components/shared/ui";
import { COLORS, countBy, inRange, registrationsByMonth, STATUS_COLOR, treatmentTrend } from "@/data/analytics";
import { downloadFile, fmtDate, stockStatus, toCsv, todayStr } from "@/data/helpers";
import { useLookups, useStore } from "@/data/store";
import { APPOINTMENT_STATUSES, PLAN_STATUSES, SESSION_STATUSES } from "@/data/types";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/reports")({
  head: () => pageHead("Reports & Analytics", "Analytics on patient registrations, cancer types, treatment completion, sessions, appointments and stock."),
  component: ReportsPage,
});

const RANGES = [
  { value: "30", label: "30 days either side of today" },
  { value: "90", label: "90 days either side of today" },
  { value: "365", label: "12 months either side of today" },
  { value: "all", label: "All time" },
];
const axis = { fontSize: 11, fill: "var(--muted-foreground)" } as const;
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);

function Donut({ rows }: { rows: { name: string; value: number }[] }) {
  const total = rows.reduce((a, r) => a + r.value, 0);
  return (
    <div className="grid items-center gap-4 sm:grid-cols-[10rem_minmax(0,1fr)]">
      <div className="relative mx-auto size-40">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={rows} dataKey="value" nameKey="name" innerRadius={50} outerRadius={72} paddingAngle={2} stroke="none">
              {rows.map((r) => (
                <Cell key={r.name} fill={STATUS_COLOR[r.name] ?? COLORS.muted} />
              ))}
            </Pie>
            <Tooltip content={<ChartTooltip />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <p className="tabular text-xl font-semibold">{total}</p>
        </div>
      </div>
      <ul className="space-y-2">
        {rows.map((r) => (
          <li key={r.name} className="flex items-center gap-2 text-sm">
            <span className="size-2 rounded-full" style={{ background: STATUS_COLOR[r.name] ?? COLORS.muted }} />
            <span className="text-muted-foreground">{r.name}</span>
            <span className="tabular ml-auto font-semibold">{r.value}</span>
            <span className="tabular w-10 text-right text-xs text-muted-foreground">{pct(r.value, total)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ReportsPage() {
  const { data } = useStore();
  const { patientName, doctorName } = useLookups();
  const [range, setRange] = useState("all");
  const days = range === "all" ? null : Number(range);
  const label = RANGES.find((r) => r.value === range)?.label ?? "";

  const patients = inRange(data.patients, (p) => p.registeredAt, days);
  const sessions = inRange(data.sessions, (s) => s.date, days);
  const appts = inRange(data.appointments, (a) => a.date, days);
  const plans = inRange(data.plans, (p) => p.startDate, days);

  const byType = countBy(patients, (p) => p.cancerType).sort((a, b) => b.value - a.value);
  const planRows = countBy(plans, (p) => p.status, PLAN_STATUSES).filter((r) => r.value > 0);
  const sessionRows = countBy(sessions, (s) => s.status, SESSION_STATUSES);
  const apptRows = countBy(appts, (a) => a.status, APPOINTMENT_STATUSES).filter((r) => r.value > 0);
  const stock = data.medications.map((m) => ({ name: m.name, "Stock vs minimum (%)": Math.min(400, pct(m.quantity, m.minStock)), status: stockStatus(m) }));
  const completedSessions = sessions.filter((s) => s.status === "Completed").length;
  const closedSessions = sessions.filter((s) => s.status === "Completed" || s.status === "Cancelled").length;
  const stamp = todayStr();

  const exports: { label: string; file: string; rows: () => (string | number)[][] }[] = [
    {
      label: "Patients",
      file: "patients",
      rows: () => [["Patient ID", "Name", "Age", "Cancer type", "Stage", "Doctor", "Status", "Registered"], ...patients.map((p) => [p.id, p.name, p.age, p.cancerType, p.stage, doctorName(p.doctorId), p.status, p.registeredAt])],
    },
    {
      label: "Chemotherapy sessions",
      file: "chemotherapy-sessions",
      rows: () => [["Session ID", "Patient", "Doctor", "Session", "Date", "Time", "Location", "Status"], ...sessions.map((s) => [s.id, patientName(s.patientId), doctorName(s.doctorId), s.sessionNumber, s.date, s.time, s.location, s.status])],
    },
    {
      label: "Appointments",
      file: "appointments",
      rows: () => [["Appointment ID", "Patient", "Doctor", "Date", "Time", "Purpose", "Status"], ...appts.map((a) => [a.id, patientName(a.patientId), doctorName(a.doctorId), a.date, a.time, a.purpose, a.status])],
    },
    {
      label: "Medication stock",
      file: "medication-stock",
      rows: () => [["Code", "Name", "Category", "Quantity", "Minimum", "Unit", "Expiration", "Status"], ...data.medications.map((m) => [m.code, m.name, m.category, m.quantity, m.minStock, m.unit, m.expiration, stockStatus(m)])],
    },
  ];

  const exportSummary = () => {
    const lines = [
      "TRUEVIEW — ADMINISTRATIVE SUMMARY (DEMONSTRATION DATA)",
      `${data.org.hospital} · ${data.org.department}`,
      `Generated ${fmtDate(stamp)} · Range: ${label}`,
      "",
      `Registered patients: ${patients.length}`,
      ...byType.map((t) => `  ${t.name}: ${t.value}`),
      "",
      `Treatment plans: ${plans.length}`,
      ...planRows.map((t) => `  ${t.name}: ${t.value}`),
      "",
      `Chemotherapy sessions: ${sessions.length}`,
      ...sessionRows.map((t) => `  ${t.name}: ${t.value}`),
      "",
      `Appointments: ${appts.length}`,
      ...apptRows.map((t) => `  ${t.name}: ${t.value}`),
      "",
      "Medication stock:",
      ...data.medications.map((m) => `  ${m.name} (${m.code}): ${m.quantity} ${m.unit} — ${stockStatus(m)}`),
      "",
      "All records are fictional and for demonstration only.",
    ];
    downloadFile(`trueview-summary-${stamp}.txt`, lines.join("\n"), "text/plain;charset=utf-8");
    toast.success("Summary report exported", { description: `trueview-summary-${stamp}.txt` });
  };

  return (
    <div>
      <PageHeader title="Reports & Analytics" description="Operational analytics built from the demonstration dataset.">
        <Pick label="Date range" value={range} onChange={setRange} options={RANGES} className="w-64" />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline">
              <FileSpreadsheet /> Export CSV
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel className="text-xs text-muted-foreground">Download as CSV</DropdownMenuLabel>
            {exports.map((e) => (
              <DropdownMenuItem
                key={e.file}
                onSelect={() => {
                  const rows = e.rows();
                  downloadFile(`trueview-${e.file}-${stamp}.csv`, toCsv(rows));
                  toast.success(`${e.label} exported`, { description: `${rows.length - 1} rows · trueview-${e.file}-${stamp}.csv` });
                }}
              >
                <Download className="size-4" /> {e.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <Button onClick={exportSummary}>
          <FileText /> Export summary
        </Button>
      </PageHeader>

      <div className="mb-4 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <DemoTag>Fictional demonstration data</DemoTag>
        <span>Showing: {label}</span>
      </div>

      <div className="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Registered Patients" value={patients.length} icon={Users} hint="Registered in the selected range" />
        <StatCard label="Treatment Completion" value={`${pct(plans.filter((p) => p.status === "Completed").length, plans.length)}%`} icon={HeartPulse} tone="success" hint={`${plans.filter((p) => p.status === "Completed").length} of ${plans.length} plans completed`} />
        <StatCard label="Sessions Delivered" value={`${pct(completedSessions, closedSessions)}%`} icon={Syringe} hint={`${completedSessions} of ${closedSessions} closed sessions`} />
        <StatCard label="Appointments" value={appts.length} icon={CalendarCheck} tone="neutral" hint={`${appts.filter((a) => a.status === "Completed").length} completed · ${appts.filter((a) => a.status === "Cancelled").length} cancelled`} />
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Panel title="Monthly patient registrations" description="New patients registered per month, last 12 months">
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={registrationsByMonth(data.patients, 12)} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                <defs>
                  <linearGradient id="regFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={COLORS.primary} stopOpacity={0.25} />
                    <stop offset="100%" stopColor={COLORS.primary} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="var(--border)" vertical={false} />
                <XAxis dataKey="month" tick={axis} tickLine={false} axisLine={false} />
                <YAxis tick={axis} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip content={<ChartTooltip />} />
                <Area dataKey="New registrations" type="monotone" stroke={COLORS.primary} strokeWidth={2} fill="url(#regFill)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel title="Treatment activity trends" description="Estimated sessions delivered per month, from plan progress">
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={treatmentTrend(data.plans, 12)} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                <CartesianGrid stroke="var(--border)" vertical={false} />
                <XAxis dataKey="month" tick={axis} tickLine={false} axisLine={false} />
                <YAxis tick={axis} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip content={<ChartTooltip />} />
                <Line dataKey="Sessions delivered" type="monotone" stroke={COLORS.success} strokeWidth={2} dot={{ r: 2.5, fill: COLORS.success }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel title="Patient distribution by cancer type" description={`${patients.length} patients in range`}>
          {byType.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">No patients were registered in this range.</p>
          ) : (
            <ul className="space-y-3">
              {byType.map((t) => (
                <li key={t.name} className="grid grid-cols-[6.5rem_minmax(0,1fr)_2rem] items-center gap-3 text-sm">
                  <span className="truncate text-muted-foreground">{t.name}</span>
                  <span className="h-2 overflow-hidden rounded-full bg-muted">
                    <span className="block h-full rounded-full bg-primary" style={{ width: `${pct(t.value, byType[0]?.value ?? 1)}%` }} />
                  </span>
                  <span className="tabular text-right font-semibold">{t.value}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Treatment completion statistics" description="Treatment plans by status">
          {planRows.length === 0 ? <p className="py-10 text-center text-sm text-muted-foreground">No plans started in this range.</p> : <Donut rows={planRows} />}
        </Panel>

        <Panel title="Chemotherapy session statistics" description={`${sessions.length} sessions in range`}>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sessionRows} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                <CartesianGrid stroke="var(--border)" vertical={false} />
                <XAxis dataKey="name" tick={axis} tickLine={false} axisLine={false} />
                <YAxis tick={axis} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: "var(--muted)" }} />
                <Bar dataKey="value" name="Sessions" radius={[3, 3, 0, 0]} barSize={44}>
                  {sessionRows.map((r) => (
                    <Cell key={r.name} fill={STATUS_COLOR[r.name] ?? COLORS.muted} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel title="Appointment statistics" description={`${appts.length} appointments in range`}>
          {apptRows.length === 0 ? <p className="py-10 text-center text-sm text-muted-foreground">No appointments in this range.</p> : <Donut rows={apptRows} />}
        </Panel>

        <Panel
          title="Medication stock analysis"
          description="Available quantity as a percentage of minimum stock (100% = at minimum)"
          className="xl:col-span-2"
          action={<Legend items={["In Stock", "Low Stock", "Out of Stock"].map((s) => ({ label: s, color: STATUS_COLOR[s] ?? COLORS.muted }))} />}
        >
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stock} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid stroke="var(--border)" vertical={false} />
                <XAxis dataKey="name" tick={axis} tickLine={false} axisLine={false} interval={0} angle={-20} textAnchor="end" height={50} />
                <YAxis tick={axis} tickLine={false} axisLine={false} unit="%" />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: "var(--muted)" }} />
                <Bar dataKey="Stock vs minimum (%)" radius={[3, 3, 0, 0]} barSize={30}>
                  {stock.map((r) => (
                    <Cell key={r.name} fill={STATUS_COLOR[r.status] ?? COLORS.muted} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>
    </div>
  );
}
