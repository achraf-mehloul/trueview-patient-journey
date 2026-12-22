import { describe, expect, it } from "vitest";
import { buildSeed } from "@/data/seed";
import { approveSummary, buildHandover, careOf, generationFingerprint, saveTask, sourceLabel, structuredNotes } from "@/data/care";

describe("local care workflows", () => {
  const task = { id: "task", title: "مراجعة التعب", owner: "الطبيب", due: "2026-12-24", status: "pending", evidence: "تعب منذ يومين" } as const;
  it("requires owner and date, links tasks only to their patient and updates status", () => {
    const data = buildSeed();
    const saved = saveTask(data, "TV-1001", task);
    expect(careOf(saved.patients.find((p) => p.id === "TV-1001")!).tasks).toEqual([task]);
    expect(saved.patients.find((p) => p.id === "TV-1002")).toEqual(data.patients.find((p) => p.id === "TV-1002"));
    expect(() => saveTask(data,"TV-1001",{ ...task, owner: "" })).toThrow();
    expect(() => saveTask(data,"TV-1001",{ ...task, due: "" })).toThrow();
    const completed = saveTask(saved,"TV-1001",{ ...task, status: "completed" });
    expect(careOf(completed.patients.find((p) => p.id === "TV-1001")!).tasks[0]?.status).toBe("completed");
  });
  it("requires explicit review and reviewer before saving a summary", () => {
    const data = buildSeed();
    const summary = { id: "summary", text: "نص راجعه الطبيب", reviewer: "طبيب تجريبي", at: "2026-12-22", missing: ["قياسات موثقة"], source: "تعب منذ يومين" };
    expect(() => approveSummary(data,"TV-1001",summary,false)).toThrow();
    expect(() => approveSummary(data,"TV-1001",{ ...summary, reviewer: "" },true)).toThrow();
    const saved = approveSummary(data,"TV-1001",summary,true);
    const patient = saved.patients.find((p) => p.id === "TV-1001")!;
    expect(careOf(patient).summaries[0]).toEqual(summary);
    expect(buildHandover(patient)).toContain("قياسات موثقة");
  });
  it("handover includes pending tasks but excludes completed tasks", () => {
    const saved = saveTask(buildSeed(),"TV-1001",task);
    expect(buildHandover(saved.patients.find((p) => p.id === "TV-1001")!)).toContain(task.title);
    const completed = saveTask(saved,"TV-1001",{ ...task, status: "completed" });
    expect(buildHandover(completed.patients.find((p) => p.id === "TV-1001")!)).not.toContain(task.title);
  });
  it("keeps unknown symptom provenance unknown and distinguishes team and patient", () => {
    const effect = buildSeed().patients[0]!.sideEffects[0]!;
    expect(sourceLabel({ ...effect, source: "team" })).toBe("وثّقه الفريق");
    expect(sourceLabel({ ...effect, source: "patient" })).toBe("أبلغ عنه المريض");
    expect(sourceLabel(effect)).toBe("مصدر غير محدد في السجل السابق");
  });
  it("leaves unknown input explicit and detects identical generation input", () => {
    expect(structuredNotes("", "", "غير محددة", "غير محدد")).toContain("مدة العرض: غير محددة");
    expect(generationFingerprint(" تعب ","ملاحظة")).toBe(generationFingerprint("تعب","ملاحظة"));
    expect(generationFingerprint("تعب","ملاحظة مختلفة")).not.toBe(generationFingerprint("تعب","ملاحظة"));
  });
});