export function readFilter(value: unknown) {
  return typeof value === "string" ? value.trim().slice(0, 120) || undefined : undefined;
}

export function readCatalogueFilters(query: Record<string, unknown>) {
  return { q: readFilter(query.q), city: readFilter(query.city), region: readFilter(query.region) };
}
