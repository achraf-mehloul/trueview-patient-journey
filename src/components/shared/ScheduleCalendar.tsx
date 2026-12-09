import { useState } from "react";
import {
  addDays,
  addMonths,
  addWeeks,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { CalendarX, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { fmtTime, todayStr } from "@/data/helpers";
import { EmptyState } from "./ui";
import { StatusBadge, statusTone, type Tone } from "./StatusBadge";

export type CalView = "day" | "week" | "month";
export interface CalEvent {
  id: string;
  date: string;
  time: string;
  title: string;
  subtitle: string;
  status: string;
}

const chip: Record<Tone, string> = {
  success: "border-l-success bg-success/10",
  primary: "border-l-primary bg-accent",
  warning: "border-l-warning bg-warning/15",
  danger: "border-l-destructive bg-destructive/10",
  neutral: "border-l-muted-foreground bg-muted",
};

const VIEWS: { id: CalView; label: string }[] = [
  { id: "day", label: "Day" },
  { id: "week", label: "Week" },
  { id: "month", label: "Month" },
];

export function ScheduleCalendar({
  events,
  onSelect,
  onCreate,
  initialView = "week",
  noun,
}: {
  events: CalEvent[];
  onSelect: (id: string) => void;
  onCreate: (date: string) => void;
  initialView?: CalView;
  noun: string;
}) {
  const [view, setView] = useState<CalView>(initialView);
  const [cursor, setCursor] = useState(() => new Date());
  const today = todayStr();
  const key = (dt: Date) => format(dt, "yyyy-MM-dd");
  const on = (date: string) =>
    events.filter((e) => e.date === date).sort((a, b) => a.time.localeCompare(b.time));

  const move = (dir: 1 | -1) =>
    setCursor((c) => (view === "day" ? addDays(c, dir) : view === "week" ? addWeeks(c, dir) : addMonths(c, dir)));

  const weekStart = startOfWeek(cursor, { weekStartsOn: 1 });
  const weekDays = eachDayOfInterval({ start: weekStart, end: addDays(weekStart, 6) });
  const monthDays = eachDayOfInterval({
    start: startOfWeek(startOfMonth(cursor), { weekStartsOn: 1 }),
    end: endOfWeek(endOfMonth(cursor), { weekStartsOn: 1 }),
  });

  const label =
    view === "day"
      ? format(cursor, "EEEE, MMMM d, yyyy")
      : view === "week"
        ? `${format(weekStart, "MMM d")} – ${format(addDays(weekStart, 6), "MMM d, yyyy")}`
        : format(cursor, "MMMM yyyy");

  const dayEvents = on(key(cursor));

  return (
    <div className="rounded-lg border bg-card shadow-card">
      <div className="flex flex-col gap-3 border-b px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setCursor(new Date())}>
            Today
          </Button>
          <div className="flex">
            <Button variant="ghost" size="icon" className="size-8" onClick={() => move(-1)} aria-label="Previous">
              <ChevronLeft className="size-4" />
            </Button>
            <Button variant="ghost" size="icon" className="size-8" onClick={() => move(1)} aria-label="Next">
              <ChevronRight className="size-4" />
            </Button>
          </div>
          <p className="text-sm font-semibold text-foreground" data-testid="calendar-label">
            {label}
          </p>
        </div>
        <div className="inline-flex self-start rounded-md border bg-muted p-0.5" role="group" aria-label="Calendar view">
          {VIEWS.map((v) => (
            <button
              key={v.id}
              type="button"
              aria-pressed={view === v.id}
              onClick={() => setView(v.id)}
              className={cn(
                "rounded px-3 py-1 text-xs font-medium transition-colors",
                view === v.id ? "bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {v.label}
            </button>
          ))}
        </div>
      </div>

      {view === "month" ? (
        <div className="overflow-x-auto">
          <div className="min-w-[720px]">
            <div className="grid grid-cols-7 border-b text-xs font-medium text-muted-foreground">
              {weekDays.map((dt) => (
                <div key={dt.toISOString()} className="px-3 py-2">
                  {format(dt, "EEE")}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7">
              {monthDays.map((dt) => {
                const k = key(dt);
                const list = on(k);
                return (
                  <div
                    key={k}
                    className={cn(
                      "group min-h-28 border-r border-b p-1.5 [&:nth-child(7n)]:border-r-0",
                      !isSameMonth(dt, cursor) && "bg-muted/40",
                    )}
                  >
                    <div className="mb-1 flex items-center justify-between">
                      <span
                        className={cn(
                          "tabular grid size-6 place-items-center rounded-full text-xs",
                          k === today ? "bg-primary font-semibold text-primary-foreground" : "text-foreground/70",
                        )}
                      >
                        {format(dt, "d")}
                      </span>
                      <button
                        type="button"
                        onClick={() => onCreate(k)}
                        aria-label={`Add ${noun} on ${format(dt, "MMM d")}`}
                        className="grid size-5 place-items-center rounded text-muted-foreground opacity-0 transition-opacity hover:bg-accent hover:text-primary focus-visible:opacity-100 group-hover:opacity-100"
                      >
                        <Plus className="size-3.5" />
                      </button>
                    </div>
                    <div className="space-y-1">
                      {list.slice(0, 3).map((e) => (
                        <button
                          key={e.id}
                          type="button"
                          onClick={() => onSelect(e.id)}
                          className={cn(
                            "block w-full truncate rounded-sm border-l-2 px-1.5 py-0.5 text-left text-[11px] text-foreground hover:brightness-95",
                            chip[statusTone(e.status)],
                          )}
                        >
                          <span className="tabular text-muted-foreground">{e.time}</span> {e.title}
                        </button>
                      ))}
                      {list.length > 3 ? (
                        <button
                          type="button"
                          className="px-1.5 text-[11px] font-medium text-primary hover:underline"
                          onClick={() => {
                            setCursor(dt);
                            setView("day");
                          }}
                        >
                          +{list.length - 3} more
                        </button>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}

      {view === "week" ? (
        <div className="overflow-x-auto">
          <div className="grid min-w-[840px] grid-cols-7">
            {weekDays.map((dt) => {
              const k = key(dt);
              const list = on(k);
              return (
                <div key={k} className="min-h-72 border-r last:border-r-0">
                  <div className="flex items-center justify-between border-b px-3 py-2">
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                        {format(dt, "EEE")}
                      </p>
                      <p
                        className={cn(
                          "tabular text-sm font-semibold",
                          k === today ? "text-primary" : "text-foreground",
                        )}
                      >
                        {format(dt, "MMM d")}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onCreate(k)}
                      aria-label={`Add ${noun} on ${format(dt, "MMM d")}`}
                      className="grid size-6 place-items-center rounded text-muted-foreground hover:bg-accent hover:text-primary"
                    >
                      <Plus className="size-3.5" />
                    </button>
                  </div>
                  <div className="space-y-1.5 p-1.5">
                    {list.map((e) => (
                      <button
                        key={e.id}
                        type="button"
                        onClick={() => onSelect(e.id)}
                        className={cn(
                          "block w-full rounded-sm border-l-2 px-2 py-1.5 text-left hover:brightness-95",
                          chip[statusTone(e.status)],
                        )}
                      >
                        <p className="tabular text-[11px] text-muted-foreground">{fmtTime(e.time)}</p>
                        <p className="truncate text-xs font-semibold text-foreground">{e.title}</p>
                        <p className="truncate text-[11px] text-muted-foreground">{e.subtitle}</p>
                      </button>
                    ))}
                    {list.length === 0 ? (
                      <p className="px-2 py-3 text-[11px] text-muted-foreground/70">Nothing booked</p>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      {view === "day" ? (
        dayEvents.length === 0 ? (
          <EmptyState
            icon={CalendarX}
            title={`No ${noun}s on this day`}
            description="Pick another day or add a new entry for this date."
          >
            <Button size="sm" onClick={() => onCreate(key(cursor))}>
              <Plus className="size-4" /> Add {noun}
            </Button>
          </EmptyState>
        ) : (
          <ul className="divide-y">
            {dayEvents.map((e) => (
              <li key={e.id}>
                <button
                  type="button"
                  onClick={() => onSelect(e.id)}
                  className="grid w-full grid-cols-[5rem_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 text-left hover:bg-muted/50"
                >
                  <span className="tabular text-sm font-medium text-foreground">{fmtTime(e.time)}</span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-foreground">{e.title}</span>
                    <span className="block truncate text-xs text-muted-foreground">{e.subtitle}</span>
                  </span>
                  <StatusBadge status={e.status} />
                </button>
              </li>
            ))}
          </ul>
        )
      ) : null}
    </div>
  );
}
