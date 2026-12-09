import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Armchair, BedDouble, BedSingle, DoorOpen, Minus, MonitorCheck, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageHeader, StatCard } from "@/components/shared/ui";
import { useStore } from "@/data/store";
import type { Resource, ResourceType } from "@/data/types";
import { pageHead } from "@/lib/head";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/resources")({
  head: () => pageHead("Hospital Resources", "Live availability of chemotherapy rooms, beds, treatment chairs and medical equipment."),
  component: ResourcesPage,
});

const TYPES: { type: ResourceType; label: string }[] = [
  { type: "Chemotherapy Room", label: "Chemotherapy treatment rooms" },
  { type: "Bed", label: "Beds" },
  { type: "Treatment Chair", label: "Treatment chairs" },
  { type: "Equipment", label: "Medical equipment" },
];

function ResourcesPage() {
  const { data, mutate } = useStore();
  const [filter, setFilter] = useState<ResourceType | "all">("all");
  const sum = (t: ResourceType, f: (r: Resource) => number) => data.resources.filter((r) => r.type === t).reduce((a, r) => a + f(r), 0);
  const free = (r: Resource) => r.total - r.inUse;

  const change = (r: Resource, delta: 1 | -1) => {
    const inUse = r.inUse + delta;
    if (inUse < 0 || inUse > r.total) return;
    mutate((d) => ({ ...d, resources: d.resources.map((x) => (x.id === r.id ? { ...x, inUse } : x)) }), {
      text: delta > 0 ? `One unit allocated in ${r.name}` : `One unit released in ${r.name}`,
      kind: "resource",
    });
    toast.success(delta > 0 ? "Unit allocated" : "Unit released", { description: `${r.name} · ${r.total - inUse} of ${r.total} available` });
  };

  const groups = TYPES.filter((t) => filter === "all" || t.type === filter);

  return (
    <div>
      <PageHeader title="Hospital Resources" description="Allocate and release rooms, beds, chairs and equipment to simulate availability changes." />

      <div className="mb-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <StatCard label="Chemotherapy Rooms Free" value={sum("Chemotherapy Room", free)} hint={`of ${sum("Chemotherapy Room", (r) => r.total)} rooms`} icon={DoorOpen} active={filter === "Chemotherapy Room"} onClick={() => setFilter((f) => (f === "Chemotherapy Room" ? "all" : "Chemotherapy Room"))} />
        <StatCard label="Available Beds" value={sum("Bed", free)} hint={`of ${sum("Bed", (r) => r.total)} beds`} icon={BedSingle} tone="success" active={filter === "Bed"} onClick={() => setFilter((f) => (f === "Bed" ? "all" : "Bed"))} />
        <StatCard label="Occupied Beds" value={sum("Bed", (r) => r.inUse)} hint="Currently in use" icon={BedDouble} tone="warning" />
        <StatCard label="Treatment Chairs Free" value={sum("Treatment Chair", free)} hint={`of ${sum("Treatment Chair", (r) => r.total)} chairs`} icon={Armchair} active={filter === "Treatment Chair"} onClick={() => setFilter((f) => (f === "Treatment Chair" ? "all" : "Treatment Chair"))} />
        <StatCard label="Equipment Available" value={sum("Equipment", free)} hint={`of ${sum("Equipment", (r) => r.total)} devices`} icon={MonitorCheck} tone="neutral" active={filter === "Equipment"} onClick={() => setFilter((f) => (f === "Equipment" ? "all" : "Equipment"))} />
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5"><span className="size-3 rounded-sm bg-primary" /> In use</span>
        <span className="flex items-center gap-1.5"><span className="size-3 rounded-sm border border-success/50 bg-success/15" /> Available</span>
        {filter !== "all" ? (
          <Button variant="ghost" size="sm" className="h-7" onClick={() => setFilter("all")}>
            Show all resource types
          </Button>
        ) : null}
      </div>

      <div className="space-y-6">
        {groups.map((g) => (
          <section key={g.type}>
            <h2 className="mb-3 text-sm font-semibold">{g.label}</h2>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {data.resources.filter((r) => r.type === g.type).map((r) => {
                const pct = r.total ? Math.round((r.inUse / r.total) * 100) : 0;
                const level = free(r) === 0 ? "Full" : pct >= 75 ? "Limited" : "Available";
                return (
                  <article key={r.id} className="rounded-lg border bg-card p-5 shadow-card">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-semibold">{r.name}</h3>
                        <p className="text-xs text-muted-foreground">{r.location}</p>
                      </div>
                      <span
                        className={cn(
                          "rounded-md px-2 py-0.5 text-xs font-medium",
                          level === "Full" && "bg-destructive/10 text-destructive",
                          level === "Limited" && "bg-warning/15 text-warning-foreground",
                          level === "Available" && "bg-success/10 text-success",
                        )}
                      >
                        {level}
                      </span>
                    </div>
                    <div className="mt-4 flex items-end gap-2">
                      <p className="tabular text-3xl font-semibold leading-none" data-testid={`free-${r.id}`}>{free(r)}</p>
                      <p className="tabular pb-0.5 text-sm text-muted-foreground">available of {r.total}</p>
                    </div>
                    <div className="mt-4 flex flex-wrap gap-1" aria-label={`${r.inUse} in use, ${free(r)} available`} role="img">
                      {Array.from({ length: r.total }, (_, i) => (
                        <span key={i} className={cn("size-3.5 rounded-sm", i < r.inUse ? "bg-primary" : "border border-success/50 bg-success/15")} />
                      ))}
                    </div>
                    <div className="mt-5 grid grid-cols-2 gap-2 border-t pt-4">
                      <Button variant="outline" size="sm" disabled={r.inUse === 0} onClick={() => change(r, -1)} aria-label={`Release one unit in ${r.name}`}>
                        <Minus /> Release
                      </Button>
                      <Button size="sm" disabled={free(r) === 0} onClick={() => change(r, 1)} aria-label={`Allocate one unit in ${r.name}`}>
                        <Plus /> Allocate
                      </Button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
