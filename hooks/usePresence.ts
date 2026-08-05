"use client";

/**
 * Heartbeat while the tab is visible so disconnected players can be pruned.
 */

import { useEffect, useRef } from "react";
import { sendPresence } from "@/services/sessions";

const HEARTBEAT_MS = 15_000;

export function usePresence(
  sessionId: string | undefined,
  playerId: string | undefined
) {
  const busy = useRef(false);

  useEffect(() => {
    if (!sessionId || !playerId) return;

    async function beat() {
      if (busy.current) return;
      if (typeof document !== "undefined" && document.visibilityState === "hidden") {
        return;
      }
      busy.current = true;
      try {
        await sendPresence(sessionId!, playerId!);
      } catch {
        // ignore transient errors
      } finally {
        busy.current = false;
      }
    }

    void beat();
    const id = window.setInterval(beat, HEARTBEAT_MS);

    function onVis() {
      if (document.visibilityState === "visible") void beat();
    }
    document.addEventListener("visibilitychange", onVis);

    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [sessionId, playerId]);
}
