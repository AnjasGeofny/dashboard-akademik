/**
 * Format a number with fixed decimal places
 */
export function formatNumber(num, decimals = 1) {
  if (num === null || num === undefined) return '-';
  return Number(num).toFixed(decimals);
}

/**
 * Format percentage
 */
export function formatPercentage(num, decimals = 1) {
  if (num === null || num === undefined) return '-';
  return `${Number(num).toFixed(decimals)}%`;
}

/**
 * Format change indicator (+/- percentage)
 */
export function formatChange(num) {
  if (num === null || num === undefined) return '';
  const sign = num > 0 ? '+' : '';
  return `${sign}${Number(num).toFixed(1)}%`;
}
