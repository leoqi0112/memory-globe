const WORDS = [
  ...["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"],
  ...["eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"],
];

/** A number as someone would write it in a sentence, with its noun: "one day", "twelve days", "25 days". */
export const counted = (count: number, one: string, many = `${one}s`) =>
  `${WORDS[count] ?? count} ${count === 1 ? one : many}`;

export const capitalised = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

const LIST = new Intl.ListFormat("en-GB", { type: "conjunction" });
/** Such as "London, Paris and Cairo". */
export const inARow = (words: string[]) => LIST.format(words);

/** A distance that nobody has measured, such as "340 km" or "11,300 km". */
export function kilometres(distance: number): string {
  const step = distance < 10 ? 1 : distance < 1000 ? 10 : 50;
  return `${Math.max(1, Math.round(distance / step) * step).toLocaleString("en-GB")} km`;
}
