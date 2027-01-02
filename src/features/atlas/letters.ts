/** Letters of about the same width in a title, and that width for a size of one. All others are as wide as an n. */
const WIDTHS: [letters: RegExp, width: number][] = [
  [/[mMwWæÆœŒ]/, 0.89],
  [/[fijlrtI'’‘ʻ.,()]/, 0.37],
  [/[aceksvxyzJ]/, 0.57],
  [/\p{Lu}/u, 0.7],
];
const REST = 0.6;

/** How wide the longest word of a name is when it is written in the font of the headings, for a size of one. */
export function longestWordIn(name: string): number {
  // An accent takes no room.
  const words = name.normalize("NFD").replace(/\p{M}/gu, "").split(/[\s-]/);
  const widthOf = (word: string) =>
    [...word].reduce((sum, letter) => sum + (WIDTHS.find(([letters]) => letters.test(letter))?.[1] ?? REST), 0);
  return Math.round(100 * Math.max(...words.map(widthOf))) / 100;
}
