import assert from "node:assert/strict";
import { test } from "node:test";
import { parsePricingPolicy, cartEstimates, parseCartStorage, chooseCheckoutStorefront, cartQuantityLimit, selectedOptionLabels, adminProductLinks } from "../src/lib/storefrontUX.ts";
test("accepts valid API pricing, rejects unavailable and malformed values", () => {
  assert.deepEqual(parsePricingPolicy({freeShippingThreshold:75,flatShipping:7,taxRate:.06}),{freeShippingThreshold:75,flatShipping:7,taxRate:.06});
  for(const value of [null,{}, {freeShippingThreshold:"75",flatShipping:7,taxRate:.06}, {freeShippingThreshold:75, flatShipping:-7,taxRate:.06}, {freeShippingThreshold:75,flatShipping:7,taxRate:3}]) assert.equal(parsePricingPolicy(value),null);
});
test("rounds each discounted unit then applies shipping threshold after discount", () => {
  const policy = {freeShippingThreshold:75,flatShipping:7,taxRate:.06};
  assert.deepEqual(cartEstimates([{price:25.99,quantity:3}],.1,false,policy), {subtotal:77.97, discountAmount:7.8,discountedSubtotal:70.17,shipping:7,tax:4.21,total:81.38});
  assert.equal(cartEstimates([{price:80,quantity:1}],0,false,policy).shipping,0);
  assert.equal(cartEstimates([{price:10,quantity:1}],0,true,policy).shipping,0);
  assert.equal(cartEstimates([],0,false,policy).shipping,0);
});
test("session storage sanitizes invalid cart entries", () => {
  assert.deepEqual(parseCartStorage({"id|color:blue":2,invalid:"2",over:100,negative:-1,decimal:1.5}),{"id|color:blue":2});
  assert.deepEqual(parseCartStorage([]),{});
});
test("other storefront items are checked out together in general mode", () => {
  assert.equal(chooseCheckoutStorefront("pets",[{subdomain:"pets"},{subdomain:"home"}]),"general");
  assert.equal(chooseCheckoutStorefront("pets",[{subdomain:"pets"}]),"pets");
  assert.equal(chooseCheckoutStorefront("general",[{subdomain:"pets"}]),"general");
});
test("stock quantities are capped across variants and 99 limit", () => {
  assert.equal(cartQuantityLimit(7,5),2);
  assert.equal(cartQuantityLimit(7,8),0);
  assert.equal(cartQuantityLimit(150,5),94);
});
test("cart options show human-readable names instead of internal ids", () => {
  const options=[{id:"v1",label:"Color",options:[{id:"b1",value:"Blue"}]}];
  assert.equal(selectedOptionLabels("v1:b1",options),"Color: Blue");
  assert.equal(selectedOptionLabels("v1:missing",options),"");
});

test("admin shortcuts use the saved supplier URL and product route without publishing", () => {
  const product = {id:"fixture item", aliexpressSearchUrl:" https://www.aliexpress.us/item/123.html "};
  assert.deepEqual(adminProductLinks(product, true), {
    supplierHref:"https://www.aliexpress.us/item/123.html",supplierLabel:"View AliExpress",storefrontHref:"#product/fixture%20item"
  });
  assert.equal(adminProductLinks(product, false).storefrontHref, null);
});
test("admin supplier shortcut rejects unsafe or missing links and distinguishes other suppliers", () => {
  for (const aliexpressSearchUrl of ["", "javascript:alert(1)", "data:text/html,test", "http://example.com", "https://user:pass@example.com"]) {
    assert.equal(adminProductLinks({id:"test",aliexpressSearchUrl},true).supplierHref,null);
  }
  assert.equal(adminProductLinks({id:"test",aliexpressSearchUrl:"https://example.com/product/1"},false).supplierLabel,"View supplier");
  assert.equal(adminProductLinks({id:"test",aliexpressSearchUrl:"https://aliexpress.com.example.com/item/1"},true).supplierLabel,"View supplier");
});
