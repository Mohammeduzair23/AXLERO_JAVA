export const ROLE_LABELS = { OWNER: 'Owner', EDITOR: 'Editor', VIEWER: 'Viewer' };

export function initials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  const first = parts[0][0];
  const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return (first + last).toUpperCase();
}

export function formatDate(iso) {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export const formatNumber = (value) => value.toLocaleString('en-IN');
export const formatMoney = (value) =>
  value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** 1250.5 -> "1,250.5" (at most 2 decimals, no trailing zeros). */
export const formatDecimal = (value) => value.toLocaleString('en-IN', { maximumFractionDigits: 2 });
/** 1250000 -> "12.5L" style short form for chart axes. */
export const formatCompact = (value) => value.toLocaleString('en-IN', { notation: 'compact', maximumFractionDigits: 1 });