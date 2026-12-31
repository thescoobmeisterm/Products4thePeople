import { createHmac, createHash, timingSafeEqual } from "node:crypto";

// Per-customer shipping quotes from the AliExpress Dropshipping API (aliexpress.ds.freight.query).
// Server-side only. Quotes are signed so the browser cannot change the price between quote and checkout.

export type AliConfig = { appKey: string; appSecret: string; accessToken: string; endpoint: string; markupPercent: number };
export type QuoteLine = { productId: string; aliProductId?: string; aliSkuId?: string; quantity: number };
export type FetchLike = (url: string, init: { method: string; headers: Record<string, string>; body: string; signal?: AbortSignal }) => Promise<{ ok: boolean; json: () => Promise<any> }>;

export function aliConfigFromEnv(env: NodeJS.ProcessEnv = process.env): AliConfig | null {
  const appKey = (env.ALIEXPRESS_APP_KEY || "").trim();
  const appSecret = (env.ALIEXPRESS_APP_SECRET || "").trim();
  const accessToken = (env.ALIEXPRESS_ACCESS_TOKEN || "").trim();
  if (!appKey || !appSecret || !accessToken) return null;
  const markup = Number(env.ALIEXPRESS_SHIPPING_MARKUP_PERCENT || 0);
  return { appKey, appSecret, accessToken, endpoint: env.ALIEXPRESS_API_URL || "https://api-sg.aliexpress.com/sync", markupPercent: Number.isFinite(markup) && markup >= 0 && markup <= 200 ? markup : 0 };
}

/** AliExpress IOP signature: HMAC-SHA256 over sorted key+value pairs, upper-case hex. */
export function signAliParams(params: Record<string, string>, secret: string) {
  const base = Object.keys(params).filter((k) => k !== "sign").sort().map((k) => k + params[k]).join("");
  return createHmac("sha256", secret).update(base).digest("hex").toUpperCase();
}

export type DeliveryOption = { code: string; company: string; feeCents: number; minDays?: number; maxDays?: number; tracking: boolean; freeShipping: boolean };

/** Pull usable delivery options out of the API response. Returns [] on anything unexpected. */
export function parseFreightResponse(body: any): DeliveryOption[] {
  const result = body?.aliexpress_ds_freight_query_response?.result;
  if (!result || String(result.success) !== "true" || String(result.code) !== "200") return [];
  const options = Array.isArray(result.delivery_options) ? result.delivery_options : [];
  const parsed: DeliveryOption[] = [];
  for (const option of options) {
    const currency = String(option.shipping_fee_currency || "USD").toUpperCase();
    const fee = Number(option.shipping_fee_cent ?? option.shipping_fee ?? NaN); // field is named "cent" but carries dollars
    if (currency !== "USD" || !Number.isFinite(fee) || fee < 0 || fee > 500) continue;
    const num = (v: unknown) => (Number.isFinite(Number(v)) && v !== null && v !== "" ? Number(v) : undefined);
    parsed.push({ code: String(option.code || ""), company: String(option.company || "Standard"), feeCents: Math.round(fee * 100), minDays: num(option.min_delivery_days), maxDays: num(option.max_delivery_days), tracking: String(option.tracking) === "true", freeShipping: String(option.free_shipping) === "true" });
  }
  return parsed.sort((a, b) => a.feeCents - b.feeCents);
}

export async function queryFreight(config: AliConfig, line: { aliProductId: string; aliSkuId?: string; quantity: number }, ship: { country: string; provinceCode?: string; cityCode?: string }, fetcher: FetchLike, timeoutMs = 6000): Promise<DeliveryOption[]> {
  const queryDeliveryReq = JSON.stringify({ quantity: String(line.quantity), shipToCountry: ship.country, productId: line.aliProductId, provinceCode: ship.provinceCode || "", cityCode: ship.cityCode || "", selectedSkuId: line.aliSkuId || "", language: "en_US", currency: "USD", locale: "en_US" });
  const params: Record<string, string> = { app_key: config.appKey, timestamp: String(Date.now()), sign_method: "sha256", method: "aliexpress.ds.freight.query", session: config.accessToken, queryDeliveryReq };
  params.sign = signAliParams(params, config.appSecret);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetcher(config.endpoint, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded;charset=utf-8" }, body: new URLSearchParams(params).toString(), signal: controller.signal });
    if (!response.ok) return [];
    return parseFreightResponse(await response.json());
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

export type ShippingQuote = { shippingCents: number; source: "aliexpress" | "fallback"; reason?: string; etaDays?: { min?: number; max?: number } };

/** Quote one customer's cart: cheapest tracked option per item (each product ships as its own parcel), summed. */
export async function quoteCartShipping(config: AliConfig | null, lines: QuoteLine[], ship: { country: string; provinceCode?: string }, fallbackCents: number, fetcher: FetchLike): Promise<ShippingQuote> {
  const fallback = (reason: string): ShippingQuote => ({ shippingCents: fallbackCents, source: "fallback", reason });
  if (!config) return fallback("AliExpress shipping is not configured");
  if (lines.some((line) => !line.aliProductId)) return fallback("A product has no AliExpress product ID");
  let total = 0, minDays: number | undefined, maxDays: number | undefined;
  for (const line of lines) {
    const options = await queryFreight(config, { aliProductId: line.aliProductId!, aliSkuId: line.aliSkuId, quantity: line.quantity }, ship, fetcher);
    const usable = options.filter((o) => o.tracking);
    const pick = usable[0] || options[0];
    if (!pick) return fallback("AliExpress returned no shipping option");
    total += pick.feeCents;
    if (pick.minDays !== undefined) minDays = Math.max(minDays ?? 0, pick.minDays);
    if (pick.maxDays !== undefined) maxDays = Math.max(maxDays ?? 0, pick.maxDays);
  }
  total = Math.round(total * (1 + config.markupPercent / 100));
  return { shippingCents: total, source: "aliexpress", etaDays: { min: minDays, max: maxDays } };
}

// --- signed quote token ---------------------------------------------------------------
export function cartFingerprint(items: Array<{ productId: string; quantity: number; variations?: string }>, state: string) {
  const canonical = items.map((i) => `${i.productId}:${i.quantity}:${i.variations || ""}`).sort().join("|") + "@" + state.toUpperCase();
  return createHash("sha256").update(canonical).digest("hex").slice(0, 32);
}
const b64 = (value: string) => Buffer.from(value).toString("base64url");
export function signQuoteToken(secret: string, cartHash: string, shippingCents: number, ttlSeconds = 1800, now = Date.now()) {
  const payload = b64(JSON.stringify({ c: cartHash, s: shippingCents, x: Math.floor(now / 1000) + ttlSeconds }));
  return `${payload}.${createHmac("sha256", secret).update(payload).digest("base64url")}`;
}
export function verifyQuoteToken(secret: string, token: unknown, cartHash: string, now = Date.now()): number | null {
  if (typeof token !== "string" || token.length > 400) return null;
  const [payload, mac] = token.split(".");
  if (!payload || !mac) return null;
  const expected = createHmac("sha256", secret).update(payload).digest("base64url");
  if (mac.length !== expected.length || !timingSafeEqual(Buffer.from(mac), Buffer.from(expected))) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString());
    if (data.c !== cartHash || !Number.isSafeInteger(data.s) || data.s < 0 || data.s > 50000 || data.x < Math.floor(now / 1000)) return null;
    return data.s;
  } catch { return null; }
}
