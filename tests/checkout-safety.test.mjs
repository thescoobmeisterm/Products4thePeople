import test from "node:test";
import assert from "node:assert/strict";
import { authoritativeCart } from "../server/checkout-safety.ts";
const product={id:"thing",name:"Actual product",status:"Active",subdomain:"home",retailMin:19.99,inventory:3,variations:[{id:"color",options:[{id:"black"}]}]};
const valid={productId:"thing",quantity:1,price:19.99,variations:"color:black",name:"Ignore client name"};
test("valid cart uses authoritative catalog fields",()=>{
 assert.deepEqual(authoritativeCart([valid],[product],"home"),[{productId:"thing",name:"Actual product",quantity:1,price:19.99,variations:"color:black"}]);
});
test("cart rejects stale pricing, absent options, inactive items, wrong niche and invalid quantities",()=>{
 for(const item of [{...valid,price:0.01},{...valid,variations:""},{...valid,variations:"color:blue"},{...valid,quantity:-1},{...valid,quantity:4}]) assert.throws(()=>authoritativeCart([item],[product],"home"));
 assert.throws(()=>authoritativeCart([valid],[{...product,status:"Draft"}],"home"));
 assert.throws(()=>authoritativeCart([valid],[product],"pets"));
});
test("multiple cart lines cannot exceed aggregate stock",()=>{
 assert.throws(()=>authoritativeCart([{...valid,quantity:2},{...valid,quantity:2}],[product],"general"));
});
test("reject duplicate or unexpected variants and fractional quantities",()=>{
 for(const row of [{...valid,variations:"color:black|color:black"},{...valid,variations:"color:black|size:large"},{...valid,quantity:1.2}]) assert.throws(()=>authoritativeCart([row],[product],"general"));
});
