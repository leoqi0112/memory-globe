import { useAtlas } from "./atlas-store";
import { exportAtlas } from "./export-atlas";
import { TextButton } from "./text-button";

/** Says that the storage has refused the latest changes, and offers two ways to keep them. */
export function UnsavedNotice() {
  const { atlas, unreadable, retry } = useAtlas();
  return (
    <div role="alert" className="border-notice border-l-2 pl-3 text-[0.8125rem] leading-5">
      <p>Your latest changes could not be saved. If you close this page now, they are gone.</p>
      <div className="mt-1 flex gap-6">
        <TextButton onClick={retry} className="text-paper underline underline-offset-4">
          Try again
        </TextButton>
        <TextButton
          onClick={() => exportAtlas({ atlas, unreadable })}
          className="text-paper underline underline-offset-4"
        >
          Export them
        </TextButton>
      </div>
    </div>
  );
}
