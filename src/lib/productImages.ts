/** Select only photos explicitly attached to this product. Preserve existing image order
 * (option.imageIndex refers to that order) and append additional listing-media photos.
 * Missing images use the caller's clearly labeled, non-product placeholder. */
export function resolveProductImageUrls(
  productImages: readonly string[] | undefined,
  listingImageUrls: readonly string[],
  normalize: (url: string) => string,
  missingImage: string,
): string[] {
  const explicit = (productImages ?? []).map(normalize).filter(Boolean);
  const added = new Set(explicit);
  const result = [...explicit];
  for (const url of listingImageUrls) {
    const normalized = normalize(url);
    if (normalized && !added.has(normalized)) {
      result.push(normalized);
      added.add(normalized);
    }
  }
  return result.length ? result : [missingImage];
}
