import test from "node:test";
import assert from "node:assert/strict";
import { parseDiscoveryConfig, buildDiscoveryItems, toSitemap, toChatGptFeed, toGoogleFeed, renderProductPage, jsonLd } from "../server/discovery.ts";
const origin="https://products4thepeople.com";
const photo=origin+"/uploads/verified.jpg";
const config=parseDiscoveryConfig({origin,sellerName:"Products4ThePeople",publishedStores:["automotive"],approvedListings:{item:{brand:"Example Test Brand",description:"Test & inspect </script><script>alert(1)</script>",image_url:photo,condition:"new"}}});
const item={id:"item",name:"Test item",status:"Active",subdomain:"automotive",retailMin:19.99,inventory:3,images:[photo],costMin:2,aliexpressSearchUrl:"private-supplier-example",email:"must-not-leak@example.test"};
test("public discovery exports only approved fields and live commercial data",()=>{
 const [row]=buildDiscoveryItems([item],config);
 assert.equal(row.price,"19.99 USD");
 assert.equal(row.availability,"in_stock");
 assert.equal(row.url,origin+"/products/item");
 assert.equal(row.brand,"Example Test Brand");
 assert.equal(row.is_ads_eligible,false);
 assert.equal("costMin" in row,false);
 assert.equal("email" in row,false);
 assert.equal("aliexpressSearchUrl" in row,false);
 assert.deepEqual(row.target_countries,["US"]);
});
test("drafts, nonpublished stores, unknown approvals, mismatched images and variants are excluded",()=>{
 for(const bad of [
 {...item,status:"Draft"},{...item,subdomain:"fitness"},{...item,id:"unapproved"},
 {...item,images:["/uploads/different.jpg"]},{...item,retailMin:0},
 {...item,inventory:null},{...item,retailMin:1.234},
 {...item,variations:[{options:[{id:"blue"}]}]},
 ]) assert.equal(buildDiscoveryItems([bad],config).length,0);
});
test("generated/placeholder images cannot appear in feeds even with accidental approval",()=>{
 for(const image of [origin+"/catalog-illustrations/p.webp",origin+"/draft-concepts/p.webp",origin+"/product-photo-pending.svg"]){
  const c={...config,approvedListings:{item:{...config.approvedListings.item,image_url:image}}};
  assert.equal(buildDiscoveryItems([{...item,images:[image]}],c).length,0);
 }
});
test("stock and prices follow the catalog, deduplicate IDs",()=>{
 const products=[{...item,inventory:0,retailMin:21},item];
 const rows=buildDiscoveryItems(products,config);
 assert.equal(rows.length,1);
 assert.equal(rows[0].availability,"out_of_stock");
 assert.equal(rows[0].price,"21.00 USD");
});
test("sitemap contains real paths and no fragments, feeds share product page offer",()=>{
 const rows=buildDiscoveryItems([item],config);
 assert.ok(toSitemap(rows,origin).includes("/products/item"));
 assert.ok(!toSitemap(rows,origin).includes("#product"));
 assert.deepEqual(JSON.parse(toChatGptFeed(rows)),rows[0]);
 const google=toGoogleFeed(rows,origin);
 assert.ok(google.includes("<g:price>19.99 USD</g:price>"));
 assert.ok(google.includes("Test &amp; inspect"));
 assert.equal(jsonLd(rows[0]).offers.price,"19.99");
});
test("product HTML has canonical, readable price and safely escaped data",()=>{
 const [row]=buildDiscoveryItems([item],config);
 const html=renderProductPage(row,origin);
 assert.ok(html.includes('<link rel="canonical" href="'+origin+'/products/item">'));
 assert.ok(html.includes("$19.99"));
 assert.ok(html.includes("&lt;/script&gt;"));
 assert.ok(!html.includes("<script>alert"));
 assert.ok(html.includes("https://schema.org/InStock"));
});
test("origin must be a bare canonical HTTPS origin",()=>{
 for(const invalid of ["http://example.com","https://example.com/x","https://a:b@example.com","https://example.com/#x"]){
  assert.throws(()=>parseDiscoveryConfig({...config,origin:invalid}));
 }
});
import { publicStorefrontProducts } from "../server/discovery.ts";
test("storefront JSON drops private supplier fields and unpublished listings",()=>{
 const publicRows=publicStorefrontProducts([item,{...item,status:"Draft"}]);
 assert.equal(publicRows.length,1);
 assert.equal(publicRows[0].aliexpressSearchUrl,"");
 assert.equal(publicRows[0].costMin,0);
 assert.ok(!("email" in publicRows[0]));
 assert.equal(publicRows[0].retailMin,19.99);
});
