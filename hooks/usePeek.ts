"use client";

/**
 * usePeek — hidden, admin-only preview of unrevealed votes.
 *
 * - Does nothing (no listeners, no network) unless this browser has logged in
 *   to /godmode before (localStorage hint) AND the server confirms the admin
 *   cookie is still valid.
 * - Toggle with Alt+Shift+P. Off by default so screen shares stay safe.
 * - Votes come from the admin-gated /peek endpoint; they are never part of
 *   the public session document.
 */

import { useEffect, useMemo, useState } from "react";
import type { Session } from "@/app/api/sessions/store";
import { hasAdminFlag, setAdminFlag } from "@/lib/admin-flag";

export function usePeek(
  sessionId: string | undefined,
  session: Session | null
): Record<string, string> | undefined {
  const [isAdmin, setIsAdmin] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [votes, setVotes] = useState<Record<string, string>>({});

  // Verify admin once per session page (only if the local hint exists)
  useEffect(() => {
    if (!hasAdminFlag()) return;
    let cancelled = false;
    fetch("/api/admin/me", { credentials: "include" })
      .then((r) => r.json())
      .then((d: { authenticated?: boolean }) => {
        if (cancelled) return;
        const ok = Boolean(d.authenticated);
        setIsAdmin(ok);
        if (!ok) setAdminFlag(false);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  // Hidden toggle (only registered for admins)
  useEffect(() => {
    if (!isAdmin) return;
    function onKey(e: KeyboardEvent) {
      if (e.altKey && e.shiftKey && !e.ctrlKey && !e.metaKey && e.code === "KeyP") {
        e.preventDefault();
        setEnabled((v) => !v);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isAdmin]);

  // Refetch whenever who-has-voted changes (driven by the public snapshot)
  const signature = useMemo(() => {
    if (!session) return "";
    return `${session.revealed ? 1 : 0}:${session.players
      .filter((p) => p.hasVoted || p.vote != null)
      .map((p) => `${p.id}@${p.votedAt ?? 0}`)
      .sort()
      .join(",")}`;
  }, [session]);

  const revealed = session?.revealed ?? false;

  useEffect(() => {
    if (!isAdmin || !enabled || !sessionId || revealed) return;
    let cancelled = false;
    fetch(`/api/sessions/${sessionId}/peek`, {
      credentials: "include",
      cache: "no-store",
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { votes?: Record<string, string> } | null) => {
        if (!cancelled && d?.votes) setVotes(d.votes);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isAdmin, enabled, sessionId, revealed, signature]);

  if (!isAdmin || !enabled || revealed) return undefined;
  return votes;
}
