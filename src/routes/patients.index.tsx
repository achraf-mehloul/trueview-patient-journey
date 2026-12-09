import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDownUp, ChevronLeft, ChevronRight, Eye, MoreHorizontal, Pencil, Plus, Search, Trash2, UserSearch, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PatientFormDialog } from "@/components/forms/PatientFormDialog";
import { Pick } from "@/components/shared/inputs";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { ConfirmDialog, EmptyState, PageHeader, PersonAvatar } from "@/components/shared/ui";
import { removePatient } from "@/data/actions";
import { fmtDate, lastVisit } from "@/data/helpers";
import { useLookups, useStore } from "@/data/store";
import { CANCER_TYPES, PATIENT_STATUSES, type Patient } from "@/data/types";
import { pageHead } from "@/lib/head";

type PatientSearch = {
  q?: string | undefined;
  type?: string | undefined;
  status?: string | undefined;
  doctor?: string | undefined;
  sort?: "oldest" | undefined;
  page?: number | undefined;
};

const PAGE_SIZE = 8;

export const Route = createFileRoute("/patients/")({
  validateSearch: (s: Record<string, unknown>): PatientSearch => {
    const out: PatientSearch = {};
    const str = (k: string) => {
      const v = s[k];
      return typeof v === "string" && v ? v : undefined;
    };
    const q = str("q");
    const type = str("type");
    const status = str("status");
    const doctor = str("doctor");
    const page = Number(s["page"]);
    if (q) out.q = q;
    if (type) out.type = type;
    if (status) out.status = status;
    if (doctor) out.doctor = doctor;
    if (s["sort"] === "oldest") out.sort = "oldest";
    if (Number.isInteger(page) && page > 1) out.page = page;
    return out;
  },
  head: () => pageHead("Patients", "Search, filter and manage patient records and open each patient's full journey."),
  component: PatientsPage,
});

