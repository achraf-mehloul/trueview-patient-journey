import { useEffect, useRef, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { MessageSquarePlus, Send, Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Pick } from "@/components/shared/inputs";
import { DemoTag, PageHeader } from "@/components/shared/ui";
import { byDateTime, fmtDate, fmtShort, fmtTime, relTime, todayStr, uid } from "@/data/helpers";
import { useStore } from "@/data/store";
import type { AppData, ChatMessage, Conversation, Patient } from "@/data/types";
import { pageHead } from "@/lib/head";
import { cn } from "@/lib/utils";
import { MedicalSummaryPanel } from "@/components/shared/MedicalSummaryPanel";

export const Route = createFileRoute("/assistant")({
  head: () => pageHead("AI Assistant", "Medical-team symptom summaries and follow-up drafts through AI Gateway, alongside the administrative demo assistant."),
  component: AssistantPage,
});

const PROMPTS = [
  "Summarize a patient's medical journey",
  "Show upcoming chemotherapy sessions",
  "Identify missing information in patient records",
  "Summarize recent patient activity",
  "Generate an administrative patient report",
];

const list = (items: string[], empty: string) => (items.length ? items.map((i) => `• ${i}`).join("\n") : empty);

/** Predefined demonstration replies built from the local demo data. Administrative content only. */
function buildReply(prompt: string, data: AppData, patient: Patient | null): string {
  const q = prompt.toLowerCase();
  const name = (id: string) => data.patients.find((p) => p.id === id)?.name ?? "Unknown patient";
  const doctor = (id: string) => data.doctors.find((d) => d.id === id)?.name ?? "Unassigned";
  const mine = <T extends { patientId: string | null }>(rows: T[]) => (patient ? rows.filter((r) => r.patientId === patient.id) : rows);

  if (/diagnos(e|is of)|prescri|dos(e|age)|protocol|should (i|we) (give|treat)/.test(q)) {
    return "I can't help with that. I only organize administrative information. Diagnosis, medication and chemotherapy decisions belong to the medical team.";
  }
  if (/chemo|session/.test(q)) {
    const rows = mine(data.sessions)
      .filter((s) => s.date >= todayStr() && s.status !== "Completed" && s.status !== "Cancelled")
      .sort(byDateTime)
      .slice(0, 6)
      .map((s) => `${fmtShort(s.date)} at ${fmtTime(s.time)} · ${name(s.patientId)} · session ${s.sessionNumber} · ${s.location}`);
    return `Upcoming chemotherapy sessions${patient ? ` for ${patient.name}` : ""}:\n${list(rows, "No upcoming sessions are scheduled.")}`;
  }
  if (/missing|incomplete/.test(q)) {
    const check = (p: Patient) => {
      const gaps = [
        !p.phone && "phone",
        !p.email && "email",
        !p.address && "address",
        !p.emergencyName && "emergency contact",
        !p.notes && "medical notes",
        p.documents.length === 0 && "documents",
      ].filter((g): g is string => !!g);
      return gaps.length ? `${p.name} (${p.id}): ${gaps.join(", ")}` : null;
    };
    const rows = (patient ? [patient] : data.patients).map(check).filter((r): r is string => !!r);
    return `Record completeness check:\n${list(rows, "No missing fields found in the checked records.")}`;
  }
  if (/activity|recent/.test(q)) {
    const rows = mine(data.activity)
      .slice(0, 6)
      .map((a) => `${a.text} (${relTime(a.at)})`);
    return `Recent activity${patient ? ` for ${patient.name}` : ""}:\n${list(rows, "No recent activity recorded.")}`;
  }
  if (!patient && /report/.test(q)) {
    const by = (s: string) => data.patients.filter((p) => p.status === s).length;
    return `Administrative report · ${fmtDate(todayStr())}\n${list(
      [
        `${data.patients.length} registered patients`,
        `${by("Active Treatment")} in active treatment, ${by("Follow-up Required")} requiring follow-up`,
        `${data.plans.length} treatment plans, ${data.sessions.length} chemotherapy sessions on record`,
        `${data.appointments.length} appointments on record`,
      ],
      "",
    )}\nSelect a patient above for an individual report.`;
  }
  if (/journey|summar|report|patient/.test(q)) {
    if (!patient) return "Choose a patient in the context selector above and I will summarize their journey.";
    const plans = data.plans.filter((p) => p.patientId === patient.id);
    const next = data.sessions.filter((s) => s.patientId === patient.id && s.date >= todayStr()).sort(byDateTime)[0];
    return `${patient.name} (${patient.id}) · ${patient.age} years\n${list(
      [
        `Registered ${fmtDate(patient.registeredAt)}, diagnosis recorded ${fmtDate(patient.diagnosisDate)}`,
        `Recorded diagnosis: ${patient.diagnosis} · ${patient.stage}`,
        `Assigned oncologist: ${doctor(patient.doctorId)}`,
        `Current status: ${patient.status}`,
        ...plans.map((p) => `Plan "${p.name}": ${p.completedSessions} of ${p.plannedSessions} sessions completed (${p.status})`),
        next ? `Next session: ${fmtShort(next.date)} at ${fmtTime(next.time)}` : "No upcoming session scheduled",
        `${patient.documents.length} documents and ${patient.sideEffects.length} reported side effects on file`,
      ],
      "",
    )}`;
  }
  return "I can summarize a patient's journey, list upcoming chemotherapy sessions, check records for missing information, recap recent activity or draft an administrative report. Try one of the suggested prompts.";
}

function AssistantPage() {
  const { data, mutate } = useStore();
  const [activeId, setActiveId] = useState<string | null>(data.conversations[0]?.id ?? null);
  const [patientId, setPatientId] = useState<string>(data.conversations[0]?.patientId ?? "none");
  const [text, setText] = useState("");
  const [thinking, setThinking] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const active = data.conversations.find((c) => c.id === activeId) ?? null;
  const patient = data.patients.find((p) => p.id === patientId) ?? null;
  const count = active?.messages.length ?? 0;

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "nearest" });
  }, [count, thinking]);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  const append = (id: string, msg: ChatMessage, fresh?: Conversation) =>
    mutate((d) => {
      const base = fresh && !d.conversations.some((c) => c.id === id) ? [fresh, ...d.conversations] : d.conversations;
      return {
        ...d,
        conversations: base.map((c) => (c.id === id ? { ...c, updatedAt: msg.at, messages: [...c.messages, msg] } : c)),
      };
    });

  const send = (raw: string) => {
    const content = raw.trim();
    if (!content || thinking) return;
    const at = new Date().toISOString();
    const id = active?.id ?? `C-${uid()}`;
    const fresh: Conversation | undefined = active
      ? undefined
      : { id, title: content.slice(0, 48), patientId: patient?.id ?? null, updatedAt: at, messages: [] };
    append(id, { id: `M-${uid()}`, role: "user", content, at }, fresh);
    setActiveId(id);
    setText("");
    setThinking(true);
    const reply = buildReply(content, data, patient);
    timer.current = setTimeout(() => {
      append(id, { id: `M-${uid()}`, role: "assistant", content: reply, at: new Date().toISOString() });
      setThinking(false);
    }, 700);
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    send(text);
  };

  const newChat = () => {
    setActiveId(null);
    setText("");
  };

  const remove = (id: string) => {
    mutate((d) => ({ ...d, conversations: d.conversations.filter((c) => c.id !== id) }));
    if (id === activeId) setActiveId(null);
  };

  return (
    <div>
      <PageHeader title="AI Assistant" description="Medical-team summaries and clinician-reviewed follow-up drafts. Demonstration data only.">
        <DemoTag>Demo records · AI Gateway summaries</DemoTag>
      </PageHeader>

      <MedicalSummaryPanel />

      <div className="grid gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="rounded-lg border bg-card p-3 shadow-card">
          <Button variant="outline" className="w-full" onClick={newChat}>
            <MessageSquarePlus /> New conversation
          </Button>
          <p className="mt-4 px-1 text-xs font-medium text-muted-foreground">Conversation history</p>
          {data.conversations.length === 0 ? (
            <p className="px-1 py-3 text-sm text-muted-foreground">No conversations yet.</p>
          ) : (
            <ul className="mt-2 space-y-1">
              {data.conversations.map((c) => (
                <li key={c.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveId(c.id);
                      setPatientId(c.patientId ?? "none");
                    }}
                    className={cn(
                      "min-w-0 rounded-md px-2 py-1.5 text-left text-sm hover:bg-accent",
                      c.id === activeId && "bg-accent text-accent-foreground",
                    )}
                  >
                    <span className="block truncate font-medium">{c.title}</span>
                    <span className="block text-xs text-muted-foreground">{relTime(c.updatedAt)}</span>
                  </button>
                  <Button variant="ghost" size="icon" className="size-7" aria-label={`Delete conversation ${c.title}`} onClick={() => remove(c.id)}>
                    <Trash2 />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </aside>

        <section className="flex min-h-[560px] flex-col rounded-lg border bg-card shadow-card">
          <header className="grid gap-2 border-b p-4 sm:grid-cols-[minmax(0,1fr)_240px] sm:items-center">
            <p className="min-w-0 truncate text-sm font-semibold">{active?.title ?? "New conversation"}</p>
            <Pick
              label="Patient context"
              value={patientId}
              onChange={setPatientId}
              options={[{ value: "none", label: "All patients" }, ...data.patients.map((p) => ({ value: p.id, label: `${p.name} · ${p.id}` }))]}
            />
          </header>

          <div className="flex-1 space-y-4 overflow-y-auto p-4" aria-live="polite">
            {!active ? (
              <div className="mx-auto max-w-xl py-8 text-center">
                <span className="mx-auto grid size-10 place-items-center rounded-lg bg-accent text-primary">
                  <Sparkles className="size-5" />
                </span>
                <h2 className="mt-3 text-base font-semibold">How can I help with your records?</h2>
                <p className="mt-1 text-sm text-muted-foreground">Pick a suggestion or type a question. Replies are built from the demonstration data.</p>
                <div className="mt-5 grid gap-2 sm:grid-cols-2">
                  {PROMPTS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      disabled={thinking}
                      onClick={() => send(p)}
                      className="rounded-md border px-3 py-2 text-left text-sm hover:border-primary/50 hover:bg-accent disabled:opacity-50"
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              active.messages.map((m) => (
                <div key={m.id} className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}>
                  <div
                    className={cn(
                      "max-w-[85%] rounded-lg px-3.5 py-2.5 text-sm whitespace-pre-line",
                      m.role === "user" ? "bg-primary text-primary-foreground" : "border bg-background",
                    )}
                  >
                    {m.role === "assistant" ? <p className="mb-1.5 text-xs font-medium text-primary">Simulated demonstration output</p> : null}
                    {m.content}
                  </div>
                </div>
              ))
            )}
            {thinking ? <p className="text-sm text-muted-foreground">Assistant is preparing a reply…</p> : null}
            <div ref={endRef} />
          </div>

          <form onSubmit={onSubmit} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 border-t p-4">
            <Input aria-label="Message the assistant" placeholder="Ask for a summary, schedule or record check" value={text} onChange={(e) => setText(e.target.value)} />
            <Button type="submit" disabled={!text.trim() || thinking}>
              <Send /> Send
            </Button>
          </form>
        </section>
      </div>
    </div>
  );
}
