import { describe, expect, it } from "vitest";
import { dashboardStats, stockStatus } from "@/data/helpers";
import { buildSeed } from "@/data/seed";

describe("medication stock status", () => {
  it("is out of stock when nothing is left", () => {
    expect(stockStatus({ quantity: 0, minStock: 25 })).toBe("Out of Stock");
  });
  it("is low stock at or below the minimum", () => {
    expect(stockStatus({ quantity: 25, minStock: 25 })).toBe("Low Stock");
    expect(stockStatus({ quantity: 26, minStock: 25 })).toBe("In Stock");
  });
});

describe("demonstration dataset", () => {
  const data = buildSeed();
  it("holds the minimum number of records", () => {
    expect(data.patients.length).toBeGreaterThanOrEqual(12);
    expect(data.doctors.length).toBeGreaterThanOrEqual(6);
    expect(data.plans.length).toBeGreaterThanOrEqual(8);
    expect(data.sessions.length).toBeGreaterThanOrEqual(15);
    expect(data.appointments.length).toBeGreaterThanOrEqual(12);
    expect(data.medications.length).toBeGreaterThanOrEqual(10);
    expect(data.resources.length).toBeGreaterThanOrEqual(8);
  });
  it("keeps dashboard statistics consistent with the records", () => {
    const stats = dashboardStats(data);
    expect(stats.totalPatients).toBe(12);
    expect(stats.activeTreatments).toBe(data.patients.filter((p) => p.status === "Active Treatment").length);
    expect(stats.followUp).toBe(2);
  });
});

import { removePatient, saveSession } from "@/data/actions";

describe("chemotherapy session changes", () => {
  it("completing a session raises the plan's completed count, undoing lowers it", () => {
    const data = buildSeed();
    const session = data.sessions.find((s) => s.status === "Scheduled")!;
    const before = data.plans.find((p) => p.id === session.planId)!.completedSessions;
    const done = saveSession(data, { ...session, status: "Completed" });
    expect(done.plans.find((p) => p.id === session.planId)!.completedSessions).toBe(before + 1);
    const undone = saveSession(done, { ...session, status: "Cancelled" });
    expect(undone.plans.find((p) => p.id === session.planId)!.completedSessions).toBe(before);
  });
  it("deleting a patient removes their plans, sessions and appointments", () => {
    const next = removePatient(buildSeed(), "TV-1001");
    expect(next.patients).toHaveLength(11);
    expect(next.plans.some((p) => p.patientId === "TV-1001")).toBe(false);
    expect(next.sessions.some((s) => s.patientId === "TV-1001")).toBe(false);
    expect(next.appointments.some((a) => a.patientId === "TV-1001")).toBe(false);
  });
});
