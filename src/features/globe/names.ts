import type { ExpressionSpecification } from "maplibre-gl";
import type { City } from "@/domain/city";
import type { CityId } from "@/domain/ids";
import type { Leg } from "./routes";
import { vectorOf } from "./sphere";
import { type Frame, locate, type Point, piecesOf, type Viewpoint } from "./view";

/** The second font has the few letters that are missing from the first. */
export const FONT = ["Paytone One", "Nunito"];
/** The size of the letters in pixels. */
export const LETTERS = 15;
/** Their dark edge makes a name a little larger on all sides. */
const EDGE = 2.5;
/**
 * How far a name is from the middle of its token, in letters. The chosen city has a ring around it. A little closer, and
 * MapLibre would leave out every name above or below its token, because it counts more than the letters themselves.
 */
const DISTANCE = 1.05;
const DISTANCE_WHEN_CHOSEN = 1.55;
/** How far names keep away from the middle of another token or of the ring, in pixels. That leaves a gap beside them. */
const TOKEN = 12;
const RING = 19;

type Side = {
  name: string;
  /** The point of the name that lies next to the token. */
  anchor: string;
  across: number;
  down: number;
  /** How much worse than the best side it looks. That is little compared with a line through the name. */
  cost: number;
};

/** Where a name can stand beside its token. */
const SIDES: Side[] = [
  { name: "right", anchor: "left", across: 1, down: 0, cost: 0 },
  { name: "left", anchor: "right", across: -1, down: 0, cost: 1.5 },
  { name: "below", anchor: "top", across: 0, down: 1, cost: 2 },
  { name: "above", anchor: "bottom", across: 0, down: -1, cost: 2.5 },
];

const everyOrderOf = (sides: Side[]): Side[][] =>
  sides.length === 0
    ? [[]]
    : sides.flatMap((side) => everyOrderOf(sides.filter((other) => other !== side)).map((rest) => [side, ...rest]));

const inWords = (sides: Side[]) => sides.map(({ name }) => name).join(" ");

/**
 * Lets MapLibre put a name on the side that its city asks for, or on the first of several where it covers neither another
 * name nor a token. It cannot take a list from the data of a city, so all of them are in the style, and a city only says
 * which one it needs.
 */
export function besideToken(): ExpressionSpecification {
  const at = (distance: number) => {
    const anchors = (sides: Side[]) =>
      sides.flatMap(({ anchor, across, down }) => [anchor, [across * distance, down * distance]]);
    const lists = [...SIDES.map((side) => [side]), ...everyOrderOf(SIDES)];
    const cases = lists.flatMap((sides) => [inWords(sides), ["literal", anchors(sides)]]);
    // The types of MapLibre only know a match with a fixed number of cases.
    return ["match", ["get", "sides"], ...cases, ["literal", anchors(SIDES)]] as unknown as ExpressionSpecification;
  };
  return ["case", ["get", "chosen"], at(DISTANCE_WHEN_CHOSEN), at(DISTANCE)];
}

/** The lines cover the window in squares of this many pixels. */
const SQUARE = 5;
const squareAt = ({ x, y }: Point) => Math.round(x / SQUARE) * 100_000 + Math.round(y / SQUARE);

/** Which squares of the window the lines of these legs touch. */
export function squaresUnder(legs: Leg[], view: Viewpoint, { width, height }: Frame): Set<number> {
  const squares = new Set<number>();
  for (const { from, to } of legs.flatMap((leg) => piecesOf(leg, view))) {
    if (Math.max(from.x, to.x) < 0 || Math.min(from.x, to.x) > width) continue;
    if (Math.max(from.y, to.y) < 0 || Math.min(from.y, to.y) > height) continue;
    const steps = Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / SQUARE) || 1;
    for (let i = 0; i <= steps; i++)
      squares.add(squareAt({ x: from.x + ((to.x - from.x) * i) / steps, y: from.y + ((to.y - from.y) * i) / steps }));
  }
  return squares;
}

/** The mark of a city and its name: how long that is in pixels, or 0 without one, and whether there is a ring around it. */
export type Label = { city: City; length: number; isChosen: boolean };

