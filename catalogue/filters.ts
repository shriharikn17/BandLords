export function readFilter(value: unknown) {
  return typeof value === "string" ? value.trim().slice(0, 120) || undefined : undefined;
}

export function readCatalogueFilters(query: Record<string, unknown>) {
  const city = readFilter(query.city);
  const q = readFilter(query.q)?.replace(/\s+/g, " ").replace(/\bBangalore\b/gi, "Bengaluru");
  return { q, city: city?.toLowerCase() === "bangalore" ? "Bengaluru" : city, region: readFilter(query.region) };
}
