/** Looks up a dot-separated key in a nested dictionary object, with optional {var} interpolation. */
export function t(dict: unknown, path: string, vars?: Record<string, string | number>): string {
  const value = path.split(".").reduce<unknown>((node, key) => {
    if (node && typeof node === "object" && key in node) {
      return (node as Record<string, unknown>)[key];
    }
    return undefined;
  }, dict);

  if (typeof value !== "string") return path;
  if (!vars) return value;

  return Object.entries(vars).reduce(
    (result, [key, val]) => result.replaceAll(`{${key}}`, String(val)),
    value
  );
}
