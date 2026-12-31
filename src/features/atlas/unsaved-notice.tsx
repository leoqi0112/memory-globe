import { useAtlas } from "./atlas-store";
import { Button } from "./button";
import { exportAtlas } from "./export-atlas";

/** Says that the storage has refused the latest changes, and offers two ways to keep them. */
export function UnsavedNotice() {
  const { atlas, unreadable, retry } = useAtlas();
  return (
    <div role="alert" className="border-notice border-l-4 pl-3 text-[0.8125rem] leading-snug">
      <p>Your latest changes could not be saved. If you close this page now, they are gone.</p>
      <div className="mt-2 mb-1 flex flex-wrap gap-2">
        <Button icon="repeat" onClick={retry}>
          Try again
        </Button>
        <Button icon="save" onClick={() => exportAtlas({ atlas, unreadable })}>
          Export them
        </Button>
      </div>
    </div>
  );
}
