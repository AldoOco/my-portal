export function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
}

export function matchesQuery(text: string, query: string): boolean {
  const q = normalizeText(query);

  return q === '' || normalizeText(text).includes(q);
}