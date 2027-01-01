// Original single-stroke symbols on a 48-unit grid.
export const icons = {
  folder: "M4 39V9H19L24 15H43V39ZM5 21H42",
  file: "M10 4H29L39 14V44H10ZM28 5V16H38M17 25H31M17 33H27",
  check: "M6 24L18 36L42 10",
  cross: "M10 10L38 38M38 10L10 38",
  arrow: "M5 24H42M26 8L42 24L26 40",
  star: "M24 4L30 17L44 19L34 29L36 43L24 36L12 43L14 29L4 19L18 17Z",
  person: "M33 14A9 9 0 1 1 15 14A9 9 0 1 1 33 14ZM6 43C6 22 42 22 42 43Z",
  chat: "M5 10Q5 6 10 6H38Q43 6 43 11V30Q43 35 38 35H23L11 43V35H10Q5 35 5 30ZM14 17H34M14 25H27",
  chart: "M5 5V42H44M14 33V24M26 33V10M38 33V18",
  clock: "M44 24A20 20 0 1 1 4 24A20 20 0 1 1 44 24ZM24 12V24L33 30",
  link: "M19 16L28 7A10 10 0 0 1 42 21L33 30M29 32L20 41A10 10 0 0 1 6 27L15 18M16 32L32 16",
  bulb: "M17 33C17 26 9 25 9 17A15 14 0 0 1 39 17C39 25 31 26 31 33ZM19 39H29M23 44H25M24 33V22L19 17M24 22L29 17",
  gear: "M20 4H28L29 10L34 12L40 10L44 17L39 21V27L44 31L40 38L34 36L29 38L28 44H20L19 38L14 36L8 38L4 31L9 27V21L4 17L8 10L14 12L19 10ZM31 24A7 7 0 1 1 17 24A7 7 0 1 1 31 24Z",
  search: "M34 19A15 15 0 1 1 4 19A15 15 0 1 1 34 19ZM30 30L44 44",
  calendar: "M5 11H43V42H5ZM5 20H43M14 5V15M34 5V15M15 28H17M25 28H27M15 35H17",
  bolt: "M29 3L7 28H20L17 45L41 19H27Z",
  pencil: "M7 32L32 7Q35 4 38 7L42 11Q45 14 42 17L17 42L4 45ZM8 32L17 41M27 12L37 22",
};
export function icon(name, x, y, size, color) {
  if (typeof name !== "string" || !Object.hasOwn(icons, name))
    throw new Error("choose icon from " + Object.keys(icons).join(", "));
  return `<path transform="translate(${x} ${y}) scale(${size / 48})" d="${icons[name]}" stroke="${color}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
}
