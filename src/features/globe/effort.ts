/** How much work the Earth is for the graphics chip of this device. All times are in milliseconds. */
export type Effort = {
  /** How long each of the last pictures would have taken with all of its dots, the latest one last. */
  times: number[];
  /**
   * Whether that is too long for an Earth that hardly ever stands still. On such a device it is only drawn while the camera
   * moves, with fewer dots, and once more with all of them when the camera has come to rest.
   */
  isSlow: boolean;
};

/** One picture says little, because the chip also works for the rest of the page and for other programs. */
const ENOUGH = 7;
/** A chip that needs longer than this for a picture is too slow. Of that, it takes 5 to 10 until the page hears of it. */
const TOO_LONG = 30;
/** One that was too slow counts as fast again once it needs less than this. */
const SHORT = 20;
/** How long a picture may take while the globe moves. That leaves enough time for 60 in a second. */
const GOAL = 16;

export const newEffort = (isSlow: boolean): Effort => ({ times: [], isSlow });

const typicalOf = (times: number[]) => times.toSorted((a, b) => a - b)[Math.floor(times.length / 2)] ?? 0;

/** Takes note of how long a picture took that had this share of its dots, from 0 to 1. */
export function learn(effort: Effort, time: number, share: number) {
  effort.times = [...effort.times, time / share].slice(-ENOUGH);
  if (effort.times.length === ENOUGH) effort.isSlow = typicalOf(effort.times) > (effort.isSlow ? SHORT : TOO_LONG);
}

/** Which share of its dots the Earth gets while the camera moves, from 0 to 1. It never gets fewer than `least`. */
export function shareInMotion({ times, isSlow }: Effort, least: number): number {
  if (!isSlow) return 1;
  // As long as nothing is known about the chip, it should not have to do more than it can.
  const affordable = times.length ? GOAL / typicalOf(times) : least;
  return Math.min(Math.max(affordable, least), 1);
}

export type Timer = { begin: () => void; end: (share: number) => void };

/** Tells how long the chip works on the pictures of the Earth, one after another. */
export function newTimer(gl: WebGL2RenderingContext, tell: (time: number, share: number) => void): Timer {
  let isWaiting = false;
  let picture = { asked: 0, begun: 0 };
  return {
    /** Before a picture. The chip may still be busy with an earlier one. */
    begin() {
      if (isWaiting) return;
      const next = { asked: performance.now(), begun: Number.POSITIVE_INFINITY };
      picture = next;
      whenDone(gl, () => {
        next.begun = performance.now();
      });
    },
    /** After it, with the share of its dots that the Earth was drawn with, or 0 if it was not drawn again. */
    end(share) {
      if (isWaiting || !share) return;
      isWaiting = true;
      whenDone(gl, () => {
        isWaiting = false;
        const now = performance.now();
        const time = now - picture.begun;
        // A device may hide that it has no chip. Then the page hears of the beginning only at the end.
        tell(time > 1 ? time : now - picture.asked, share);
      });
    },
  };
}

/** Waits until the chip has done everything that it has been asked for so far. */
function whenDone(gl: WebGL2RenderingContext, act: () => void) {
  const done = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  // The graphics are gone.
  if (!done) return;
  // Otherwise some browsers collect everything for a picture, and hand it over at its end.
  gl.flush();
  const look = () => {
    if (gl.isContextLost()) return;
    if (gl.getSyncParameter(done, gl.SYNC_STATUS) !== gl.SIGNALED) return void setTimeout(look, 4);
    gl.deleteSync(done);
    act();
  };
  setTimeout(look);
}

/** Without it, the processor draws everything. */
export function hasGraphicsHardware(): boolean {
  const gl = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
  if (!gl) return false;
  // Not every browser says so by itself. Some keep the name to themselves until they are asked for it in this way.
  const name = gl.getParameter(gl.RENDERER);
  const info = name === "WebKit WebGL" ? gl.getExtension("WEBGL_debug_renderer_info") : null;
  const fullName = String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : name);
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  return !/swiftshader|llvmpipe|softpipe|software|basic render/i.test(fullName);
}
