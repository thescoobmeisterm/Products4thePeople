/** Generated concept illustrations for the current seed catalog only. Never replace an
 * actual supplier/product photo. Check the listing identity before selecting a fallback. */
export const catalogIllustrationIds = new Set([
  '13-piece-makeup-brush-set', '48-piece-food-storage-containers', 'automatic-pet-feeder',
  'blackhead-vacuum', 'calming-dog-bed', 'cat-laser-toy', 'ceramic-wax-spray',
  'cotton-rope-cat-hammock', 'dog-paw-cleaner', 'dog-seat-cover', 'dog-training-waist-treat-bag',
  'dog-water-bottle', 'extra-large-plush-dog-bed', 'eye-patches', 'facial-cleansing-brush',
  'flame-diffuser', 'heatless-curlers', 'ice-roller', 'interior-cleaner-wipes',
  'led-dog-collar', 'led-face-mask', 'led-neck-mask', 'lick-mat', 'microfiber-wash-mitt',
  'mini-percussion-massage-gun', 'mouth-tape-sleep-strips', 'pet-dental-kit',
  'pet-hair-remover-roller', 'pet-hair-shedding-comb', 'posture-corrector', 'resistance-bands',
  'resistance-bands-with-handles', 'satin-hair-wrap', 'scalp-massager', 'self-wringing-mop',
  'smart-jump-rope', 'spin-carpet-cat-scratching-post', 'sunset-lamp',
]);
export function getCatalogIllustration(id: string, nameSlug: string, baseUrl: string): string | undefined {
  return id === nameSlug && catalogIllustrationIds.has(id)
    ? `${baseUrl}catalog-illustrations/${id}.webp`
    : undefined;
}
export function isCatalogIllustration(url: string): boolean {
  const match = url.match(/(?:^|\/)catalog-illustrations\/([a-z0-9-]+)\.webp$/);
  return Boolean(match && catalogIllustrationIds.has(match[1]));
}
