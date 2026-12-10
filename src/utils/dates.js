/** « 2026-03-12 » → « 12 mars 2026 ». Toute autre valeur → null. */
export function dateLisible(iso) {
  const trouve = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  if (!trouve) return null;
  const date = new Date(Number(trouve[1]), Number(trouve[2]) - 1, Number(trouve[3]));
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
}
