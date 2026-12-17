import { useEffect, useRef } from "react";

// Calls `refresh` every `intervalMs` while the tab is visible, and once right
// away when the user comes back to the tab, so teammates' changes show up
// without a reload. The API runs as serverless functions, which cannot hold
// a WebSocket or SSE connection open, so the client polls instead.
export const usePolling = (refresh, intervalMs) => {
    // Always call the latest callback without restarting the timer
    const refreshRef = useRef(refresh);
    useEffect(() => {
        refreshRef.current = refresh;
    }, [refresh]);

    useEffect(() => {
        const tick = () => {
            if (document.visibilityState === "visible") refreshRef.current();
        };
        const timer = setInterval(tick, intervalMs);
        document.addEventListener("visibilitychange", tick);
        return () => {
            clearInterval(timer);
            document.removeEventListener("visibilitychange", tick);
        };
    }, [intervalMs]);
};
