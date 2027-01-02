"use client";

import { useAtlas } from "@/features/atlas/atlas-store";
import { Button } from "@/features/atlas/button";
import { exportAtlas, hasOwn } from "@/features/atlas/export-atlas";
import { useStorage } from "@/features/atlas/use-storage";

/** What there is to see when a screen fails in a way that nobody has thought of. The atlas itself is still there. */
export default function Failure() {
  useStorage();
  const { storage, atlas, unreadable, isUnsaved } = useAtlas();
  const hasAny = hasOwn({ atlas, unreadable });
  // The samples come back by themselves. Without anything else there is nothing to lose, and nothing to export.
  const isSafe = !hasAny || (!isUnsaved && storage !== "temporary");
  return (
    <main className="grid h-dvh place-items-center overflow-y-auto p-6">
      <div role="alert" className="grid max-w-sm justify-items-center gap-6 text-center">
        <div className="grid gap-3">
          <h1 className="display text-balance text-2xl leading-tight">Something went wrong.</h1>
          <p className="text-balance text-[0.9375rem] text-muted leading-relaxed">
            {isSafe
              ? "What you have recorded is safe in this browser. Reload the page to go on."
              : "Your latest changes could not be saved. If you reload the page before you export them, they are gone."}
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          <Button icon="repeat" isMain={isSafe} onClick={() => location.reload()}>
            Reload the page
          </Button>
          {hasAny && (
            <Button icon="save" isMain={!isSafe} onClick={() => exportAtlas({ atlas, unreadable })}>
              Export my atlas
            </Button>
          )}
        </div>
      </div>
    </main>
  );
}
