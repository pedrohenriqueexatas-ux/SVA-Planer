/**
 * Utilitários para o módulo tributário.
 */

export function parseCurrency(v: string | null | undefined): number {
  if (v == null) return 0;
  const s = v.toString().trim();
  if (!s) return 0;
  if (s.includes('.') && s.includes(',')) {
    return s.lastIndexOf(',') > s.lastIndexOf('.')
      ? parseFloat(s.replace(/\./g, '').replace(',', '.'))
      : parseFloat(s.replace(/,/g, ''));
  }
  return s.includes(',')
    ? parseFloat(s.replace(/\./g, '').replace(',', '.'))
    : parseFloat(s.replace(/,/g, ''));
}
