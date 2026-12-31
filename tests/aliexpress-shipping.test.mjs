import test from "node:test";
import assert from "node:assert/strict";
import { signAliParams, parseFreightResponse, quoteCartShipping, cartFingerprint, signQuoteToken, verifyQuoteToken, aliConfigFromEnv } from "../server/aliexpress-shipping.ts";
const okBody = { aliexpress_ds_freight_query_response: { result: { success: "true", code: "200", delivery_options: [
  { code: "A", company: "Premium", shipping_fee_currency: "USD", shipping_fee_cent: "9.50", tracking: "true", min_delivery_days: "7", max_delivery_days: "12" },
  { code: "B", company: "Standard", shipping_fee_currency: "USD", shipping_fee_cent: "1.99", tracking: "true", min_delivery_days: "20", max_delivery_days: "40" },
  { code: "C", company: "Bad", shipping_fee_currency: "EUR", shipping_fee_cent: "0.5", tracking: "true" }] } } };
const cfg = { appKey: "k", appSecret: "s", accessToken: "t", endpoint: "https://x.test/sync", markupPercent: 0 };
const fetcherOf = (body, ok = true) => async () => ({ ok, json: async () => body });
test("signature is deterministic, sorted and ignores sign", () => {
  const a = signAliParams({ b: "2", a: "1", sign: "zzz" }, "sec");
  assert.equal(a, signAliParams({ a: "1", b: "2" }, "sec"));
  assert.match(a, /^[0-9A-F]{64}$/);
});
test("parses options, drops non-USD, sorts by price", () => {
  const o = parseFreightResponse(okBody);
  assert.deepEqual(o.map((x) => [x.code, x.feeCents]), [["B", 199], ["A", 950]]);
  assert.deepEqual(parseFreightResponse({}), []);
  assert.deepEqual(parseFreightResponse({ aliexpress_ds_freight_query_response: { result: { success: "false", code: "500" } } }), []);
});
test("quote sums cheapest tracked option per item and applies markup", async () => {
  const lines = [{ productId: "a", aliProductId: "100000001", quantity: 1 }, { productId: "b", aliProductId: "100000002", quantity: 2 }];
  const q = await quoteCartShipping(cfg, lines, { country: "US", provinceCode: "TX" }, 700, fetcherOf(okBody));
  assert.equal(q.source, "aliexpress"); assert.equal(q.shippingCents, 398);
  const m = await quoteCartShipping({ ...cfg, markupPercent: 50 }, lines, { country: "US" }, 700, fetcherOf(okBody));
  assert.equal(m.shippingCents, 597);
});
test("falls back to flat rate when unconfigured, missing IDs, errors or empty results", async () => {
  const line = [{ productId: "a", aliProductId: "100000001", quantity: 1 }];
  for (const q of [
    await quoteCartShipping(null, line, { country: "US" }, 700, fetcherOf(okBody)),
    await quoteCartShipping(cfg, [{ productId: "a", quantity: 1 }], { country: "US" }, 700, fetcherOf(okBody)),
    await quoteCartShipping(cfg, line, { country: "US" }, 700, fetcherOf({}, false)),
    await quoteCartShipping(cfg, line, { country: "US" }, 700, async () => { throw new Error("down"); }),
    await quoteCartShipping(cfg, line, { country: "US" }, 700, fetcherOf({})),
  ]) { assert.equal(q.source, "fallback"); assert.equal(q.shippingCents, 700); }
});
test("quote tokens bind to the cart, state, amount and expiry", () => {
  const secret = "s".repeat(40), items = [{ productId: "a", quantity: 1 }];
  const h = cartFingerprint(items, "tx"); const now = 1_000_000_000_000;
  const t = signQuoteToken(secret, h, 398, 1800, now);
  assert.equal(verifyQuoteToken(secret, t, h, now + 1000), 398);
  assert.equal(verifyQuoteToken(secret, t, cartFingerprint(items, "CA"), now), null);
  assert.equal(verifyQuoteToken(secret, t, cartFingerprint([{ productId: "a", quantity: 2 }], "TX"), now), null);
  assert.equal(verifyQuoteToken(secret, t, h, now + 1900_000), null);
  assert.equal(verifyQuoteToken("x".repeat(40), t, h, now), null);
  const [p, m] = t.split("."); const forged = Buffer.from(JSON.stringify({ c: h, s: 1, x: 9e9 })).toString("base64url") + "." + m;
  assert.equal(verifyQuoteToken(secret, forged, h, now), null);
});
test("config needs all three credentials", () => {
  assert.equal(aliConfigFromEnv({ ALIEXPRESS_APP_KEY: "a", ALIEXPRESS_APP_SECRET: "b" }), null);
  assert.ok(aliConfigFromEnv({ ALIEXPRESS_APP_KEY: "a", ALIEXPRESS_APP_SECRET: "b", ALIEXPRESS_ACCESS_TOKEN: "c" }));
});
