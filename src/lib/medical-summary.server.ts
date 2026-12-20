import { GatewayError, streamResponse } from "@lovable.dev/ai-gateway";
import { z } from "zod";
import { MEDICAL_SUMMARY_INSTRUCTIONS, medicalSummaryInput, medicalSummaryOutput, type MedicalSummary } from "./medical-summary";

type SummaryResult = { ok: true; summary: MedicalSummary } | { ok: false; error: string };

export async function summarizeMedicalNotes(input: z.infer<typeof medicalSummaryInput>): Promise<SummaryResult> {
  try {
    const stream = await streamResponse({
      model: "openai/gpt-6-astra",
      reasoning: { effort: "low" },
      instructions: MEDICAL_SUMMARY_INSTRUCTIONS,
      input: [{ role: "user", content: `Create the Arabic JSON summary for these fictional reports: ${JSON.stringify({ symptoms: input.symptoms, notes: input.notes })}` }],
      text: { format: { type: "json_schema", name: "medical_team_summary", strict: true, schema: z.toJSONSchema(medicalSummaryOutput) } },
    });
    let text = "";
    let completed = false;
    let refused = false;
    for await (const event of stream) {
      if (event.type === "response.output_text.delta") text += event.delta;
      if (event.type === "response.refusal.delta") refused = true;
      if (event.type === "response.completed") completed = true;
    }
    if (refused) return { ok: false, error: "لم ينشئ النموذج ملخصًا لهذا الطلب. راجع المحتوى مع الفريق الطبي؛ لا تتكرر المحاولة تلقائيًا." };
    if (!completed || !text.trim()) return { ok: false, error: "لم يكتمل الملخص. احتفظنا بإدخالك؛ قد يكون الطلب احتُسب، ولا نعيد إرساله تلقائيًا." };
    return { ok: true, summary: medicalSummaryOutput.parse(JSON.parse(text)) };
  } catch (error) {
    if (error instanceof GatewayError) {
      console.error("Medical summary Gateway failure", { code: error.code, httpStatus: error.httpStatus, outcome: error.outcome, recovery: error.recovery, ids: error.ids });
      if (error.code === "payment_required") return { ok: false, error: "رصيد AI Gateway غير كافٍ. يلزم توفير الرصيد قبل إنشاء ملخص جديد." };
      if (error.code === "permission_denied") return { ok: false, error: "إعدادات مساحة العمل تمنع هذا الطلب. يلزم مراجعة صلاحية النموذج قبل المحاولة مجددًا." };
      if (error.code === "rate_limited") return { ok: false, error: "خدمة الذكاء الاصطناعي مشغولة. احتفظنا بإدخالك؛ حاول لاحقًا دون إعادة إرسال متكرر." };
      return { ok: false, error: "تعذّر إكمال طلب الذكاء الاصطناعي. احتفظنا بإدخالك؛ قد يكون الطلب بدأ أو احتُسب، ولا نعيده تلقائيًا." };
    }
    return { ok: false, error: "تعذّر التحقق من صيغة الملخص. احتفظنا بإدخالك؛ لا تستخدم نتيجة غير مكتملة للمتابعة الطبية." };
  }
}