function PatientsPage() {
  const { data, mutate } = useStore();
  const { doctorName } = useLookups();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Patient | null>(null);
  const [deleting, setDeleting] = useState<Patient | null>(null);

  const update = (patch: PatientSearch) =>
    void navigate({ to: ".", search: (prev) => ({ ...prev, page: undefined, ...patch }), replace: true });

  const q = (search.q ?? "").toLowerCase();
  const filtered = data.patients
    .filter(
      (p) =>
        (!q || `${p.name} ${p.id} ${p.cancerType}`.toLowerCase().includes(q)) &&
        (!search.type || p.cancerType === search.type) &&
        (!search.status || p.status === search.status) &&
        (!search.doctor || p.doctorId === search.doctor),
    )
    .sort((a, b) =>
      search.sort === "oldest" ? a.registeredAt.localeCompare(b.registeredAt) : b.registeredAt.localeCompare(a.registeredAt),
    );
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Math.min(search.page ?? 1, pages);
  const rows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const hasFilters = !!(search.q || search.type || search.status || search.doctor);

  const all = (label: string, opts: { value: string; label: string }[]) => [{ value: "all", label }, ...opts];
  const val = (v: string) => (v === "all" ? undefined : v);

  return (
    <div>
      <PageHeader title="Patients" description={`${data.patients.length} patients registered · fictional demonstration records`}>
        <Button
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
        >
          <Plus /> Add New Patient
        </Button>
      </PageHeader>

      <div className="rounded-lg border bg-card shadow-card">
        <div className="grid gap-3 border-b p-4 md:grid-cols-2 xl:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,1fr))_auto]">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              aria-label="Search patients"
              placeholder="Search by name, ID or cancer type"
              className="pl-9"
              value={search.q ?? ""}
              onChange={(e) => update({ q: e.target.value || undefined })}
            />
          </div>
          <Pick
            label="Filter by cancer type"
            value={search.type ?? "all"}
            onChange={(v) => update({ type: val(v) })}
            options={all("All cancer types", CANCER_TYPES.map((c) => ({ value: c, label: c })))}
          />
          <Pick
            label="Filter by treatment status"
            value={search.status ?? "all"}
            onChange={(v) => update({ status: val(v) })}
            options={all("All statuses", PATIENT_STATUSES.map((c) => ({ value: c, label: c })))}
          />
          <Pick
            label="Filter by assigned doctor"
            value={search.doctor ?? "all"}
            onChange={(v) => update({ doctor: val(v) })}
            options={all("All doctors", data.doctors.map((d) => ({ value: d.id, label: d.name })))}
          />
          <Button
            variant="outline"
            onClick={() => update({ sort: search.sort === "oldest" ? undefined : "oldest" })}
            aria-label="Sort by registration date"
          >
            <ArrowDownUp /> {search.sort === "oldest" ? "Oldest first" : "Newest first"}
          </Button>
        </div>

        {rows.length === 0 ? (
          <EmptyState icon={UserSearch} title="No patients match these filters" description="Try a different search term or clear the filters to see every patient.">
            <Button variant="outline" size="sm" onClick={() => void navigate({ to: ".", search: {}, replace: true })}>
              <X /> Clear filters
            </Button>
          </EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">Patient ID</TableHead>
                  <TableHead>Patient Name</TableHead>
                  <TableHead>Age</TableHead>
                  <TableHead>Cancer Type</TableHead>
                  <TableHead>Assigned Doctor</TableHead>
                  <TableHead>Treatment Status</TableHead>
                  <TableHead>Last Appointment</TableHead>
                  <TableHead className="pr-5 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="tabular pl-5 text-muted-foreground">{p.id}</TableCell>
                    <TableCell>
                      <Link to="/patients/$patientId" params={{ patientId: p.id }} className="flex items-center gap-2.5 font-medium hover:text-primary">
                        <PersonAvatar name={p.name} className="size-7 text-[11px]" />
                        <span className="whitespace-nowrap">{p.name}</span>
                      </Link>
                    </TableCell>
                    <TableCell className="tabular">{p.age}</TableCell>
                    <TableCell>{p.cancerType}</TableCell>
                    <TableCell className="whitespace-nowrap">{doctorName(p.doctorId)}</TableCell>
                    <TableCell>
                      <StatusBadge status={p.status} />
                    </TableCell>
                    <TableCell className="tabular whitespace-nowrap text-muted-foreground">
                      {fmtDate(lastVisit(p, data.appointments, data.sessions))}
                    </TableCell>
                    <TableCell className="pr-5 text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="size-8" aria-label={`Actions for ${p.name}`}>
                            <MoreHorizontal />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem asChild>
                            <Link to="/patients/$patientId" params={{ patientId: p.id }}>
                              <Eye className="size-4" /> View profile
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onSelect={() => {
                              setEditing(p);
                              setFormOpen(true);
                            }}
                          >
                            <Pencil className="size-4" /> Edit record
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem className="text-destructive focus:text-destructive" onSelect={() => setDeleting(p)}>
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

        <div className="flex flex-col gap-3 border-t px-5 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
          <p className="text-muted-foreground">
            Showing <span className="tabular font-medium text-foreground">{rows.length}</span> of{" "}
            <span className="tabular font-medium text-foreground">{filtered.length}</span> patient{filtered.length === 1 ? "" : "s"}
            {hasFilters ? " (filtered)" : ""}
          </p>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => update({ page: page - 1 })}>
              <ChevronLeft /> Previous
            </Button>
            <span className="tabular px-1 text-muted-foreground">
              Page {page} of {pages}
            </span>
            <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => update({ page: page + 1 })}>
              Next <ChevronRight />
            </Button>
          </div>
        </div>
      </div>

      <PatientFormDialog open={formOpen} onOpenChange={setFormOpen} patient={editing} />
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(v) => !v && setDeleting(null)}
        title={`Delete ${deleting?.name ?? "patient"}?`}
        description="This removes the demonstration record together with its treatment plans, sessions and appointments."
        confirmLabel="Delete patient"
        onConfirm={() => {
          if (!deleting) return;
          const { id, name } = deleting;
          mutate((d) => removePatient(d, id), { text: `Patient record for ${name} deleted`, kind: "patient" });
          toast.success(`${name} deleted`);
          setDeleting(null);
        }}
      />
    </div>
  );
}
