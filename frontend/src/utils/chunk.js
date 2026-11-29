/** Splits an array into pieces of at most `size` items. */
export function chunk(items, size) {
  const pieces = [];
  for (let i = 0; i < items.length; i += size) pieces.push(items.slice(i, i + size));
  return pieces;
}