/** Keep successful empty catalogs empty and reject malformed responses. */
export function selectCatalog<T>(result: PromiseSettledResult<{products: T[]}>, fallback: T[]) {
  if (result.status === 'fulfilled' && Array.isArray(result.value?.products)) {
    return { products: result.value.products, available: true };
  }
  return { products: fallback, available: false };
}
export function splitCartKey(key: string) {
  const [productId, ...parts] = key.split('|');
  return { productId, variationsStr: parts.join('|') };
}
export function hasRequiredOptions(
  variations: { id: string; options: { id: string }[] }[] | undefined,
  selection?: Record<string, string>,
) {
  return !(variations || []).some(v => v.options.length > 0 && !v.options.some(o => o.id === selection?.[v.id]));
}
