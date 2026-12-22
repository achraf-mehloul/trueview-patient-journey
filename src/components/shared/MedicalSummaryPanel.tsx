import { useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { ClipboardList, LoaderCircle, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Panel } from "@/components/shared/ui";
import { medicalSummaryInput, type MedicalSummary } from "@/lib/medical-summary";
import { generateMedicalSummary } from "@/lib/medical-summary.functions";
import { Input } from "@/components/ui/input";
import { Pick } from "@/components/shared/inputs";
import { generationFingerprint, structuredNotes } from "@/data/care";
import { useStore } from "@/data/store";
import { CareWorkspace } from "./CareWorkspace";

const urgencyLabels = { urgent: "تقييم عاجل", soon: "متابعة قريبة", routine: "متابعة روتينية" } as const;

export function MedicalSummaryPanel() {
  const { data } = useStore();
  const [patientId, setPatientId] = useState("");
  const [symptoms, setSymptoms] = useState("");
  const [notes, setNotes] = useState("");
  const [consent, setConsent] = useState(false);
  const [summary, setSummary] = useState<MedicalSummary | null>(null);
  const [error, setError] = useState("");
  const [duration, setDuration] = useState("");
  const [severity, setSeverity] = useState("غير محددة");
  const [change, setChange] = useState("غير محدد");
  const [lastAttempt, setLastAttempt] = useState("");
  const [repeatConfirmed, setRepeatConfirmed] = useState(false);
  const preparedNotes = structuredNotes(notes, duration, severity, change);
  const fingerprint = generationFingerprint(symptoms, preparedNotes);
  const repeated = lastAttempt === fingerprint;
  const callSummary = useServerFn(generateMedicalSummary);
  const mutation = useMutation({ mutationFn: callSummary, retry: false });
  const update = (field: "symptoms" | "notes", value: string) => {
    if (field === "symptoms") setSymptoms(value); else setNotes(value);
    setSummary(null);
    setError("");
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (mutation.isPending) return;
    const parsed = medicalSummaryInput.safeParse({ symptoms, notes: preparedNotes, demoConsent: consent });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "راجع البيانات المدخلة."); return; }
    if (repeated && !repeatConfirmed) { setError("هذا النص أُرسل سابقًا. أكد إعادة التوليد؛ قد تستهلك رصيدًا إضافيًا."); return; }
    setSummary(null);
    setError("");
    setLastAttempt(fingerprint);
    setRepeatConfirmed(false);
    try {
      const result = await mutation.mutateAsync({ data: parsed.data });
      if (result.ok) setSummary(result.summary); else setError(result.error);
    } catch {
      setError("تعذّر الاتصال بالخدمة. احتفظنا بإدخالك؛ قد يكون الطلب بدأ، ولا نعيده تلقائيًا.");
    }
  };

  return <div dir="rtl" className="mb-6">
    <Panel title="ملخص الأعراض وأولويات المتابعة" description="أداة للفريق الطبي · توليد فعلي باستخدام AI Gateway، منفصل عن المحادثة التجريبية أدناه.">
      <p className="mb-4 rounded-xl border border-warning/30 bg-warning/10 p-3 text-sm">عند ألم الصدر أو صعوبة التنفس الشديدة أو فقدان الوعي، اطلب التقييم الطبي الطارئ فورًا ولا تنتظر الملخص. المخرجات مسودة للمراجعة، وليست تشخيصًا أو وصفة أو بديلًا عن حكم الطبيب.</p>
      <div className="grid gap-6 xl:grid-cols-2">
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2"><Label htmlFor="team-symptoms">أعراض المريض</Label><Textarea id="team-symptoms" value={symptoms} disabled={mutation.isPending} maxLength={4000} rows={4} placeholder="صف الأعراض ومدتها وشدتها وتغيرها ببيانات تجريبية فقط…" onChange={(e) => update("symptoms", e.target.value)} /><p className="text-xs text-muted-foreground">{symptoms.length} / 4000</p></div>
          <fieldset disabled={mutation.isPending} className="grid gap-3 sm:grid-cols-3"><legend className="mb-2 text-sm font-medium">تفاصيل العرض المبلغ عنها</legend><div className="space-y-2"><Label htmlFor="symptom-duration">مدة العرض</Label><Input id="symptom-duration" maxLength={100} placeholder="مثل: يومان" value={duration} onChange={(e) => { setDuration(e.target.value); setSummary(null); setRepeatConfirmed(false); }} /></div><div className="space-y-2"><Label>شدة العرض</Label><Pick label="شدة العرض" value={severity} options={["غير محددة", "خفيفة", "متوسطة", "شديدة"]} onChange={(value) => { setSeverity(value); setSummary(null); setRepeatConfirmed(false); }} /></div><div className="space-y-2"><Label>تغير العرض</Label><Pick label="تغير العرض" value={change} options={["غير محدد", "يتحسن", "ثابت", "يتفاقم"]} onChange={(value) => { setChange(value); setSummary(null); setRepeatConfirmed(false); }} /></div></fieldset>
          <div className="space-y-2"><Label htmlFor="team-notes">ملاحظات الفريق الطبي</Label><Textarea id="team-notes" value={notes} disabled={mutation.isPending} maxLength={4000} rows={4} placeholder="ملاحظات أو قياسات موثقة أو أسئلة تحتاج إلى متابعة (اختياري)…" onChange={(e) => update("notes", e.target.value)} /></div>
          <p className="text-xs text-muted-foreground">سيُرسل النص المدخل فقط إلى AI Gateway. لا تُدخل أسماء أو بيانات تعريف أو معلومات مرضى حقيقية. لا تُحفظ هذه المسودة في ملف المريض وتُمسح عند مغادرة الصفحة. كل توليد يستخدم رصيد الذكاء الاصطناعي.</p>
          <div className="flex items-start gap-2"><Checkbox id="demo-summary-consent" checked={consent} disabled={mutation.isPending} onCheckedChange={(v) => setConsent(v === true)} /><Label htmlFor="demo-summary-consent" className="text-sm leading-5">أؤكد أن النص تجريبي وغير معرّف، وأوافق على إرساله إلى AI Gateway.</Label></div>
          <Button type="submit" disabled={mutation.isPending}><span>{mutation.isPending ? <LoaderCircle className="size-4 animate-spin" /> : <Sparkles className="size-4" />}</span>{mutation.isPending ? "جارٍ إنشاء الملخص…" : "إنشاء الملخص وأولويات المتابعة"}</Button>
          {repeated && <div className="rounded-xl border border-warning/30 p-3 text-sm"><p>سبق إرسال النص نفسه في هذه الصفحة، حتى لو لم تظهر نتيجة. لا يُعاد الطلب تلقائيًا.</p><div className="mt-2 flex items-start gap-2"><Checkbox id="repeat-generation" checked={repeatConfirmed} disabled={mutation.isPending} onCheckedChange={(v) => setRepeatConfirmed(v === true)} /><Label htmlFor="repeat-generation">أوافق على إعادة التوليد واستهلاك رصيد إضافي محتمل</Label></div></div>}
          {mutation.isPending && <p role="status" className="text-sm text-muted-foreground">يحلل النموذج المدخلات. قد يستغرق ذلك بعض الوقت؛ لا تعِد الإرسال.</p>}
          {error && <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{error}</p>}
        </form>
        <div aria-live="polite" aria-busy={mutation.isPending} className="min-w-0">
          {summary ? <div className="space-y-4" data-testid="medical-summary-result">
            <div className="rounded-xl border bg-accent/50 p-4"><h3 className="mb-2 font-semibold">الملخص الواضح</h3><p className="text-sm leading-7 whitespace-pre-wrap">{summary.summary}</p></div>
            <h3 className="font-semibold">أولويات المتابعة المقترحة — تحتاج اعتماد الطبيب</h3>
            {summary.priorities.length === 0 && <p className="text-sm text-muted-foreground">لم يقترح النموذج أولويات؛ راجع المعلومات الناقصة مع الطبيب.</p>}
            <ol className="space-y-3">{summary.priorities.map((priority, index) => <li key={index} className="rounded-xl border bg-card/60 p-4"><span className="rounded-full bg-accent px-2 py-1 text-xs font-medium text-primary">{urgencyLabels[priority.urgency]}</span><p className="mt-2 text-sm font-semibold">{index + 1}. {priority.action}</p><p className="mt-1 text-sm text-muted-foreground">{priority.reason}</p><p className="mt-2 text-xs">المسؤول: {priority.owner} · التوقيت المقترح: {priority.timing}</p></li>)}</ol>
            <div><h3 className="mb-2 text-sm font-semibold">معلومات تحتاج إلى استكمال</h3>{summary.missingInformation.length ? <ul className="list-inside list-disc space-y-1 text-sm text-muted-foreground">{summary.missingInformation.map((item, index) => <li key={index}>{item}</li>)}</ul> : <p className="text-sm text-muted-foreground">لم يحدد النموذج نواقص إضافية؛ هذا لا يؤكد اكتمال التقييم الطبي.</p>}</div>
            <p className="text-xs text-muted-foreground">مولّد بالذكاء الاصطناعي · قد يخطئ أو يفوّت معلومات مهمة. تحقق من المصدر واعتمد المتابعة مع الطبيب.</p>
          </div> : <div className="grid min-h-72 place-content-center rounded-2xl border border-dashed bg-accent/20 p-6 text-center"><ClipboardList className="mx-auto mb-3 size-8 text-primary" /><h3 className="font-medium">من الملاحظات إلى متابعة واضحة</h3><p className="mt-2 max-w-sm text-sm text-muted-foreground">أدخل الأعراض والملاحظات لتظهر هنا مسودة ملخص، وأولويات محددة بالمسؤول والتوقيت، والمعلومات الناقصة.</p></div>}
        </div>
      </div>
    </Panel>
    <div className="mt-5 mb-4 space-y-2"><Label>المريض المرتبط بالمتابعة المحلية</Label><Pick label="المريض المرتبط بالمتابعة المحلية" value={patientId || "none"} options={[{ value: "none", label: "اختر مريضًا تجريبيًا" }, ...data.patients.map((p) => ({ value: p.id, label: `${p.name} · ${p.id}` }))]} onChange={(v) => { setPatientId(v === "none" ? "" : v); setSummary(null); }} /><p className="text-xs text-muted-foreground">الاسم لا يُرسل للنموذج. عند تغيير المريض تُمسح النتيجة لمنع حفظها في ملف مختلف؛ راجع المدخلات قبل التوليد.</p></div>
    <CareWorkspace key={`${patientId}:${summary ? lastAttempt : "empty"}`} patientId={patientId} summary={summary} source={`${symptoms}\n${preparedNotes}`} />
  </div>;
}