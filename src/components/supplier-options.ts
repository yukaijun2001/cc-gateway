export interface SupplierOption {
  value: string;
  label: string;
  hint?: string | null;
  identity?: string | null;
  parent?: string | null;
}

export function supplierSearchText(option: SupplierOption): string {
  return [option.label, option.hint ?? '', option.identity ?? '', option.parent ?? '', option.value].join(' ');
}

export function filterSupplierOptions<Option extends SupplierOption>(options: Option[], query: string): Option[] {
  const normalized = query.trim().toLowerCase();
  return normalized ? options.filter(option => supplierSearchText(option).toLowerCase().includes(normalized)) : options;
}

export function supplierSelectionLabel(options: readonly SupplierOption[], value: string, emptyLabel: string): string {
  if (!value) return emptyLabel;
  const selected = options.find(option => option.value === value);
  return selected ? [selected.label, selected.identity, selected.parent].filter(Boolean).join(' · ') : value;
}

export function supplierIdentityLabel(option: SupplierOption): string {
  return [option.identity, option.parent].filter(Boolean).join(' · ');
}
