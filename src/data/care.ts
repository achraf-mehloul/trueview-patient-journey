import type { AppData, Patient, SideEffect } from "./types";

export interface FollowUpTask {
  id: string;
  title: string;
  owner: string;
  due: string;
  status: "pending" | "completed";
  evidence: string;
}
export interface ApprovedSummary {
  id: string;
  text: string;
  reviewer: string;
  at: string;
  missing: string[];
  source: string;
}
export interface PatientCare {
  tasks: FollowUpTask[];
  summaries: ApprovedSummary[];
}

export function careOf(patient: Patient): PatientCare {
  return patient.care ?? { tasks: [], summaries: [] };
}
export function saveTask(data: AppData, patientId: string, task: FollowUpTask): AppData {
  if (!data.patients.some((p) => p.id === patientId)) throw new Error("اختر مريضًا موجودًا.");
  if (!task.title.trim() || !task.owner.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(task.due) || !Number.isFinite(Date.parse(task.due))) throw new Error("أدخل المهمة والمسؤول وموعدًا صحيحًا.");
  return { ...data, patients: data.patients.map((p) => {
    if (p.id !== patientId) return p;
    const care = careOf(p);
    return { ...p, care: { ...care, tasks: [...care.tasks.filter((t) => t.id !== task.id), { ...task, title: task.title.trim(), owner: task.owner.trim() }] } };
  }) };
}
export function approveSummary(data: AppData, patientId: string, summary: ApprovedSummary, confirmed: boolean): AppData {
  if (!confirmed || !summary.text.trim() || !summary.reviewer.trim()) throw new Error("تحتاج المسودة إلى نص واسم المراجع وتأكيد المراجعة.");
  if (!data.patients.some((p) => p.id === patientId)) throw new Error("اختر مريضًا موجودًا.");
  return { ...data, patients: data.patients.map((p) => p.id !== patientId ? p : { ...p, care: { ...careOf(p), summaries: [summary, ...careOf(p).summaries] } }) };
}
export const sourceLabel = (effect: SideEffect) => effect.source === "patient" ? "أبلغ عنه المريض" : effect.source === "team" ? "وثّقه الفريق" : "مصدر غير محدد في السجل السابق";
export function buildHandover(patient: Patient): string {
  const care = careOf(patient);
  const latest = care.summaries[0];
  return [
    `ملخص تسليم تجريبي · ${patient.name} · ${patient.id}`,
    "الأعراض المسجلة (ليست تقييمًا لشدة الخطر):",
    ...[...patient.sideEffects].sort((a,b) => b.reportedAt.localeCompare(a.reportedAt)).slice(0,5).map((s) => `${s.reportedAt} · ${s.symptom} · ${sourceLabel(s)}`),
    "مهام بانتظار المتابعة:",
    ...(care.tasks.filter((t) => t.status === "pending").map((t) => `${t.title} · ${t.owner} · ${t.due}`)),
    latest ? `آخر ملخص معتمد تجريبيًا: ${latest.text}` : "لا يوجد ملخص معتمد.",
    "معلومات ناقصة بحسب آخر مسودة معتمدة:",
    ...(latest?.missing ?? ["لم توثّق بعد؛ لا يعني ذلك اكتمال المعلومات."]),
    "للمراجعة البشرية فقط؛ لا إرسال خارجي أو تسليم فعلي بين الأجهزة.",
  ].join("\n");
}
export function structuredNotes(notes: string, duration: string, severity: string, change: string): string {
  return [notes.trim(), `مدة العرض: ${duration.trim() || "غير محددة"}`, `الشدة المبلغ عنها: ${severity}`, `تغير العرض: ${change}`].filter(Boolean).join("\n");
}
export const generationFingerprint = (symptoms: string, notes: string) => JSON.stringify([symptoms.trim(), notes.trim()]);