type Rect = { left: number; top: number; right: number; bottom: number };

const around = ({ x, y }: Point, width: number, height: number): Rect => ({
  ...{ left: x - width / 2, right: x + width / 2 },
  ...{ top: y - height / 2, bottom: y + height / 2 },
});

const areApart = (a: Rect, b: Rect) => a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top;

function rectOfName(token: Point, { across, down }: Side, { length, isChosen }: Label): Rect {
  const distance = (isChosen ? DISTANCE_WHEN_CHOSEN : DISTANCE) * LETTERS;
  const middle = { x: token.x + across * (distance + length / 2), y: token.y + down * (distance + LETTERS / 2) };
  return around(middle, length + 2 * EDGE, LETTERS + 2 * EDGE);
}

/** Points all over a rectangle, up to its very edges, and no further apart than the squares. */
function pointsIn({ left, top, right, bottom }: Rect): Point[] {
  const steps = (from: number, to: number) =>
    Array.from({ length: Math.ceil((to - from) / SQUARE) + 1 }, (_, i) => Math.min(from + i * SQUARE, to));
  const across = steps(left, right);
  return steps(top, bottom).flatMap((y) => across.map((x) => ({ x, y })));
}

/** The sides from the best to the worst, for a name that comes by on a globe that moves: away from these lines. */
export function sidesInPassing(label: Label, lines: Set<number>, view: Viewpoint): string {
  const token = locate(vectorOf(label.city), view);
  if (!token) return inWords(SIDES);
  const troubleOn = (side: Side) =>
    side.cost + pointsIn(rectOfName(token, side, label)).filter((point) => lines.has(squareAt(point))).length;
  const sorted = SIDES.map((side) => ({ side, trouble: troubleOn(side) })).toSorted((a, b) => a.trouble - b.trouble);
  return inWords(sorted.map(({ side }) => side));
}

/** Worse than any number of lines: to cover another name or a token. And even worse: to be cut off. */
const COVERS = 10_000;
const CUT_OFF = 100_000;

/**
 * The one side for each name on a globe that is at rest, the most important names first: where it is whole, covers neither
 * another name nor a token, and is as far as possible away from the lines. If there were several sides to choose from,
 * MapLibre would leave a name where it was in the view before, however bad that place has become. `isWhole` is false where
 * a window would cover a part of the name on every side.
 */
export function sidesAtRest(
  labels: Label[],
  lines: Set<number>,
  view: Viewpoint,
  frame: Frame,
): Map<CityId, { side: string; isWhole: boolean }> {
  const seen = labels.flatMap((label) => {
    const token = locate(vectorOf(label.city), view);
    const size = 2 * (label.isChosen ? RING : TOKEN);
    return token ? [{ label, token, mark: around(token, size, size) }] : [];
  });
  const free = {
    left: frame.left,
    top: frame.top,
    right: frame.width - frame.right,
    bottom: frame.height - frame.bottom,
  };
  const taken = seen.map(({ mark }) => mark);
  const sides = new Map<CityId, { side: string; isWhole: boolean }>();

  for (const { label, token, mark } of seen) {
    if (label.length === 0) continue;
    const choices = SIDES.map((side) => {
      const rect = rectOfName(token, side, label);
      const isWhole =
        rect.left >= free.left && rect.right <= free.right && rect.top >= free.top && rect.bottom <= free.bottom;
      const covers = taken.some((other) => other !== mark && !areApart(rect, other));
      const crossed = pointsIn(rect).filter((point) => lines.has(squareAt(point))).length;
      const trouble = side.cost + crossed + (isWhole ? 0 : CUT_OFF) + (covers ? COVERS : 0);
      return { side, rect, isWhole, covers, trouble };
    });
    const best = choices.reduce((best, choice) => (choice.trouble < best.trouble ? choice : best));
    sides.set(label.city.id, { side: best.side.name, isWhole: best.isWhole });
    // MapLibre leaves out a name that would cover something, so that one is in nobody's way.
    if (!best.covers && best.isWhole) taken.push(best.rect);
  }
  return sides;
}
