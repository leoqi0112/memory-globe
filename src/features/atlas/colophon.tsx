import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { type Atlas, shareOfSamples } from "@/domain/atlas";
import { type Change, isSample, summarise, undoing, withoutSamples } from "@/domain/changes";
import { lacking, readBackup } from "@/storage/backup";
import { useAtlas } from "./atlas-store";
import { Button } from "./button";
import { exportAtlas } from "./export-atlas";

/** The end of the list: where this atlas is kept, and what can be done with it as a whole. */
export function Colophon() {
  const { storage, atlas, unreadable, change } = useAtlas();
  /** What has happened, and what undoes it. That is only offered for as long as nothing else has changed since. */
  const [news, setNews] = useState<{ text: string; undo?: { changes: Change[]; after: Atlas } } | null>(null);
  const picker = useRef<HTMLInputElement>(null);
  const buttons = useRef<HTMLDivElement>(null);
  const undo = useRef<HTMLButtonElement>(null);
  if (storage !== "saved" && storage !== "temporary") return null;

  function make(changes: Change[], text: string) {
    const back = undoing(changes, useAtlas.getState().atlas);
    flushSync(() => {
      change(changes);
      setNews({ text, undo: { changes: back, after: useAtlas.getState().atlas } });
    });
    // It may have moved out of sight, below cities that have just been added.
    undo.current?.focus();
  }

  function takeBack(changes: Change[]) {
    flushSync(() => {
      change(changes);
      setNews(null);
    });
    // The button that had the focus is gone.
    buttons.current?.querySelector("button")?.focus();
  }

  async function bringIn(file: File) {
    const text = await file.text().catch(() => "");
    const backup = readBackup(text);
    if (backup === "foreign") return setNews({ text: `“${file.name}” is not an atlas from Memory Globe.` });
    if (backup === "newer") return setNews({ text: `“${file.name}” comes from a newer version of Memory Globe.` });
    const changes = lacking(useAtlas.getState().atlas, backup.atlas);
    const lost = Object.values(backup.unreadable).flat().length;
    const rest = lost > 0 ? ` ${lost} ${lost === 1 ? "entry" : "entries"} could not be read.` : "";
    if (changes.length > 0) make(changes, `Added ${summarise(changes)}.${rest}`);
    else setNews({ text: `Nothing in “${file.name}” is new.${rest}` });
  }

  function takeOut() {
    const hasOwn = [...Object.values(atlas), ...Object.values(unreadable)].flat().some((record) => !isSample(record));
    if (hasOwn) exportAtlas({ atlas, unreadable });
    setNews(hasOwn ? null : { text: "There is nothing to export yet. Samples are left out." });
  }

  return (
    <footer className="mx-4 mt-3 border-line border-t pt-4 pb-2 text-[0.8125rem] text-faint leading-relaxed">
      {storage === "saved" && (
        <p className="text-pretty">
          Saved only in this browser, for {location.host}. Browsers can clear what they save, so export a copy now and
          then.
        </p>
      )}
      <div ref={buttons} className="mt-3 flex flex-wrap gap-2 text-paper">
        <Button icon="save" onClick={takeOut}>
          Export
        </Button>
        <Button icon="load" onClick={() => picker.current?.click()}>
          Import
        </Button>
        {shareOfSamples(atlas) !== "none" && (
          <Button icon="bin" onClick={() => make(withoutSamples(atlas), "The samples are gone.")}>
            Remove the samples
          </Button>
        )}
      </div>
      <input
        ref={picker}
        type="file"
        accept=".json,application/json"
        aria-label="A file to import"
        hidden
        onChange={({ target }) => {
          const [file] = target.files ?? [];
          if (file) void bringIn(file);
          // So that the same file can be chosen again.
          target.value = "";
        }}
      />
      {/* Always present, because screen readers announce a change to a region but not the arrival of a new one. */}
      <p role="status" className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-muted">
        {news && <span className="wrap-anywhere">{news.text}</span>}
        {news?.undo?.after === atlas && (
          <Button
            ref={undo}
            icon="undo"
            onClick={() => news.undo && takeBack(news.undo.changes)}
            className="text-paper"
          >
            Undo
          </Button>
        )}
      </p>
    </footer>
  );
}
