"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight, LogOut, RefreshCw, Shield, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader } from "@/components/ui/loader";
import { cn } from "@/lib/utils";
import { setAdminFlag } from "@/lib/admin-flag";

type SessionRow = {
  id: string;
  name: string;
  createdAt: number;
  playerCount: number;
  hostId: string | null;
  createdByName: string | null;
  revealed: boolean;
};

const PAGE_SIZE = 10;

function formatWhen(ts: number) {
  if (!ts) return "—";
  try {
    return new Date(ts).toLocaleString();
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

  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [page, setPage] = useState(1);

  const selectedCount = selected.size;

  const sorted = useMemo(
    () => [...sessions].sort((a, b) => b.createdAt - a.createdAt),
    [sessions]
  );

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
      setAdminFlag(Boolean(data.authenticated));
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
      const data = (await res.json()) as { sessions: SessionRow[] };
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
      setAdminFlag(true);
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
    setAdminFlag(false);
    setSessions([]);
    setSelected(new Set());
    setPage(1);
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
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-sm rounded-2xl border border-slate-200/80 bg-white/90 p-8 shadow-lg backdrop-blur-xl dark:border-slate-800/80 dark:bg-slate-950/80"
        >
          <div className="mb-6 flex flex-col items-center gap-2 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-sky-500/15 text-sky-600 dark:text-sky-300">
              <Shield className="h-6 w-6" />
            </div>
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

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-50">
            Godmode
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            View and delete planning sessions.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={loadingList}
            onClick={() => void loadSessions()}
          >
            <RefreshCw className={cn("mr-1.5 h-4 w-4", loadingList && "animate-spin")} />
            Refresh
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={() => void handleLogout()}>
            <LogOut className="mr-1.5 h-4 w-4" />
            Logout
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white/80 px-4 py-3 dark:border-slate-800/80 dark:bg-slate-950/70">
        <div className="text-sm text-slate-600 dark:text-slate-300">
          {sessions.length} session{sessions.length === 1 ? "" : "s"}
          {selectedCount > 0 && (
            <span className="ml-2 font-medium text-sky-600 dark:text-sky-300">
              · {selectedCount} selected
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {confirmDelete ? (
            <>
              <span className="text-xs text-slate-500">
                Delete {selectedCount} session{selectedCount === 1 ? "" : "s"}?
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="border-rose-400/60 bg-rose-50 text-rose-600 hover:bg-rose-100 dark:border-rose-500/60 dark:bg-rose-500/10 dark:text-rose-300"
                disabled={deleting}
                onClick={() => void handleDeleteSelected()}
              >
                {deleting ? "Deleting…" : "Yes, delete"}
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
              disabled={selectedCount === 0}
              onClick={() => setConfirmDelete(true)}
            >
              <Trash2 className="mr-1.5 h-4 w-4" />
              Delete selected
            </Button>
          )}
        </div>
      </div>

      {listError && (
        <p className="text-sm text-rose-500 dark:text-rose-400">{listError}</p>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white/80 dark:border-slate-800/80 dark:bg-slate-950/70">
        {loadingList && sessions.length === 0 ? (
          <div className="flex justify-center py-16">
            <Loader label="Loading sessions…" size={80} />
          </div>
        ) : sorted.length === 0 ? (
          <div className="px-6 py-16 text-center text-sm text-slate-500 dark:text-slate-400">
            No sessions found.
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50/80 text-xs uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={pageAllSelected}
                        onChange={togglePage}
                        aria-label="Select all on this page"
                        className="h-4 w-4 rounded border-slate-300 accent-sky-500"
                      />
                    </th>
                    <th className="px-4 py-3 font-medium">Name</th>
                    <th className="px-4 py-3 font-medium">Created by</th>
                    <th className="px-4 py-3 font-medium">ID</th>
                    <th className="px-4 py-3 font-medium">Created</th>
                    <th className="px-4 py-3 font-medium">Players</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {pageRows.map((s) => (
                    <tr
                      key={s.id}
                      className="border-b border-slate-100 last:border-0 dark:border-slate-800/80"
                    >
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          checked={selected.has(s.id)}
                          onChange={() => toggleOne(s.id)}
                          aria-label={`Select ${s.name}`}
                          className="h-4 w-4 rounded border-slate-300 accent-sky-500"
                        />
                      </td>
                      <td className="max-w-[180px] truncate px-4 py-3 font-medium text-slate-900 dark:text-slate-50">
                        {s.name}
                      </td>
                      <td className="max-w-[140px] truncate px-4 py-3 text-slate-600 dark:text-slate-300">
                        {s.createdByName ?? "—"}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-500 dark:text-slate-400">
                        {s.id.length > 8 ? `${s.id.slice(0, 8)}…` : s.id}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600 dark:text-slate-300">
                        {formatWhen(s.createdAt)}
                      </td>
                      <td className="px-4 py-3 tabular-nums text-slate-600 dark:text-slate-300">
                        {s.playerCount}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={cn(
                            "inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold",
                            s.revealed
                              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                              : "bg-slate-500/10 text-slate-600 dark:text-slate-300"
                          )}
                        >
                          {s.revealed ? "Revealed" : "Voting"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 dark:border-slate-800">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Showing {rangeLabel} of {sorted.length}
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
                <span className="min-w-[5.5rem] text-center text-sm tabular-nums text-slate-600 dark:text-slate-300">
                  Page {currentPage} / {totalPages}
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

      {deleting && <Loader fullscreen label="Deleting sessions…" />}
    </main>
  );
}
