import { describe, expect, it, vi } from "vitest";
import { MEDICAL_SUMMARY_INSTRUCTIONS, medicalSummaryInput } from "@/lib/medical-summary";

const gateway = vi.hoisted(() => ({ streamResponse: vi.fn() }));
vi.mock("@lovable.dev/ai-gateway", () => ({ streamResponse: gateway.streamResponse, GatewayError: class extends Error {} }));
import { summarizeMedicalNotes } from "@/lib/medical-summary.server";

const input = { symptoms: "Fictional fatigue for two days", notes: "Duration needs confirmation", demoConsent: true } as const;
const output = { summary: "تعب مُبلغ عنه منذ يومين.", priorities: [{ urgency: "soon", action: "تواصل مع الفريق المعالج للتقييم", reason: "استمرار التعب", owner: "الفريق المعالج", timing: "في أقرب مراجعة" }], missingInformation: ["شدة التعب"] };

describe("medical-team summary", () => {
  it("requires symptoms and explicit demo transmission consent", () => {
    expect(medicalSummaryInput.safeParse(input).success).toBe(true);
    expect(medicalSummaryInput.safeParse({ ...input, symptoms: "  " }).success).toBe(false);
    expect(medicalSummaryInput.safeParse({ ...input, demoConsent: false }).success).toBe(false);
    expect(medicalSummaryInput.safeParse({ ...input, symptoms: "x".repeat(4001) }).success).toBe(false);
  });
  it("uses the fixed model and clinician-review prompt and returns validated priorities", async () => {
    gateway.streamResponse.mockImplementationOnce(async () => (async function* () {
      yield { type: "response.output_text.delta", delta: JSON.stringify(output) };
      yield { type: "response.completed" };
    })());
    expect(await summarizeMedicalNotes(input)).toEqual({ ok: true, summary: output });
    expect(gateway.streamResponse).toHaveBeenLastCalledWith(expect.objectContaining({ model: "openai/gpt-6-astra", instructions: MEDICAL_SUMMARY_INSTRUCTIONS }));
  });
  it("does not accept partial or invalid output as completed medical follow-up", async () => {
    for (const events of [[{ type: "response.output_text.delta", delta: JSON.stringify(output) }], [{ type: "response.output_text.delta", delta: '{"summary":"invalid"}' }, { type: "response.completed" }]]) {
      gateway.streamResponse.mockImplementationOnce(async () => (async function* () { for (const event of events) yield event; })());
      expect((await summarizeMedicalNotes(input)).ok).toBe(false);
    }
  });
  it("shows a safe error and never automatically repeats a failed inference", async () => {
    gateway.streamResponse.mockClear();
    gateway.streamResponse.mockRejectedValueOnce(new Error("private provider detail"));
    const result = await summarizeMedicalNotes(input);
    expect(result.ok).toBe(false);
    expect(JSON.stringify(result)).not.toContain("private provider detail");
    expect(gateway.streamResponse).toHaveBeenCalledTimes(1);
  });
});