import { beforeEach, expect, it } from "vitest";
import { type Change, put, take } from "@/domain/changes";
import { createSaver, type Saver } from "@/storage/saver";
import { aVisit, aWish } from "./records";

/** Each write waits until the test lets it pass or refuses it. */
let writes: { changes: Change[]; pass: () => void; refuse: () => void }[];
let results: unknown[];
let saver: Saver;

const refusal = new Error("The disk is full");
const settled = () => new Promise((resolve) => setTimeout(resolve));
const note = (text: string) => put("visits", aVisit({ note: text }));
const written = () => writes.map(({ changes }) => changes);

beforeEach(() => {
  writes = [];
  results = [];
  saver = createSaver(
    (changes) =>
      new Promise((resolve, reject) => writes.push({ changes, pass: resolve, refuse: () => reject(refusal) })),
    (result) => results.push(result),
  );
});

it("hands every change over at once, even while others are on their way, because the page may be about to go", async () => {
  saver.save([note("R")]);
  saver.save([note("Ra")]);
  // The first letter alone is not all.
  writes[0]?.pass();
  await settled();
  expect(results).toEqual([]);
  expect(saver.isIdle()).toBe(false);

  // What is not known to be written goes along again.
  saver.save([put("wishes", aWish())]);
  expect(written()).toEqual([[note("R")], [note("Ra")], [note("Ra"), put("wishes", aWish())]]);
  writes[2]?.pass();
  await settled();
  expect(results).toEqual([null]);
  expect(saver.isIdle()).toBe(true);
});

it("keeps what was refused, and writes it together with the next change", async () => {
  saver.save([note("Rain."), take("visits", "visit-2")]);
  writes[0]?.refuse();
  await settled();
  expect(results).toEqual([refusal]);
  expect(saver.isIdle()).toBe(false);
  expect(writes).toHaveLength(1);

  saver.save([put("wishes", aWish())]);
  expect(writes[1]?.changes).toEqual([note("Rain."), take("visits", "visit-2"), put("wishes", aWish())]);
  writes[1]?.pass();
  await settled();
  expect(results).toEqual([refusal, null]);
  expect(saver.isIdle()).toBe(true);
});

it("does not let something that was refused replace what is newer", async () => {
  saver.save([note("Old")]);
  saver.save([note("New")]);
  writes[0]?.refuse();
  await settled();
  // The newer one is on its way, so nothing is lost yet.
  expect(results).toEqual([]);
  writes[1]?.refuse();
  await settled();
  expect(results).toEqual([refusal]);
  saver.save([]);
  expect(writes[2]?.changes).toEqual([note("New")]);
});

it("tries again when asked, even without a new change", async () => {
  saver.save([note("Rain.")]);
  writes[0]?.refuse();
  await settled();
  saver.save([]);
  writes[1]?.refuse();
  await settled();
  saver.save([]);
  writes[2]?.pass();
  await settled();
  expect(written()).toEqual([[note("Rain.")], [note("Rain.")], [note("Rain.")]]);
  expect(results).toEqual([refusal, refusal, null]);
});
