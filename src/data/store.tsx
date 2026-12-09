import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { buildSeed, DATA_VERSION } from "./seed";
import { uid } from "./helpers";
import type { Activity, AppData, AppNotification } from "./types";

const KEY = "trueview-demo-data";

type ActivityInput = { text: string; patientId?: string | null; kind: Activity["kind"] };

interface StoreValue {
  data: AppData;
  /** Applies a change to the demo data and optionally records it in the activity history. */
  mutate: (fn: (d: AppData) => AppData, activity?: ActivityInput) => void;
  notify: (n: Pick<AppNotification, "title" | "body" | "kind">) => void;
  reset: () => void;
  signedOut: boolean;
  setSignedOut: (v: boolean) => void;
}

const StoreContext = createContext<StoreValue | null>(null);

function load(): AppData {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppData;
      if (parsed.version === DATA_VERSION && Array.isArray(parsed.patients)) return parsed;
    }
  } catch {
    // Unreadable saved data falls back to a fresh demo dataset.
  }
  return buildSeed();
}

export function StoreProvider({ children, fallback }: { children: ReactNode; fallback: ReactNode }) {
  const [data, setData] = useState<AppData | null>(null);
  const [signedOut, setSignedOut] = useState(false);

  useEffect(() => {
    setData(load());
  }, []);

  useEffect(() => {
    if (!data) return;
    try {
      window.localStorage.setItem(KEY, JSON.stringify(data));
    } catch {
      // Storage may be unavailable (private mode); the demo still works in memory.
    }
  }, [data]);

  const mutate = useCallback<StoreValue["mutate"]>((fn, activity) => {
    setData((prev) => {
      if (!prev) return prev;
      const next = fn(prev);
      if (!activity) return next;
      const entry: Activity = {
        id: `A-${uid()}`,
        at: new Date().toISOString(),
        text: activity.text,
        patientId: activity.patientId ?? null,
        kind: activity.kind,
      };
      return { ...next, activity: [entry, ...next.activity].slice(0, 200) };
    });
  }, []);

  const notify = useCallback<StoreValue["notify"]>((n) => {
    setData((prev) =>
      prev
        ? {
            ...prev,
            notifications: [
              { ...n, id: `N-${uid()}`, at: new Date().toISOString(), read: false },
              ...prev.notifications,
            ].slice(0, 40),
          }
        : prev,
    );
  }, []);

  const reset = useCallback(() => setData(buildSeed()), []);

  const value = useMemo(
    () => (data ? { data, mutate, notify, reset, signedOut, setSignedOut } : null),
    [data, mutate, notify, reset, signedOut],
  );

  if (!value) return <>{fallback}</>;
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}

/** Lookup helpers for names that appear across every module. */
export function useLookups() {
  const { data } = useStore();
  return useMemo(() => {
    const patients = new Map(data.patients.map((p) => [p.id, p]));
    const doctors = new Map(data.doctors.map((d) => [d.id, d]));
    return {
      patientName: (id: string) => patients.get(id)?.name ?? "Removed patient",
      doctorName: (id: string) => doctors.get(id)?.name ?? "Unassigned",
      patient: (id: string) => patients.get(id),
    };
  }, [data.patients, data.doctors]);
}
