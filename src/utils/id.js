export function createId(prefix, existingIds) {
  let n = existingIds.length + 1;
  while (existingIds.includes(prefix + n)) n++;
  return prefix + n;
}
