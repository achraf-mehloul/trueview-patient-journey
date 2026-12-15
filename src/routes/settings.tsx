import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { RotateCcw, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { ConfirmDialog, Field, PageHeader, Panel } from "@/components/shared/ui";
import { useStore } from "@/data/store";
import type { Preferences } from "@/data/types";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/settings")({
  head: () => pageHead("Settings", "Manage your profile, hospital details, notification preferences and demonstration data."),
  component: SettingsPage,
});

const PREFS: { key: keyof Preferences; label: string; hint: string }[] = [
  { key: "stockAlerts", label: "Medication stock alerts", hint: "When a medication falls below its minimum stock." },
  { key: "sessionReminders", label: "Chemotherapy session reminders", hint: "Before scheduled chemotherapy sessions." },
  { key: "appointmentReminders", label: "Appointment reminders", hint: "Before upcoming appointments." },
  { key: "weeklyDigest", label: "Weekly summary", hint: "A weekly overview of department activity." },
];

function SettingsPage() {
  const { data, mutate, reset } = useStore();
  const [form, setForm] = useState({ ...data.user, ...data.org });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirmReset, setConfirmReset] = useState(false);

  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const save = (e: FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!form.name.trim()) next["name"] = "Name is required";
    if (!form.role.trim()) next["role"] = "Role is required";
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) next["email"] = "Enter a valid email address";
    if (!form.hospital.trim()) next["hospital"] = "Hospital name is required";
    setErrors(next);
    if (Object.keys(next).length) return;
    mutate(
      (d) => ({
        ...d,
        user: { name: form.name.trim(), role: form.role.trim(), email: form.email.trim() },
        org: { hospital: form.hospital.trim(), department: form.department.trim(), timezone: form.timezone.trim() },
      }),
      { text: "Profile and hospital settings updated", kind: "system" },
    );
    toast.success("Settings saved");
  };

  return (
    <div>
      <PageHeader title="Settings" description="Profile, hospital details and notification preferences for this demonstration." />

      <div className="grid gap-4 xl:grid-cols-2">
        <Panel title="Profile and hospital" description="Shown in the sidebar and on exported reports.">
          <form onSubmit={save} noValidate className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name" htmlFor="set-name" error={errors["name"]}>
              <Input id="set-name" value={form.name} onChange={set("name")} />
            </Field>
            <Field label="Role" htmlFor="set-role" error={errors["role"]}>
              <Input id="set-role" value={form.role} onChange={set("role")} />
            </Field>
            <Field label="Email" htmlFor="set-email" error={errors["email"]} className="sm:col-span-2">
              <Input id="set-email" type="email" value={form.email} onChange={set("email")} />
            </Field>
            <Field label="Hospital" htmlFor="set-hospital" error={errors["hospital"]}>
              <Input id="set-hospital" value={form.hospital} onChange={set("hospital")} />
            </Field>
            <Field label="Department" htmlFor="set-department">
              <Input id="set-department" value={form.department} onChange={set("department")} />
            </Field>
            <Field label="Time zone" htmlFor="set-timezone" className="sm:col-span-2">
              <Input id="set-timezone" value={form.timezone} onChange={set("timezone")} />
            </Field>
            <div className="sm:col-span-2">
              <Button type="submit">
                <Save /> Save changes
              </Button>
            </div>
          </form>
        </Panel>

        <div className="space-y-4">
          <Panel title="Notifications" description="Choose which alerts appear in the notification center.">
            <ul className="divide-y">
              {PREFS.map((p) => (
                <li key={p.key} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 py-3">
                  <div className="min-w-0">
                    <p id={`pref-${p.key}`} className="text-sm font-medium">
                      {p.label}
                    </p>
                    <p className="text-xs text-muted-foreground">{p.hint}</p>
                  </div>
                  <Switch
                    aria-labelledby={`pref-${p.key}`}
                    checked={data.prefs[p.key]}
                    onCheckedChange={(v) => {
                      mutate((d) => ({ ...d, prefs: { ...d.prefs, [p.key]: v } }));
                      toast.success(`${p.label} ${v ? "turned on" : "turned off"}`);
                    }}
                  />
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title="Demonstration data" description="All records are fictional and stored only in this browser.">
            <p className="mb-3 text-sm text-muted-foreground">Restore every patient, plan, session and setting to the original sample data.</p>
            <Button variant="outline" onClick={() => setConfirmReset(true)}>
              <RotateCcw /> Reset demonstration data
            </Button>
          </Panel>
        </div>
      </div>

      <ConfirmDialog
        open={confirmReset}
        onOpenChange={setConfirmReset}
        title="Reset demonstration data?"
        description="Every change you made in this browser will be replaced with the original sample data."
        confirmLabel="Reset data"
        onConfirm={() => {
          reset();
          setConfirmReset(false);
          toast.success("Demonstration data restored");
        }}
      />
    </div>
  );
}
