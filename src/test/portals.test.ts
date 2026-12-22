import { describe, expect, it } from "vitest";
import { buildSeed } from "@/data/seed";
import { patientRecords, reportPatientSymptom, updatePortalStock } from "@/data/portals";

describe("linked demonstration portals", () => {
  it("shows only the selected patient's linked records", () => {
    const data = buildSeed();
    const records = patientRecords(data, "TV-1001");
    expect(records.sessions.length).toBeGreaterThan(0);
    expect(records.sessions.every((s) => s.patientId === "TV-1001")).toBe(true);
    expect(records.appointments).toEqual(data.appointments.filter((a) => a.patientId === "TV-1001").sort((a,b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`)));
  });
  it("shares patient symptom reports with the existing patient record", () => {
    const data = buildSeed();
    const effect = { id: "test-effect", symptom: "Fatigue", severity: "Mild", status: "Monitoring", reportedAt: "2026-12-19", note: "Reported by patient" } as const;
    const next = reportPatientSymptom(data, "TV-1001", effect);
    expect(next.patients.find((p) => p.id === "TV-1001")?.sideEffects[0]).toEqual({ ...effect, source: "patient" });
    expect(next.patients.find((p) => p.id === "TV-1002")).toEqual(data.patients.find((p) => p.id === "TV-1002"));
    expect(() => reportPatientSymptom(data, "TV-1001", { ...effect, symptom: "a" })).toThrow();
  });
  it("shares pharmacist stock updates with inventory and rejects invalid quantities", () => {
    const data = buildSeed();
    const next = updatePortalStock(data, "M-1", 42);
    expect(next.medications.find((m) => m.id === "M-1")?.quantity).toBe(42);
    for (const value of [-1, 1.5, NaN]) expect(() => updatePortalStock(data, "M-1", value)).toThrow();
  });
});