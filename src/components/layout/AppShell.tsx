import { useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { format } from "date-fns";
import {
  BarChart3,
  BedDouble,
  Bell,
  CalendarClock,
  CalendarDays,
  CheckCheck,
  ChevronRight,
  ClipboardList,
  Info,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Pill,
  Search,
  Settings,
  Sparkles,
  Sun,
  Syringe,
  TriangleAlert,
  UserRound,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { relTime } from "@/data/helpers";
import { useStore } from "@/data/store";
import { EmptyState, PersonAvatar } from "@/components/shared/ui";
import { Logo } from "./Logo";

const NAV = [
  { to: "/", label: "Overview", icon: LayoutDashboard },
  { to: "/patients", label: "Patients", icon: Users },
  { to: "/treatment-plans", label: "Treatment Plans", icon: ClipboardList },
  { to: "/chemotherapy", label: "Chemotherapy Sessions", icon: Syringe },
  { to: "/appointments", label: "Appointments", icon: CalendarDays },
  { to: "/medications", label: "Medications", icon: Pill },
  { to: "/resources", label: "Hospital Resources", icon: BedDouble },
  { to: "/reports", label: "Reports & Analytics", icon: BarChart3 },
  { to: "/assistant", label: "AI Assistant", icon: Sparkles },
  { to: "/patient-portal", label: "Patient Portal", icon: UserRound },
  { to: "/pharmacist-portal", label: "Pharmacist Portal", icon: Pill },
  { to: "/settings", label: "Settings", icon: Settings },
] as const;

const isActive = (pathname: string, to: string) =>
  to === "/" ? pathname === "/" : pathname === to || pathname.startsWith(`${to}/`);

function SidebarBody({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { data, setSignedOut } = useStore();

  return (
    <div className="sidebar-surface flex h-full flex-col text-sidebar-foreground">
      <div className={cn("flex h-16 shrink-0 items-center", collapsed ? "justify-center px-2" : "px-5")}>
        <Link to="/" onClick={onNavigate} aria-label="TrueView overview">
          <Logo compact={collapsed} />
        </Link>
      </div>
      <nav className="flex-1 overflow-y-auto px-3 py-3" aria-label="Main">
        {collapsed ? null : (
          <p className="px-2 pb-2 text-[11px] font-medium uppercase tracking-wider text-sidebar-muted">
            Workspace
          </p>
        )}
        <ul className="space-y-2">
          {NAV.map((item) => {
            const active = isActive(pathname, item.to);
            const link = (
              <Link
                to={item.to}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex h-11 items-center gap-3 rounded-xl text-[13px] font-medium transition-colors",
                  collapsed ? "justify-center px-0" : "px-2.5",
                  active
                    ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-sm"
                    : "text-sidebar-foreground hover:bg-sidebar-border/60 hover:text-sidebar-accent-foreground",
                )}
              >
                <item.icon className={cn("size-[18px] shrink-0", active ? "text-sidebar-accent-foreground" : "text-sidebar-muted")} />
                {collapsed ? <span className="sr-only">{item.label}</span> : <span className="truncate">{item.label}</span>}
              </Link>
            );
            return (
              <li key={item.to}>
                {collapsed ? (
                  <Tooltip>
                    <TooltipTrigger asChild>{link}</TooltipTrigger>
                    <TooltipContent side="right">{item.label}</TooltipContent>
                  </Tooltip>
                ) : (
                  link
                )}
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="shrink-0 border-t border-sidebar-border p-3">
        <div className={cn("flex items-center gap-2.5", collapsed && "flex-col")}>
          <PersonAvatar name={data.user.name} className="bg-primary text-primary-foreground" />
          {collapsed ? null : (
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-semibold text-sidebar-accent-foreground">{data.user.name}</p>
              <p className="truncate text-xs text-sidebar-muted">{data.user.role}</p>
            </div>
          )}
          <button
            type="button"
            onClick={() => setSignedOut(true)}
            aria-label="Log out"
            title="Log out"
            className="grid size-8 shrink-0 place-items-center rounded-md text-sidebar-muted hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
          >
            <LogOut className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

function useCrumbs() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { data } = useStore();
  const section = NAV.find((n) => isActive(pathname, n.to)) ?? NAV[0];
  const parts = pathname.split("/").filter(Boolean);
  const detailId = parts[0] === "patients" ? parts[1] : undefined;
  const detail = detailId
    ? (data.patients.find((p) => p.id === decodeURIComponent(detailId))?.name ?? "Patient")
    : undefined;
  return { section, detail };
}

const kindIcon = { alert: TriangleAlert, schedule: CalendarClock, info: Info } as const;

function Notifications() {
  const { data, mutate } = useStore();
  const unread = data.notifications.filter((n) => !n.read).length;
  const setAll = () =>
    mutate((d) => ({ ...d, notifications: d.notifications.map((n) => ({ ...n, read: true })) }));
  const markRead = (id: string) =>
    mutate((d) => ({
      ...d,
      notifications: d.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative size-9" aria-label={`Notifications, ${unread} unread`}>
          <Bell className="size-[18px]" />
          {unread > 0 ? (
            <span className="tabular absolute top-1 right-1 grid h-4 min-w-4 place-items-center rounded-full bg-destructive px-1 text-[10px] font-semibold text-destructive-foreground">
              {unread}
            </span>
          ) : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[360px] p-0">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <p className="text-sm font-semibold">Notifications</p>
          <div className="flex gap-1">
            <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={setAll} disabled={unread === 0}>
              <CheckCheck className="size-3.5" /> Mark all read
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-xs"
              disabled={data.notifications.length === 0}
              onClick={() => mutate((d) => ({ ...d, notifications: [] }))}
            >
              Clear
            </Button>
          </div>
        </div>
        {data.notifications.length === 0 ? (
          <EmptyState icon={Bell} title="You're all caught up" description="New alerts and reminders will appear here." />
        ) : (
          <ul className="max-h-[380px] divide-y overflow-y-auto">
            {data.notifications.map((n) => {
              const Icon = kindIcon[n.kind];
              return (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => markRead(n.id)}
                    className={cn(
                      "flex w-full gap-3 px-4 py-3 text-left hover:bg-muted/60",
                      !n.read && "bg-accent/40",
                    )}
                  >
                    <span
                      className={cn(
                        "mt-0.5 grid size-7 shrink-0 place-items-center rounded-md",
                        n.kind === "alert" ? "bg-destructive/10 text-destructive" : "bg-accent text-primary",
                      )}
                    >
                      <Icon className="size-3.5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="truncate text-[13px] font-semibold text-foreground">{n.title}</span>
                        {!n.read ? <span className="size-1.5 shrink-0 rounded-full bg-primary" aria-label="Unread" /> : null}
                      </span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">{n.body}</span>
                      <span className="mt-1 block text-[11px] text-muted-foreground/80">{relTime(n.at)}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  );
}

function GlobalSearch({ open, setOpen }: { open: boolean; setOpen: (v: boolean) => void }) {
  const { data } = useStore();
  const navigate = useNavigate();
  const go = (fn: () => void) => {
    setOpen(false);
    fn();
  };
  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandInput placeholder="Search patients, medications or pages…" />
      <CommandList>
        <CommandEmpty>No results found.</CommandEmpty>
        <CommandGroup heading="Patients">
          {data.patients.map((p) => (
            <CommandItem
              key={p.id}
              value={`${p.name} ${p.id} ${p.cancerType}`}
              onSelect={() => go(() => void navigate({ to: "/patients/$patientId", params: { patientId: p.id } }))}
            >
              <UserRound className="size-4" />
              <span>{p.name}</span>
              <span className="ml-auto text-xs text-muted-foreground">
                {p.id} · {p.cancerType}
              </span>
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading="Medications">
          {data.medications.map((m) => (
            <CommandItem
              key={m.id}
              value={`${m.name} ${m.code}`}
              onSelect={() => go(() => void navigate({ to: "/medications" }))}
            >
              <Pill className="size-4" />
              <span>{m.name}</span>
              <span className="ml-auto text-xs text-muted-foreground">{m.code}</span>
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading="Pages">
          {NAV.map((n) => (
            <CommandItem key={n.to} value={`page ${n.label}`} onSelect={() => go(() => void navigate({ to: n.to }))}>
              <n.icon className="size-4" />
              {n.label}
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}

function SignedOut() {
  const { setSignedOut, data } = useStore();
  return (
    <div className="grid min-h-screen place-items-center bg-sidebar px-4">
      <div className="w-full max-w-sm text-center">
        <Logo className="justify-center" />
        <h1 className="mt-8 text-xl font-semibold text-white">You've been signed out</h1>
        <p className="mt-2 text-sm text-sidebar-muted">
          This is a demonstration sign-out. No real account is involved, and your demo changes are still saved in
          this browser.
        </p>
        <Button
          className="mt-6 w-full"
          onClick={() => {
            setSignedOut(false);
            toast.success(`Welcome back, ${data.user.name}`);
          }}
        >
          Sign back in
        </Button>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [dark, setDark] = useState(false);
  const { data, signedOut, setSignedOut } = useStore();
  const { section, detail } = useCrumbs();
  const navigate = useNavigate();

  useEffect(() => {
    const saved = localStorage.getItem("trueview-theme");
    const enabled = saved === "dark";
    setDark(enabled);
    document.documentElement.classList.toggle("dark", enabled);
  }, []);

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("trueview-theme", next ? "dark" : "light");
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (signedOut) return <SignedOut />;

  return (
    <TooltipProvider delayDuration={100}>
      <div className="app-canvas min-h-screen w-full">
      <div className="app-frame flex w-full">
        <aside
          className={cn(
            "app-sidebar sticky hidden shrink-0 transition-[width] duration-200 lg:block",
            collapsed ? "w-[84px]" : "w-[244px]",
          )}
        >
          <SidebarBody collapsed={collapsed} />
        </aside>

        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetContent side="left" className="w-72 border-0 bg-sidebar p-0 [&>button]:text-sidebar-foreground">
            <SheetTitle className="sr-only">Navigation</SheetTitle>
            <SheetDescription className="sr-only">TrueView main navigation</SheetDescription>
            <SidebarBody collapsed={false} onNavigate={() => setMobileOpen(false)} />
          </SheetContent>
        </Sheet>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="app-topbar sticky top-0 z-30 flex h-20 shrink-0 items-center gap-3 px-4 backdrop-blur-sm lg:px-7">
            <Button
              variant="ghost"
              size="icon"
              className="size-9 lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
            >
              <Menu className="size-5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="hidden size-9 text-muted-foreground lg:inline-flex"
              onClick={() => setCollapsed((v) => !v)}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {collapsed ? <PanelLeftOpen className="size-[18px]" /> : <PanelLeftClose className="size-[18px]" />}
            </Button>

            <div className="min-w-0 flex-1 xl:hidden">
              <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-xs text-muted-foreground">
                <Link to="/" className="hover:text-foreground">
                  TrueView
                </Link>
                <ChevronRight className="size-3" />
                {detail ? (
                  <>
                    <Link to={section.to} className="hover:text-foreground">
                      {section.label}
                    </Link>
                    <ChevronRight className="size-3" />
                    <span className="truncate text-foreground">{detail}</span>
                  </>
                ) : (
                  <span className="truncate text-foreground">{section.label}</span>
                )}
              </nav>
              <p className="truncate text-[15px] font-semibold leading-tight text-foreground">
                {detail ?? section.label}
              </p>
            </div>

            <nav aria-label="Quick navigation" className="nav-capsule mr-auto hidden items-center gap-1 xl:flex">
              {NAV.filter((n) => ["/", "/patients", "/reports", "/assistant"].includes(n.to)).map((n) => (
                <Link key={n.to} to={n.to} className={cn("rounded-full px-4 py-2 text-[11px] font-medium transition-colors", isActive(section.to, n.to) ? "bg-primary text-primary-foreground" : "hover:bg-sidebar-border")}>
                  {n.label === "Reports & Analytics" ? "Analytics" : n.label}
                </Link>
              ))}
            </nav>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="hidden h-10 w-48 items-center gap-2 rounded-full border bg-card px-3 text-xs text-muted-foreground transition-colors hover:border-primary/40 md:flex 2xl:w-60"
            >
              <Search className="size-4" />
              <span className="flex-1 text-left">Search…</span>
              <kbd className="rounded border bg-card px-1.5 text-[10px] font-medium">Ctrl K</kbd>
            </button>
            <Button
              variant="ghost"
              size="icon"
              className="size-9 md:hidden"
              onClick={() => setSearchOpen(true)}
              aria-label="Search"
            >
              <Search className="size-[18px]" />
            </Button>

            <p className="hidden whitespace-nowrap text-xs font-medium text-muted-foreground 2xl:block">
              {format(new Date(), "EEEE, MMM d, yyyy")}
            </p>

            <Button variant="ghost" size="icon" className="size-9 shrink-0 rounded-full border bg-glass" onClick={toggleTheme} aria-label={dark ? "Switch to light mode" : "Switch to dark mode"} title={dark ? "Light mode" : "Dark mode"}>
              {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </Button>
            <Notifications />

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="rounded-full outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label="Open profile menu"
                >
                  <PersonAvatar name={data.user.name} className="size-9 bg-primary text-primary-foreground" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  <p className="text-sm font-semibold">{data.user.name}</p>
                  <p className="text-xs font-normal text-muted-foreground">{data.user.email}</p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => void navigate({ to: "/settings" })}>
                  <UserRound className="size-4" /> Profile & settings
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => void navigate({ to: "/assistant" })}>
                  <Sparkles className="size-4" /> AI Assistant
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => setSignedOut(true)}>
                  <LogOut className="size-4" /> Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </header>

          <main className="app-main mx-auto w-full max-w-[1480px] flex-1 px-4 pt-3 pb-8 lg:px-7">{children}</main>
        </div>
      </div>
      </div>
      <GlobalSearch open={searchOpen} setOpen={setSearchOpen} />
    </TooltipProvider>
  );
}

export function BootScreen() {
  return (
    <div className="grid min-h-screen place-items-center bg-background" role="status" aria-label="Loading TrueView">
      <div className="flex flex-col items-center gap-4">
        <div className="size-9 animate-spin rounded-full border-2 border-accent border-t-primary" />
        <p className="text-sm font-medium text-muted-foreground">Loading TrueView…</p>
      </div>
    </div>
  );
}
