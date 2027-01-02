import type { Page } from "@playwright/test";

/** What a slow chip was asked for since the test last looked. */
export type Orders = {
  /** For every time it had to draw the Earth: how many dots that had along each side, compared with the canvas. */
  earth: number[];
  /** How many names, tokens and planes it had to draw. */
  others: number;
};

type Chip = { time: number; takeOrders: () => Orders };

/**
 * How fast this computer draws must not change what a test sees, least of all while others are running beside it. So the app
 * does not get to know it.
 */
export const hideChip = (page: Page) =>
  page.addInitScript(() => {
    WebGL2RenderingContext.prototype.fenceSync = () => null;
  });

/**
 * Makes the app believe that the graphics chip is this slow: it needs so many milliseconds to draw the Earth with all of its
 * dots, and less if there are fewer. As with a real one, everything waits for its turn, and the browser asks for no more
 * pictures while two of them are waiting.
 */
export const slowDownChip = (page: Page, time: number) =>
  page.addInitScript((time) => {
    const orders: Orders = { earth: [], others: 0 };
    const chip: Chip = {
      time,
      takeOrders() {
        const taken = { ...orders };
        Object.assign(orders, { earth: [], others: 0 });
        return taken;
      },
    };
    Object.assign(window, { chip });
    let busyUntil = 0;
    /** When the chip gets to them. */
    const fences = new WeakMap<WebGLSync, number>();
    /** Only the Earth's own program asks for a coast. */
    const earths = new WeakSet<WebGLProgram>();
    let isEarth = false;
    let across = 1;

    const graphics = WebGL2RenderingContext.prototype;
    const { getUniformLocation, useProgram, viewport, drawArrays, drawElements, fenceSync, getSyncParameter } =
      graphics;
    graphics.getUniformLocation = function (program, name) {
      if (name === "coast") earths.add(program);
      return getUniformLocation.call(this, program, name);
    };
    graphics.useProgram = function (program) {
      isEarth = program !== null && earths.has(program);
      useProgram.call(this, program);
    };
    graphics.viewport = function (x, y, width, height) {
      across = width / this.drawingBufferWidth;
      viewport.call(this, x, y, width, height);
    };
    graphics.drawArrays = function (...how) {
      if (isEarth) {
        busyUntil = Math.max(busyUntil, performance.now()) + chip.time * across ** 2;
        orders.earth.push(across);
      }
      drawArrays.apply(this, how);
    };
    graphics.drawElements = function (...how) {
      orders.others++;
      drawElements.apply(this, how);
    };
    graphics.fenceSync = function (...how) {
      const fence = fenceSync.apply(this, how);
      if (fence) fences.set(fence, busyUntil);
      return fence;
    };
    graphics.getSyncParameter = function (fence, name) {
      const isDone = performance.now() >= (fences.get(fence) ?? 0);
      return isDone ? getSyncParameter.call(this, fence, name) : this.UNSIGNALED;
    };

    const ask = window.requestAnimationFrame.bind(window);
    /** What is to be done before the next picture, each under its number. */
    const waiting = new Map<number, FrameRequestCallback>();
    let last = 0;
    let isAsked = false;
    const draw = (now: number) => {
      if (busyUntil - performance.now() > 2 * chip.time) return void ask(draw);
      isAsked = false;
      for (const [number, act] of [...waiting]) {
        // It may have been called off by the one before.
        if (!waiting.delete(number)) continue;
        act(now);
      }
    };
    window.requestAnimationFrame = (act) => {
      if (!isAsked) ask(draw);
      isAsked = true;
      waiting.set(++last, act);
      return last;
    };
    window.cancelAnimationFrame = (number) => void waiting.delete(number);
  }, time);

const chipIn = () => (window as unknown as { chip: Chip }).chip;

/** What the slow chip was asked for since the last time. */
export const takeOrders = (page: Page) => page.evaluate(`(${chipIn})().takeOrders()`) as Promise<Orders>;

/** From now on, the slow chip needs this long for the Earth. */
export const setChipTime = (page: Page, time: number) => page.evaluate(`(${chipIn})().time = ${time}`);
