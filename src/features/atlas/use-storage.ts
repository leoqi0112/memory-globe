import { useEffect } from "react";
import { useAtlas } from "./atlas-store";

/** Keeps the page in step with the storage: opens it, looks for what other tabs have saved, and guards what is not. */
export function useStorage() {
  const { open, refresh, isUnsaved } = useAtlas();

  useEffect(() => {
    void open();
  }, [open]);

  useEffect(() => {
    const look = () => void (document.visibilityState === "visible" && refresh());
    // The first when someone comes back to this tab, the second when to a window that was in sight all along.
    document.addEventListener("visibilitychange", look);
    window.addEventListener("focus", look);
    return () => {
      document.removeEventListener("visibilitychange", look);
      window.removeEventListener("focus", look);
    };
  }, [refresh]);

  useEffect(() => {
    if (!isUnsaved) return;
    // The browser then asks whether to leave the page.
    const hold = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", hold);
    return () => window.removeEventListener("beforeunload", hold);
  }, [isUnsaved]);
}
