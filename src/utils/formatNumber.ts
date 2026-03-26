export function formatNumber(n: number): string {
  try {
    return new Intl.NumberFormat('id-ID').format(n);
  } catch {
    return String(n);
  }
}

