import mark from "@/assets/trueview-mark.png.asset.json";
import { cn } from "@/lib/utils";

export function Logo({ compact, className }: { compact?: boolean | undefined; className?: string | undefined }) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <img
        src={mark.url}
        alt=""
        width={36}
        height={36}
        className="size-9 shrink-0 rounded-lg ring-1 ring-white/10"
        fetchPriority="high"
      />
      {compact ? null : (
        <span className="text-[19px] font-semibold tracking-tight text-white">
          True<span className="text-chart-5">View</span>
        </span>
      )}
    </span>
  );
}
