// Search that works for Arabic and English names/words (approved spec, Technical requirements).
// Arabic: strip diacritics/tatweel, unify alef/yaa/taa-marbuta forms. English: lowercase, strip accents.
export function normalize(text: string) {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[ً-ٰٟـ]/g, '') // tashkeel + tatweel
    .replace(/[إأآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[^\p{L}\p{N}@#.\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function matches(query: string, ...fields: (string | undefined)[]) {
  const q = normalize(query);
  if (!q) return true;
  const hay = normalize(fields.filter(Boolean).join(' '));
  return q.split(' ').every((part) => hay.includes(part.replace(/^[@#]/, '')));
}
