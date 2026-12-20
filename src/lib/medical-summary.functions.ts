import { createServerFn } from "@tanstack/react-start";
import { medicalSummaryInput } from "./medical-summary";

export const generateMedicalSummary = createServerFn({ method: "POST" })
  .inputValidator((input) => medicalSummaryInput.parse(input))
  .handler(async ({ data }) => {
    const { summarizeMedicalNotes } = await import("./medical-summary.server");
    return summarizeMedicalNotes(data);
  });