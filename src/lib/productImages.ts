/** The saved product gallery is authoritative, including the order used by variations.
 * Do not append separately attached media: old variants may remain in the library.
 * Fall back to listing media only for products without any explicit gallery. */
export function resolveProductImageUrls(
  productImages: readonly string[] | undefined,
  listingImageUrls: readonly string[],
  normalize: (url: string) => string,
  missingImage: string,
): string[] {
  const explicit = (productImages ?? []).map(normalize).filter(Boolean);
  if (explicit.length) return explicit;
  const added = new Set<string>();
  const result: string[] = [];
  for (const url of listingImageUrls) {
    const normalized = normalize(url);
    if (normalized && !added.has(normalized)) {
      result.push(normalized);
      added.add(normalized);
    }
  }
  return result.length ? result : [missingImage];
}
