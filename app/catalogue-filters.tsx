import type { Archive, ArchiveFilters } from "@/catalogue/types";

export function CatalogueFilters({ action, filters, cities, regions, placeholder, label, submit }: {
  action: string;
  filters: ArchiveFilters & { reference?: string };
  cities: Archive["cities"];
  regions: Archive["regions"];
  placeholder: string;
  label: string;
  submit: string;
}) {
  const { q = "", city = "", region = "" } = filters;
  const options = (items: string[], selected: string) =>
    selected && !items.includes(selected) ? [...items, selected] : items;

  return (
    <form action={action} method="get" className="filter-bar" role="search" aria-label={label}>
      {filters.reference && <input type="hidden" name="reference" value={filters.reference} />}
      <label>
        <span>Search</span>
        <input type="search" name="q" placeholder={placeholder} defaultValue={q} maxLength={120} />
      </label>
      <label>
        <span>State or territory</span>
        <select name="region" defaultValue={region}>
          <option value="">All India</option>
          {options(regions, region).map((item) => <option key={item}>{item}</option>)}
        </select>
      </label>
      <label>
        <span>City</span>
        <select name="city" defaultValue={city}>
          <option value="">All cities</option>
          {options(cities, city).map((item) => <option key={item}>{item}</option>)}
        </select>
      </label>
      <button className="action" type="submit">{submit}</button>
    </form>
  );
}
