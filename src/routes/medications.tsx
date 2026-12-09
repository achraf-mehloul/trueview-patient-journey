import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Boxes, MoreHorizontal, PackageCheck, PackageMinus, PackagePlus, PackageSearch, PackageX, Pencil, Plus, Search, Trash2, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DateField, Pick } from "@/components/shared/inputs";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { ConfirmDialog, EmptyState, Field, PageHeader, StatCard } from "@/components/shared/ui";
import { fmtDate, offsetDate, stockStatus, uid } from "@/data/helpers";
import { useStore } from "@/data/store";
import type { Medication } from "@/data/types";
import { pageHead } from "@/lib/head";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/medications")({
  head: () => pageHead("Medications", "Medication inventory with stock levels, low-stock alerts and expiry dates."),
  component: MedicationsPage,
});

const STATUSES = ["In Stock", "Low Stock", "Out of Stock"] as const;

function MedicationsPage() {
  const { data, mutate, notify } = useStore();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [form, setForm] = useState<{ open: boolean; med: Medication | null }>({ open: false, med: null });
  const [stock, setStock] = useState<Medication | null>(null);
  const [deleting, setDeleting] = useState<Medication | null>(null);

  const count = (s: string) => data.medications.filter((m) => stockStatus(m) === s).length;
  const alerts = data.medications.filter((m) => stockStatus(m) !== "In Stock");
  const rows = data.medications.filter(
    (m) =>
      (status === "all" || stockStatus(m) === status) &&
      (!q || `${m.name} ${m.code} ${m.category}`.toLowerCase().includes(q.toLowerCase())),
  );
  const soon = offsetDate(60);
  const toggle = (s: string) => setStatus((c) => (c === s ? "all" : s));

  return (
    <div>
      <PageHeader title="Medications" description="Inventory tracking only — no prescriptions or dosage information.">
        <Button onClick={() => setForm({ open: true, med: null })}>
          <Plus /> Add medication
        </Button>
      </PageHeader>

      <div className="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Medications" value={data.medications.length} icon={Boxes} hint="Items in inventory" active={status === "all"} onClick={() => setStatus("all")} />
        <StatCard label="Available Stock" value={count("In Stock")} icon={PackageCheck} tone="success" hint="Above minimum level" active={status === "In Stock"} onClick={() => toggle("In Stock")} />
        <StatCard label="Low Stock" value={count("Low Stock")} icon={PackageMinus} tone="warning" hint="At or below minimum" active={status === "Low Stock"} onClick={() => toggle("Low Stock")} />
        <StatCard label="Out of Stock" value={count("Out of Stock")} icon={PackageX} tone="danger" hint="No units remaining" active={status === "Out of Stock"} onClick={() => toggle("Out of Stock")} />
      </div>

      {alerts.length > 0 ? (
        <div className="mb-4 rounded-lg border border-warning/40 bg-warning/10 p-4" role="alert">
          <div className="flex items-center gap-2 text-sm font-semibold text-warning-foreground">
            <TriangleAlert className="size-4" /> {alerts.length} medication{alerts.length === 1 ? "" : "s"} need restocking
          </div>
          <ul className="mt-3 flex flex-wrap gap-2">
            {alerts.map((m) => (
              <li key={m.id}>
                <button
                  type="button"
                  onClick={() => setStock(m)}
                  className="inline-flex items-center gap-2 rounded-md border bg-card px-2.5 py-1.5 text-xs font-medium hover:border-primary/50"
                >
                  <span className={cn("size-1.5 rounded-full", m.quantity <= 0 ? "bg-destructive" : "bg-warning")} />
                  {m.name}
                  <span className="tabular text-muted-foreground">
                    {m.quantity}/{m.minStock}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="rounded-lg border bg-card shadow-card">
        <div className="grid gap-3 border-b p-4 sm:grid-cols-[minmax(0,1fr)_14rem]">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input aria-label="Search medications" placeholder="Search by name, code or category" className="pl-9" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <Pick label="Filter by stock status" value={status} onChange={setStatus} options={[{ value: "all", label: "All stock statuses" }, ...STATUSES.map((s) => ({ value: s, label: s }))]} />
        </div>
        {rows.length === 0 ? (
          <EmptyState icon={PackageSearch} title="No medications found" description="Try another search term or stock filter.">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setQ("");
                setStatus("all");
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
                  <TableHead className="pl-5">Medication Name</TableHead>
                  <TableHead>Medication Code</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead className="text-right">Available Quantity</TableHead>
                  <TableHead className="text-right">Minimum Stock</TableHead>
                  <TableHead>Expiration Date</TableHead>
                  <TableHead>Stock Status</TableHead>
                  <TableHead className="pr-5 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((m) => (
                  <TableRow key={m.id}>
                    <TableCell className="pl-5 font-medium whitespace-nowrap">{m.name}</TableCell>
                    <TableCell className="tabular text-muted-foreground">{m.code}</TableCell>
                    <TableCell className="whitespace-nowrap">{m.category}</TableCell>
                    <TableCell className="tabular text-right whitespace-nowrap">
                      <span className="font-semibold">{m.quantity}</span> <span className="text-muted-foreground">{m.unit}</span>
                    </TableCell>
                    <TableCell className="tabular text-right">{m.minStock}</TableCell>
                    <TableCell className="tabular whitespace-nowrap">
                      {fmtDate(m.expiration)}
                      {m.expiration <= soon ? <span className="ml-2 rounded bg-warning/15 px-1.5 py-0.5 text-[11px] font-medium text-warning-foreground">Expires soon</span> : null}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={stockStatus(m)} />
                    </TableCell>
                    <TableCell className="pr-5">
                      <div className="flex justify-end gap-1">
                        <Button variant="outline" size="sm" onClick={() => setStock(m)}>
                          <PackagePlus /> Update stock
                        </Button>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="size-8" aria-label={`More actions for ${m.name}`}>
                              <MoreHorizontal />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onSelect={() => setForm({ open: true, med: m })}>
                              <Pencil className="size-4" /> Edit medication
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem className="text-destructive focus:text-destructive" onSelect={() => setDeleting(m)}>
                              <Trash2 className="size-4" /> Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      <Dialog open={form.open} onOpenChange={(v) => setForm((f) => ({ ...f, open: v }))}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{form.med ? "Edit medication" : "Add medication"}</DialogTitle>
            <DialogDescription>Inventory details only.</DialogDescription>
          </DialogHeader>
          {form.open ? <MedForm med={form.med} onDone={() => setForm((f) => ({ ...f, open: false }))} /> : null}
        </DialogContent>
      </Dialog>

      <Dialog open={!!stock} onOpenChange={(v) => !v && setStock(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Update stock · {stock?.name}</DialogTitle>
            <DialogDescription>
              Currently {stock?.quantity} {stock?.unit} · minimum {stock?.minStock}
            </DialogDescription>
          </DialogHeader>
          {stock ? (
            <StockForm
              med={stock}
              onDone={(next) => {
                if (next !== null) {
                  const before = stockStatus(stock);
                  const after = stockStatus({ quantity: next, minStock: stock.minStock });
                  mutate((d) => ({ ...d, medications: d.medications.map((m) => (m.id === stock.id ? { ...m, quantity: next } : m)) }), {
                    text: `Stock count updated for ${stock.name} (${stock.code}) to ${next} ${stock.unit}`,
                    kind: "medication",
                  });
                  if (after !== before && after !== "In Stock") {
                    notify({ title: `${stock.name} is ${after === "Low Stock" ? "running low" : "out of stock"}`, body: `${stock.code} now has ${next} ${stock.unit} (minimum ${stock.minStock}).`, kind: "alert" });
                  }
                  toast.success(`${stock.name} stock updated`, { description: `${next} ${stock.unit} · ${after}` });
                }
                setStock(null);
              }}
            />
          ) : null}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(v) => !v && setDeleting(null)}
        title={`Delete ${deleting?.name ?? "medication"}?`}
        description="The item is removed from the demonstration inventory."
        confirmLabel="Delete medication"
        onConfirm={() => {
          if (!deleting) return;
          const t = deleting;
          mutate((d) => ({ ...d, medications: d.medications.filter((m) => m.id !== t.id) }), { text: `${t.name} (${t.code}) removed from inventory`, kind: "medication" });
          toast.success(`${t.name} deleted`);
          setDeleting(null);
        }}
      />
    </div>
  );
}

function StockForm({ med, onDone }: { med: Medication; onDone: (next: number | null) => void }) {
  const [mode, setMode] = useState("add");
  const [amount, setAmount] = useState("");
  const [error, setError] = useState("");
  const n = Number(amount);
  const valid = amount !== "" && Number.isInteger(n) && n >= 0;
  const next = !valid ? med.quantity : mode === "add" ? med.quantity + n : mode === "remove" ? med.quantity - n : n;

  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!valid) return setError("Enter a whole number of 0 or more.");
        if (next < 0) return setError(`Only ${med.quantity} ${med.unit} are available.`);
        onDone(next);
      }}
    >
      <div className="grid grid-cols-2 gap-4">
        <Field label="Change">
          <Pick label="Stock change type" value={mode} onChange={setMode} options={[{ value: "add", label: "Receive stock" }, { value: "remove", label: "Use stock" }, { value: "set", label: "Set exact count" }]} />
        </Field>
        <Field label="Quantity" htmlFor="st-amount" error={error || undefined}>
          <Input id="st-amount" inputMode="numeric" autoFocus value={amount} onChange={(e) => { setAmount(e.target.value); setError(""); }} />
        </Field>
      </div>
      <div className="flex items-center justify-between rounded-md bg-muted/60 px-3 py-2.5 text-sm">
        <span className="text-muted-foreground">New quantity</span>
        <span className="flex items-center gap-2">
          <span className="tabular font-semibold">{Math.max(0, next)} {med.unit}</span>
          <StatusBadge status={stockStatus({ quantity: Math.max(0, next), minStock: med.minStock })} />
        </span>
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={() => onDone(null)}>
          Cancel
        </Button>
        <Button type="submit">Save stock</Button>
      </DialogFooter>
    </form>
  );
}

function MedForm({ med, onDone }: { med: Medication | null; onDone: () => void }) {
  const { data, mutate } = useStore();
  const [f, setF] = useState({
    name: med?.name ?? "",
    code: med?.code ?? "",
    category: med?.category ?? "",
    quantity: med ? String(med.quantity) : "",
    minStock: med ? String(med.minStock) : "",
    unit: med?.unit ?? "vials",
    expiration: med?.expiration ?? offsetDate(365),
  });
  const [err, setErr] = useState<Partial<Record<"name" | "code" | "category" | "quantity" | "minStock", string>>>({});
  const set = (k: keyof typeof f, v: string) => setF((p) => ({ ...p, [k]: v }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const er: typeof err = {};
    const qty = Number(f.quantity);
    const min = Number(f.minStock);
    const code = f.code.trim().toUpperCase();
    if (f.name.trim().length < 2) er.name = "Enter the medication name.";
    if (code.length < 3) er.code = "Enter a medication code.";
    else if (data.medications.some((m) => m.code === code && m.id !== med?.id)) er.code = "This code is already in use.";
    if (f.category.trim().length < 2) er.category = "Enter a category.";
    if (f.quantity === "" || !Number.isInteger(qty) || qty < 0) er.quantity = "Enter 0 or more.";
    if (f.minStock === "" || !Number.isInteger(min) || min < 0) er.minStock = "Enter 0 or more.";
    setErr(er);
    if (Object.keys(er).length) return;
    const record: Medication = { id: med?.id ?? `M-${uid()}`, name: f.name.trim(), code, category: f.category.trim(), quantity: qty, minStock: min, unit: f.unit, expiration: f.expiration };
    mutate(
      (d) => ({ ...d, medications: med ? d.medications.map((m) => (m.id === med.id ? record : m)) : [...d.medications, record] }),
      { text: med ? `${record.name} (${record.code}) details updated` : `${record.name} (${record.code}) added to inventory`, kind: "medication" },
    );
    toast.success(med ? "Medication updated" : `${record.name} added`);
    onDone();
  };

  return (
    <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
      <Field label="Medication name" htmlFor="m-name" error={err.name}>
        <Input id="m-name" value={f.name} onChange={(e) => set("name", e.target.value)} />
      </Field>
      <Field label="Medication code" htmlFor="m-code" error={err.code}>
        <Input id="m-code" placeholder="MED-0000" value={f.code} onChange={(e) => set("code", e.target.value)} />
      </Field>
      <Field label="Category" htmlFor="m-cat" error={err.category}>
        <Input id="m-cat" value={f.category} onChange={(e) => set("category", e.target.value)} />
      </Field>
      <Field label="Unit">
        <Pick label="Unit" value={f.unit} onChange={(v) => set("unit", v)} options={["vials", "tablets", "syringes", "ampoules", "bags", "boxes"]} />
      </Field>
      <Field label="Available quantity" htmlFor="m-qty" error={err.quantity}>
        <Input id="m-qty" inputMode="numeric" value={f.quantity} onChange={(e) => set("quantity", e.target.value)} />
      </Field>
      <Field label="Minimum stock" htmlFor="m-min" error={err.minStock}>
        <Input id="m-min" inputMode="numeric" value={f.minStock} onChange={(e) => set("minStock", e.target.value)} />
      </Field>
      <Field label="Expiration date" className="sm:col-span-2">
        <DateField label="Expiration date" value={f.expiration} onChange={(v) => set("expiration", v)} />
      </Field>
      <DialogFooter className="sm:col-span-2">
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit">{med ? "Save changes" : "Add medication"}</Button>
      </DialogFooter>
    </form>
  );
}
