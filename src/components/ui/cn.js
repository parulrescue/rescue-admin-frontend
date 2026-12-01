/** Join class names, skipping falsy values. */
export function cn(...args) {
  return args.flat(Infinity).filter(Boolean).join(" ");
}
