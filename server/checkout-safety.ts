export class CheckoutValidationError extends Error {}
type CartProduct = { id: string; name: string; status: string; subdomain?: string; retailMin: number; inventory: number; variations?: Array<{ id: string; options: Array<{ id: string }> }> };
type ClientItem = { productId?: unknown; quantity?: unknown; variations?: unknown; price?: unknown };
export function authoritativeCart(input: unknown, catalog: CartProduct[], storefront: string) {
  if (!Array.isArray(input) || !input.length || input.length > 50) throw new CheckoutValidationError("Invalid cart.");
  const totals = new Map<string, number>();
  const result = input.map((raw: ClientItem) => {
    if (!raw || typeof raw.productId !== "string" || typeof raw.quantity !== "number" || !Number.isInteger(raw.quantity) || raw.quantity < 1 || raw.quantity > 99) throw new CheckoutValidationError("Invalid product or quantity.");
    const product = catalog.find(item => item.id === raw.productId && item.status === "Active");
    if (!product || (storefront !== "general" && product.subdomain !== storefront)) throw new CheckoutValidationError("An item is no longer available.");
    if (!Number.isSafeInteger(product.inventory) || product.inventory < 1 || !Number.isFinite(product.retailMin) || product.retailMin <= 0) throw new CheckoutValidationError("An item is no longer available.");
    const quantity = raw.quantity;
    const total = (totals.get(product.id) || 0) + quantity;
    if (total > product.inventory || total > 99) throw new CheckoutValidationError("Not enough stock is available.");
    totals.set(product.id,total);
    const valid = product.variations || [];
    const selections = new Map<string,string>();
    if (raw.variations !== undefined && raw.variations !== "") {
      if (typeof raw.variations !== "string" || raw.variations.length > 2000) throw new CheckoutValidationError("Invalid product options.");
      for (const pair of raw.variations.split("|")) {
        const [key,value,...extra] = pair.split(":");
        if (!key || !value || extra.length || selections.has(key) || !valid.some(v=>v.id===key && v.options.some(o=>o.id===value))) throw new CheckoutValidationError("Invalid product options.");
        selections.set(key,value);
      }
    }
    if (valid.some(v=>v.options.length && !selections.has(v.id))) throw new CheckoutValidationError("Choose all required product options.");
    const submittedPrice = raw.price;
    // Don't surprise customers with an amount different from the page.
    if(typeof submittedPrice !== "number" || Math.round(submittedPrice*100) !== Math.round(product.retailMin*100)) throw new CheckoutValidationError("A price changed. Refresh your cart before checking out.");
    return {productId: product.id, name:product.name, quantity, price: product.retailMin, variations:[...selections.entries()].sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>k+":"+v).join("|")};
  });
  return result;
}
