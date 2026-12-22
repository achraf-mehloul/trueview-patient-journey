import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Pick } from "./inputs";
import { Panel } from "./ui";
import { approveSummary, buildHandover, careOf, saveTask, sourceLabel, type FollowUpTask } from "@/data/care";
import { todayStr, uid } from "@/data/helpers";
import { useStore } from "@/data/store";
import type { SideEffect } from "@/data/types";
import type { MedicalSummary } from "@/lib/medical-summary";

export function CareWorkspace({ patientId, summary, source = "" }: { patientId: string; summary?: MedicalSummary | null; source?: string }) {
  const { data, mutate } = useStore();
  const patient = data.patients.find((p) => p.id === patientId);
  const [task, setTask] = useState({ title: "", owner: "", due: "", evidence: "" });
  const [error, setError] = useState("");
  const [symptom, setSymptom] = useState("");
  const [severity, setSeverity] = useState<SideEffect["severity"]>("Mild");
  const [date, setDate] = useState(todayStr());
  const [duration, setDuration] = useState("");
  const [change, setChange] = useState("غير محدد");
  const [reviewText, setReviewText] = useState<string | null>(null);
  const [reviewer, setReviewer] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [handover, setHandover] = useState<string | null>(null);
  if (!patient) return <p dir="rtl" className="mb-5 text-sm text-muted-foreground">اختر مريضًا تجريبيًا لعرض مهام المتابعة والسجل والاعتماد.</p>;
  const care = careOf(patient);
  const evidenceLines = [...new Set(source.split("\n").map((line) => line.trim()).filter(Boolean))];
  const addTask = (event: FormEvent) => {
    event.preventDefault();
    const entry: FollowUpTask = { ...task, id: uid(), status: "pending" };
    try {
      // Validate before entering the store updater, so errors can be shown by this form.
      saveTask(data, patientId, entry);
      mutate((current) => saveTask(current, patientId, entry));
      setTask({ title: "", owner: "", due: "", evidence: "" }); setError(""); setHandover(null);
      toast.success("حُفظت مهمة المتابعة محليًا");
    } catch (e) { setError(e instanceof Error ? e.message : "تعذّر حفظ المهمة."); }
  };
  const saveSymptom = (event: FormEvent) => {
    event.preventDefault();
    if (symptom.trim().length < 3 || !date || date > todayStr()) { setError("أدخل وصفًا من 3 أحرف وتاريخًا ليس في المستقبل."); return; }
    const entry: SideEffect = { id: uid(), symptom: symptom.trim(), severity, reportedAt: date, status: "Monitoring", source: "team", duration, change, note: "توثيق تجريبي للفريق؛ ليس تأكيدًا سريريًا مستقلًا." };
    mutate((current) => ({ ...current, patients: current.patients.map((p) => p.id !== patientId ? p : { ...p, sideEffects: [entry, ...p.sideEffects] }) }));
    setSymptom(""); setError(""); setHandover(null); toast.success("أُضيف العرض إلى سجل المريض");
  };
  const approve = () => {
    if (!summary) return;
    const entry = { id: uid(), text: (reviewText ?? summary.summary).trim(), reviewer: reviewer.trim(), at: new Date().toISOString(), missing: summary.missingInformation, source };
    try {
      approveSummary(data, patientId, entry, confirmed);
      mutate((current) => approveSummary(current, patientId, entry, confirmed));
      setConfirmed(false); setHandover(null); setError(""); toast.success("حُفظ الملخص المعتمد تجريبيًا في سجل المريض");
    } catch (e) { setError(e instanceof Error ? e.message : "تعذّر اعتماد الملخص."); }
  };
  const severityLabel = { Mild: "خفيفة", Moderate: "متوسطة", Severe: "شديدة" } as const;
  return <div dir="rtl" className="space-y-5" data-testid="care-workspace">
    <p className="rounded-xl border bg-accent/30 p-3 text-sm">متابعة {patient.name} · {patient.id} — حفظ تجريبي في هذا المتصفح فقط، دون حسابات أو مشاركة بين الأجهزة.</p>
    <div className="grid gap-5 lg:grid-cols-2">
      <Panel title="مهام المتابعة" description="لا تتحول أي أولوية إلى مهمة قبل مراجعتها وتحديد المسؤول والموعد.">
        <form onSubmit={addTask} className="space-y-3">
          {summary && <Pick label="اختيار أولوية للمراجعة" value="manual" options={[{ value: "manual", label: "مهمة يدوية أو اختر أولوية" }, ...summary.priorities.map((priority,index) => ({ value: String(index), label: `${index+1}. ${priority.action}` }))]} onChange={(v) => { const priority = summary.priorities[Number(v)]; if (priority) setTask({ title: priority.action, owner: priority.owner, due: "", evidence: "" }); }} />}
          <div><Label htmlFor="care-task-title">مهمة المتابعة</Label><Input id="care-task-title" maxLength={1000} value={task.title} onChange={(e) => setTask({ ...task, title: e.target.value })} /></div>
          <div className="grid gap-3 sm:grid-cols-2"><div><Label htmlFor="care-task-owner">مسؤول المتابعة</Label><Input id="care-task-owner" maxLength={200} value={task.owner} onChange={(e) => setTask({ ...task, owner: e.target.value })} /></div><div><Label htmlFor="care-task-due">موعد المتابعة</Label><Input id="care-task-due" type="date" value={task.due} onChange={(e) => setTask({ ...task, due: e.target.value })} /></div></div>
          {evidenceLines.length > 0 && <div className="space-y-2"><Label>دليل من النص المدخل — يختاره المراجع</Label><Pick label="دليل من النص المدخل" value={task.evidence || "none"} options={[{ value: "none", label: "لم يُحدد دليل — غير مؤكدة" }, ...evidenceLines.map((line) => ({ value: line, label: line }))]} onChange={(v) => setTask({ ...task, evidence: v === "none" ? "" : v })} /><p className="text-xs text-muted-foreground">اقتباس حرفي يختاره الإنسان، وليس استنتاجًا من النموذج أو إثباتًا سريريًا.</p></div>}
          <Button type="submit">حفظ مهمة المتابعة</Button>
        </form>
        <ul className="mt-4 space-y-3">{care.tasks.map((t) => <li key={t.id} className="rounded-xl border p-3"><p className="text-sm font-semibold">{t.title}</p><p className="mt-1 text-xs text-muted-foreground">{t.owner} · {t.due} · {t.status === "completed" ? "مكتملة" : "بانتظار المتابعة"}</p><p className="mt-2 text-xs">{t.evidence ? `دليل اختاره المراجع: «${t.evidence}»` : "لم يُربط دليل؛ يحتاج مراجعة بشرية."}</p><Button className="mt-2" variant="outline" size="sm" onClick={() => { mutate((current) => saveTask(current, patientId, { ...t, status: t.status === "pending" ? "completed" : "pending" })); setHandover(null); }}>{t.status === "pending" ? "تحديد كمكتملة" : "إعادة فتح المهمة"}</Button></li>)}</ul>
        {care.tasks.length === 0 && <p className="mt-4 text-sm text-muted-foreground">لا توجد مهام لهذا المريض.</p>}
      </Panel>
      <Panel title="سجل تطور الأعراض" description="قراءات زمنية بحسب المصدر؛ المقارنة ليست تقييمًا آليًا للمخاطر.">
        <form onSubmit={saveSymptom} className="space-y-3">
          <div><Label htmlFor="care-symptom">العرض الموثق</Label><Input id="care-symptom" maxLength={500} value={symptom} onChange={(e) => setSymptom(e.target.value)} /></div>
          <div className="grid gap-3 sm:grid-cols-2"><div><Label htmlFor="care-symptom-date">تاريخ توثيق العرض</Label><Input id="care-symptom-date" type="date" max={todayStr()} value={date} onChange={(e) => setDate(e.target.value)} /></div><Pick label="شدة العرض الموثق" value={severity} options={[{ value: "Mild", label: "خفيفة" }, { value: "Moderate", label: "متوسطة" }, { value: "Severe", label: "شديدة" }]} onChange={(v) => { if (v === "Mild" || v === "Moderate" || v === "Severe") setSeverity(v); }} /></div>
          <div className="grid gap-3 sm:grid-cols-2"><Input aria-label="مدة العرض الموثق" placeholder="المدة، مثل يومين" maxLength={100} value={duration} onChange={(e) => setDuration(e.target.value)} /><Pick label="تغير العرض الموثق" value={change} options={["غير محدد", "يتحسن", "ثابت", "يتفاقم"]} onChange={setChange} /></div>
          <Button type="submit" variant="outline">توثيق عرض من الفريق</Button>
        </form>
        <ol className="mt-4 max-h-96 space-y-3 overflow-y-auto">{[...patient.sideEffects].sort((a,b) => b.reportedAt.localeCompare(a.reportedAt)).map((effect) => <li key={effect.id} className="rounded-xl border p-3"><p className="text-sm font-medium">{effect.symptom} · {severityLabel[effect.severity]}</p><p className="mt-1 text-xs text-muted-foreground">{effect.reportedAt} · {sourceLabel(effect)}</p><p className="mt-1 text-xs">المدة: {effect.duration || "غير مسجلة"} · التغير: {effect.change || "غير مسجل"}</p></li>)}</ol>
        {patient.sideEffects.length === 0 && <p className="mt-4 text-sm text-muted-foreground">لا توجد أعراض مسجلة.</p>}
      </Panel>
    </div>
    <Panel title="اعتماد الملخص وتسليم المتابعة" description="اعتماد تجريبي يقرّه المستخدم؛ لا نتحقق من هوية الطبيب أو صلاحياته.">
      {summary && <div className="mb-5 space-y-3"><Label htmlFor="review-summary">مسودة قابلة للتعديل قبل الاعتماد</Label><Textarea id="review-summary" rows={5} maxLength={4000} value={reviewText ?? summary.summary} onChange={(e) => { setReviewText(e.target.value); setConfirmed(false); }} /><Label htmlFor="summary-reviewer">اسم الطبيب المراجع (تجريبي)</Label><Input id="summary-reviewer" maxLength={200} value={reviewer} onChange={(e) => { setReviewer(e.target.value); setConfirmed(false); }} /><div className="flex items-center gap-2"><Checkbox id="clinician-review-confirm" checked={confirmed} onCheckedChange={(v) => setConfirmed(v === true)} /><Label htmlFor="clinician-review-confirm">راجعت النص والمعلومات الناقصة وأعتمد هذه النسخة التجريبية</Label></div><Button onClick={approve}>اعتماد وحفظ الملخص</Button></div>}
      <ul className="mb-4 space-y-3">{care.summaries.map((s) => <li key={s.id} className="rounded-xl border p-4"><p className="text-xs font-medium text-primary">معتمد تجريبيًا · {s.reviewer} · {s.at.slice(0,10)}</p><p className="mt-2 text-sm whitespace-pre-wrap">{s.text}</p><p className="mt-2 text-xs text-muted-foreground">نواقص للمراجعة: {s.missing.join("؛ ") || "لم يحدد النموذج؛ لا يعني اكتمال التقييم"}</p></li>)}</ul>
      {!care.summaries.length && <p className="mb-4 text-sm text-muted-foreground">لا يوجد ملخص معتمد. أنشئ مسودة من المساعد ثم راجعها.</p>}
      <Button variant="outline" onClick={() => setHandover(buildHandover(patient))}>إعداد ملخص التسليم المحلي</Button>
      {handover && <Textarea aria-label="ملخص تسليم الفريق" className="mt-4" rows={12} readOnly value={handover} />}
    </Panel>
    {error && <p role="alert" className="rounded-xl border border-destructive/30 p-3 text-sm text-destructive">{error}</p>}
  </div>;
}