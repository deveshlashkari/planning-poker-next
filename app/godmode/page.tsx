"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import { ChevronLeft, ChevronRight, LogOut, RefreshCw, Search, Trash2 } from "lucide-react";
import type { SessionListItem } from "@/app/api/sessions/store";
import { SessionDetailsPanel } from "@/components/godmode/session-details";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader } from "@/components/ui/loader";
import { cn } from "@/lib/utils";
import { FloatingThemeToggle, ThemeToggle } from "@/components/theme-toggle";

const PAGE_SIZE = 10;

function formatWhen(ts: number) {
  if (!ts) return "—";
  try {
    return new Date(ts).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
  } catch {
    return "—";
  }
}

export default function GodmodePage() {
  const [checking, setChecking] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const [sessions, setSessions] = useState<SessionListItem[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);

  const selectedCount = selected.size;

  const sorted = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sessions
      .filter((s) => [s.name, s.createdByName ?? "", s.id].some((t) => t.toLowerCase().includes(q)))
      .sort((a, b) => b.createdAt - a.createdAt);
  }, [sessions, query]);

  const closeDetails = useCallback(() => setOpenId(null), []);
  const handleUnauthorized = useCallback(() => {
    setOpenId(null);
    setAuthenticated(false);
  }, []);

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);

  const pageRows = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return sorted.slice(start, start + PAGE_SIZE);
  }, [sorted, currentPage]);

  const pageAllSelected =
    pageRows.length > 0 && pageRows.every((s) => selected.has(s.id));

  const rangeLabel = useMemo(() => {
    if (sorted.length === 0) return "0–0";
    const start = (currentPage - 1) * PAGE_SIZE + 1;
    const end = Math.min(currentPage * PAGE_SIZE, sorted.length);
    return `${start}–${end}`;
  }, [sorted.length, currentPage]);

  const checkAuth = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/me", { credentials: "include" });
      const data = (await res.json()) as { authenticated?: boolean };
      setAuthenticated(Boolean(data.authenticated));
      return Boolean(data.authenticated);
    } catch {
      setAuthenticated(false);
      return false;
    } finally {
      setChecking(false);
    }
  }, []);

  const loadSessions = useCallback(async () => {
    setLoadingList(true);
    setListError(null);
    try {
      const res = await fetch("/api/admin/sessions", { credentials: "include" });
      if (res.status === 401) {
        setAuthenticated(false);
        setSessions([]);
        return;
      }
      if (!res.ok) throw new Error("Failed to load sessions");
      const data = (await res.json()) as { sessions: SessionListItem[] };
      setSessions(data.sessions ?? []);
      setSelected(new Set());
      setPage(1);
    } catch {
      setListError("Could not load sessions.");
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    void (async () => {
      const ok = await checkAuth();
      if (ok) await loadSessions();
    })();
  }, [checkAuth, loadSessions]);

  // Keep page in range after deletes
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (loggingIn) return;
    setLoggingIn(true);
    setLoginError(null);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setLoginError(data.error ?? "Login failed");
        return;
      }
      setPassword("");
      setAuthenticated(true);
      await loadSessions();
    } catch {
      setLoginError("Login failed");
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/admin/logout", { method: "POST", credentials: "include" });
    setAuthenticated(false);
    setSessions([]);
    setSelected(new Set());
    setPage(1);
    setOpenId(null);
  }

  function toggleOne(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function togglePage() {
    setSelected((prev) => {
      const next = new Set(prev);
      if (pageAllSelected) {
        for (const row of pageRows) next.delete(row.id);
      } else {
        for (const row of pageRows) next.add(row.id);
      }
      return next;
    });
  }

  async function handleDeleteSelected() {
    if (selectedCount === 0 || deleting) return;
    setDeleting(true);
    try {
      const res = await fetch("/api/admin/sessions", {
        method: "DELETE",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: [...selected] }),
      });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      if (!res.ok) throw new Error("Delete failed");
      setConfirmDelete(false);
      await loadSessions();
    } catch {
      setListError("Delete failed. Try again.");
    } finally {
      setDeleting(false);
    }
  }

  if (checking) {
    return (
      <main className="flex flex-1 items-center justify-center">
        <Loader label="Checking access…" />
      </main>
    );
  }

  if (!authenticated) {
    return (
      <main className="flex flex-1 items-center justify-center px-4 py-16">
        <FloatingThemeToggle />
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-sm rounded-3xl bg-white p-8 shadow-2xl shadow-violet-950/10 dark:bg-slate-900"
        >
          <div className="mb-6 flex flex-col items-center gap-2 text-center">
            <span
              aria-hidden
              className="card-back mb-2 flex h-16 w-12 -rotate-6 items-center justify-center rounded-xl text-2xl text-white shadow-lg shadow-violet-600/30"
            >
              ♠
            </span>
            <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-50">
              Godmode
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Enter the admin password to continue.
            </p>
          </div>

          <form className="flex flex-col gap-4" onSubmit={handleLogin}>
            <label className="flex flex-col gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
              Password
              <Input
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-11"
                placeholder="Admin password"
              />
            </label>
            {loginError && (
              <p className="text-sm text-rose-500 dark:text-rose-400">{loginError}</p>
            )}
            <Button type="submit" disabled={loggingIn} className="h-11 w-full">
              {loggingIn ? "Signing in…" : "Enter godmode"}
            </Button>
          </form>
        </motion.div>
        {loggingIn && <Loader fullscreen label="Signing in…" />}
      </main>
    );
  }

  const knownRounds = sessions.reduce((sum, s) => sum + (s.roundCount ?? 0), 0);

  return (
    <MotionConfig reducedMotion="user">
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-5 sm:px-6">
        <header className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              aria-hidden
              className="card-back flex h-10 w-8 shrink-0 -rotate-6 items-center justify-center rounded-lg text-lg text-white shadow-md shadow-violet-600/30"
            >
              ♠
            </span>
            <h1 className="text-xl font-bold">Godmode</h1>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={loadingList}
              aria-label="Refresh"
              onClick={() => void loadSessions()}
            >
              <RefreshCw className={cn("h-4 w-4 sm:mr-1.5", loadingList && "animate-spin")} />
              <span className="hidden sm:inline">Refresh</span>
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-label="Log out"
              onClick={() => void handleLogout()}
            >
              <LogOut className="h-4 w-4 sm:mr-1.5" />
              <span className="hidden sm:inline">Log out</span>
            </Button>
            <ThemeToggle />
          </div>
        </header>

        <section className="relative overflow-hidden rounded-3xl bg-violet-600 px-6 py-7 text-white sm:px-8">
          <span aria-hidden className="absolute -right-8 -top-10 h-36 w-36 rounded-full bg-amber-400" />
          <span aria-hidden className="absolute -bottom-12 right-24 hidden h-28 w-28 rounded-t-full bg-rose-400 sm:block" />
          <dl className="relative flex gap-10 sm:gap-16">
            <div>
              <dd className="text-4xl font-bold tabular-nums sm:text-5xl">{sessions.length}</dd>
              <dt className="mt-1 text-sm text-violet-100">{sessions.length === 1 ? "session" : "sessions"}</dt>
            </div>
            <div>
              <dd className="text-4xl font-bold tabular-nums sm:text-5xl">{knownRounds}</dd>
              <dt className="mt-1 text-sm text-violet-100">rounds recorded</dt>
            </div>
          </dl>
        </section>

        <div className="flex flex-wrap items-center gap-3">
          <label className="relative min-w-0 flex-1 basis-60">
            <span className="sr-only">Search sessions</span>
            <Search
              aria-hidden
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
            />
            <Input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search by name, creator or ID"
              className="h-11 bg-white pl-10"
            />
          </label>
          {selectedCount > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-slate-600 dark:text-slate-300">
                {confirmDelete
                  ? `Delete ${selectedCount} and all their history?`
                  : `${selectedCount} selected`}
              </span>
              {confirmDelete ? (
                <>
                  <Button
                    type="button"
                    size="sm"
                    className="bg-rose-600 text-white hover:bg-rose-500"
                    disabled={deleting}
                    onClick={() => void handleDeleteSelected()}
                  >
                    Yes, delete
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={deleting}
                    onClick={() => setConfirmDelete(false)}
                  >
                    Cancel
                  </Button>
                </>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="border-rose-400/60 text-rose-600 hover:bg-rose-50 dark:border-rose-500/60 dark:text-rose-300 dark:hover:bg-rose-500/10"
                  onClick={() => setConfirmDelete(true)}
                >
                  <Trash2 className="mr-1.5 h-4 w-4" />
                  Delete
                </Button>
              )}
            </div>
          )}
        </div>

        {listError && <p className="text-sm text-rose-600 dark:text-rose-400">{listError}</p>}

        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          {loadingList && sessions.length === 0 ? (
            <div className="flex justify-center py-20">
              <Loader label="Loading sessions…" size={80} />
            </div>
          ) : sorted.length === 0 ? (
            <p className="px-6 py-20 text-center text-sm text-slate-600 dark:text-slate-400">
              {sessions.length === 0 ? "No sessions yet." : "No sessions match your search."}
            </p>
          ) : (
            <>
              <div className="flex items-center gap-4 border-b border-slate-200 px-4 py-2.5 text-xs font-medium text-slate-600 dark:border-slate-800 dark:text-slate-400">
                <input
                  type="checkbox"
                  checked={pageAllSelected}
                  onChange={togglePage}
                  aria-label="Select all on this page"
                  className="h-4 w-4 shrink-0 accent-violet-600"
                />
                <span className="flex-1">Session</span>
                <span className="hidden w-40 md:block">Created</span>
                <span className="hidden w-16 text-right sm:block">Players</span>
                <span className="hidden w-16 text-right sm:block">Rounds</span>
                <span className="w-20 text-right">Status</span>
                <span className="w-4" />
              </div>
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {pageRows.map((s) => (
                  <li
                    key={s.id}
                    className="group relative flex items-center gap-4 px-4 py-3 transition-colors hover:bg-violet-50 dark:hover:bg-violet-500/10"
                  >
                    <input
                      type="checkbox"
                      checked={selected.has(s.id)}
                      onChange={() => toggleOne(s.id)}
                      aria-label={`Select ${s.name}`}
                      className="relative z-10 h-4 w-4 shrink-0 accent-violet-600"
                    />
                    <div className="min-w-0 flex-1">
                      {/* Stretched over the whole row */}
                      <button
                        type="button"
                        onClick={() => setOpenId(s.id)}
                        className="block max-w-full truncate text-left font-semibold after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-violet-500"
                      >
                        {s.name}
                      </button>
                      <p className="truncate text-xs text-slate-600 dark:text-slate-400">
                        {s.createdByName ? `by ${s.createdByName}` : "No host yet"}
                        <span className="sm:hidden">
                          {" "}· {s.playerCount} here · {s.roundCount ?? "–"} rounds
                        </span>
                      </p>
                    </div>
                    <span className="hidden w-40 text-sm text-slate-600 dark:text-slate-300 md:block">
                      {formatWhen(s.createdAt)}
                    </span>
                    <span className="hidden w-16 text-right text-sm tabular-nums sm:block">{s.playerCount}</span>
                    <span
                      className="hidden w-16 text-right text-sm tabular-nums sm:block"
                      title={s.roundCount == null ? "From before rounds were recorded" : undefined}
                    >
                      {s.roundCount ?? "–"}
                    </span>
                    <span
                      className={cn(
                        "w-20 text-right text-xs font-semibold",
                        s.revealed
                          ? "text-emerald-700 dark:text-emerald-300"
                          : "text-slate-600 dark:text-slate-400"
                      )}
                    >
                      {s.playerCount === 0 ? "Empty" : s.revealed ? "Revealed" : "Voting"}
                    </span>
                    <ChevronRight
                      aria-hidden
                      className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5"
                    />
                  </li>
                ))}
              </ul>

              <div className="flex items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 dark:border-slate-800">
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {rangeLabel} of {sorted.length}
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={currentPage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    aria-label="Previous page"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <span className="text-center text-sm tabular-nums text-slate-600 dark:text-slate-300">
                    {currentPage} / {totalPages}
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={currentPage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    aria-label="Next page"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </>
          )}
        </div>

        <AnimatePresence>
          {openId && (
            <SessionDetailsPanel
              key={openId}
              sessionId={openId}
              onClose={closeDetails}
              onUnauthorized={handleUnauthorized}
            />
          )}
        </AnimatePresence>
        {deleting && <Loader fullscreen label="Deleting sessions…" />}
      </main>
    </MotionConfig>
  );
}
