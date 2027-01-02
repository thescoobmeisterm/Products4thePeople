/** UI helpers only. The server must always validate price, stock and options. */
export interface PricingPolicy {
  freeShippingThreshold: number;
  flatShipping: number;
  taxRate: number;
}
export function parsePricingPolicy(input: unknown): PricingPolicy | null {
  if (!input || typeof input !== "object") return null;
  const { freeShippingThreshold, flatShipping, taxRate } = input as Record<string, unknown>;
  if (typeof freeShippingThreshold !== "number" || !Number.isFinite(freeShippingThreshold) || freeShippingThreshold < 0
    || typeof flatShipping !== "number" || !Number.isFinite(flatShipping) || flatShipping < 0
    || typeof taxRate !== "number" || !Number.isFinite(taxRate) || taxRate < 0 || taxRate > 1) return null;
  return { freeShippingThreshold, flatShipping, taxRate };
}

export function cartEstimates(
  items: Array<{ price: number; quantity: number }>,
  discountPercent: number,
  freeShippingCoupon: boolean,
  pricingPolicy: PricingPolicy | null,
) {
  const original = items.reduce((sum, item) => sum + Math.round(item.price * 100) * item.quantity, 0);
  const discounted = items.reduce((sum, item) => sum + Math.max(1, Math.round(Math.round(item.price * 100) * (1 - discountPercent))) * item.quantity, 0);
  const shipping = pricingPolicy
    ? (!items.length || freeShippingCoupon || discounted >= Math.round(pricingPolicy.freeShippingThreshold * 100) ? 0 : Math.round(pricingPolicy.flatShipping * 100))
    : 0;
  const tax = pricingPolicy ? Math.round(discounted * pricingPolicy.taxRate) : 0;
  return {
    subtotal: original / 100,
    discountAmount: (original - discounted) / 100,
    discountedSubtotal: discounted / 100,
    shipping: shipping / 100,
    tax: tax / 100,
    total: (discounted + shipping + tax) / 100,
  };
}

export function parseCartStorage(input: unknown): Record<string, number> {
  if (!input || typeof input !== "object" || Array.isArray(input)) return {};
  return Object.fromEntries(Object.entries(input).filter(([key, value]) =>
    typeof key === "string" && key.length > 0 && key.length <= 2400 &&
    typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 99
  ).slice(0, 50)) as Record<string, number>;
}

export function chooseCheckoutStorefront(activeNiche: string, items: Array<{subdomain: string}>): string {
  return activeNiche !== "general" && items.length > 0 && items.every(item => item.subdomain === activeNiche)
    ? activeNiche : "general";
}

export function cartQuantityLimit(inventory: number, otherOptionQuantity = 0): number {
  if (!Number.isSafeInteger(inventory) || inventory < 1) return 0;
  return Math.max(0, Math.min(99, inventory) - Math.max(0, otherOptionQuantity));
}

export function selectedOptionLabels(variationsStr: string, options: Array<{
  id: string;
  label: string;
  options: Array<{id: string; value: string}>;
}> = []): string {
  return variationsStr.split("|").map(pair => {
    const [key, id] = pair.split(":");
    if (!key || !id) return "";
    const variation = options.find(entry => entry.id === key);
    const option = variation?.options.find(entry => entry.id === id);
    return variation && option ? `${variation.label}: ${option.value}` : "";
  }).filter(Boolean).join(", ");
}


// Admin-only navigation: never construct links from an untrusted URL scheme.
export function adminProductLinks(product: { id: string; aliexpressSearchUrl?: string }, published: boolean) {
  let supplierHref: string | null = null;
  let supplierLabel = "View AliExpress";
  try {
    const url = new URL(product.aliexpressSearchUrl?.trim() || "");
    if (url.protocol === "https:" && !url.username && !url.password && url.hostname) {
      supplierHref = url.href;
      const isAliExpress = ["aliexpress.com", "aliexpress.us", "aliexpress.ru"].some(domain =>
        url.hostname === domain || url.hostname.endsWith("." + domain));
      supplierLabel = isAliExpress ? "View AliExpress" : "View supplier";
    }
  } catch { /* Blank, incomplete or invalid links should be disabled, not invented. */ }
  return {
    supplierHref,
    supplierLabel,
    storefrontHref: published && product.id.trim() ? "#product/" + encodeURIComponent(product.id) : null,
  };
}

// Store updates must stay retryable unless the server confirms persistence.
export async function requirePersistedContact(response: Pick<Response, "ok" | "json">): Promise<void> {
  const result = await response.json().catch(() => null);
  if (!response.ok || result?.ok !== true) {
    throw new Error("Could not confirm your subscription. Please try again.");
  }
}

export async function confirmLeadAfterSave(persist: () => Promise<void>, confirm: () => void): Promise<void> {
  await persist();
  confirm();
}
