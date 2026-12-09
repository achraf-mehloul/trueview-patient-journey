import { cn } from "@/lib/utils";

export type Tone = "success" | "primary" | "warning" | "danger" | "neutral";

const TONES: Record<string, Tone> = {
  "Active Treatment": "primary",
  "Under Observation": "neutral",
  "Follow-up Required": "warning",
  "Treatment Completed": "success",
  Scheduled: "primary",
  Upcoming: "primary",
  Active: "primary",
  Completed: "success",
  Pending: "warning",
  Planned: "neutral",
  "On Hold": "warning",
  Cancelled: "danger",
  "In Stock": "success",
  "Low Stock": "warning",
  "Out of Stock": "danger",
  Monitoring: "warning",
  Resolved: "success",
  Escalated: "danger",
  Mild: "neutral",
  Moderate: "warning",
  Severe: "danger",
};

export const statusTone = (status: string): Tone => TONES[status] ?? "neutral";

export const toneBadge: Record<Tone, string> = {
  success: "bg-success/10 text-success",
  primary: "bg-accent text-accent-foreground",
  warning: "bg-warning/15 text-warning-foreground",
  danger: "bg-destructive/10 text-destructive",
  neutral: "bg-muted text-foreground/70",
};

export const toneDot: Record<Tone, string> = {
  success: "bg-success",
  primary: "bg-primary",
  warning: "bg-warning",
  danger: "bg-destructive",
  neutral: "bg-muted-foreground",
};

export function StatusBadge({ status, className }: { status: string; className?: string | undefined }) {
  const tone = statusTone(status);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium",
        toneBadge[tone],
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", toneDot[tone])} aria-hidden />
      {status}
    </span>
  );
}
