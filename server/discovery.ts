import { consumerCopy, requiresSafetyReview } from "../src/lib/catalogCopy.ts";
/**
 * Public search projection. Nothing from raw supplier, customer, order or admin
 * records may leave this module: create each public record explicitly.
 * Approval config is controlled by the merchant, not customer input.
 */
export interface ApprovedListing {
  brand: string;
  description: string;
  image_url: string;
  condition: "new" | "refurbished" | "used";
}
export interface DiscoveryConfig {
  // Canonical production HTTPS origin (no paths, ports, credentials or fragments)
  origin: string;
  sellerName: string;
  publishedStores: string[];
  approvedListings: Record<string, ApprovedListing>;
}
interface CatalogItem {
  id?: unknown;
  name?: unknown;
  status?: unknown;
  safetyReviewApproved?: unknown;
  subdomain?: unknown;
  retailMin?: unknown;
  inventory?: unknown;
  images?: unknown;
  variations?: unknown;
}
export interface DiscoveryItem {
  item_id: string;
  title: string;
  description: string;
  url: string;
  brand: string;
  seller_name: string;
  image_url: string;
  availability: "in_stock" | "out_of_stock";
  price: string;
  target_countries: ["US"];
  condition: "new" | "refurbished" | "used";
  is_eligible_search: true;
  is_ads_eligible: false;
}
export function parseDiscoveryConfig(value: unknown): DiscoveryConfig {
  if (!value || typeof value !== "object") throw Error("Missing discovery configuration");
  const v = value as Partial<DiscoveryConfig>;
  const origin = new URL(String(v.origin || ""));
  if (origin.protocol !== "https:" || origin.username || origin.password || origin.port || origin.pathname !== "/" || origin.search || origin.hash) throw Error("Use a canonical HTTPS origin");
  if (!v.sellerName?.trim() || !Array.isArray(v.publishedStores) || v.publishedStores.some(s => typeof s !== "string") || !v.approvedListings || typeof v.approvedListings !== "object" || Array.isArray(v.approvedListings)) throw Error("Invalid discovery configuration");
  return {origin: origin.origin, sellerName: v.sellerName.trim(), publishedStores: v.publishedStores, approvedListings: v.approvedListings};
}
function approvedPhoto(raw: unknown, origin: string) {
  if (typeof raw !== "string" || !raw.trim()) return null;
  try {
    const url = new URL(raw, origin);
    if (url.protocol !== "https:" || url.username || url.password || url.hash ||
      /(^|\/)(catalog-illustrations|draft-concepts|product-photo-pending)(\/|\.|$)/i.test(url.pathname) ||
      !/\.(jpe?g|png|webp|avif)$/i.test(url.pathname)) return null;
    return url.href;
  } catch { return null; }
}
function text(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0,max) : "";
}
export function buildDiscoveryItems(products: CatalogItem[], config: DiscoveryConfig): DiscoveryItem[] {
  const seen = new Set<string>();
  const result: DiscoveryItem[] = [];
  for (const product of products) {
    const id = text(product.id,150);
    const title = text(product.name,150);
    if (requiresSafetyReview({id,name:title,safetyReviewApproved:product.safetyReviewApproved===true}) || !id || !/^[A-Za-z0-9_-]{1,150}$/.test(id) || !title || seen.has(id) || product.status !== "Active" || typeof product.subdomain !== "string" || !config.publishedStores.includes(product.subdomain)) continue;
    // Variants require verified option-level price, inventory, selected URL and photo.
    // Existing schema lacks variant-level availability: exclude rather than guessing.
    if (Array.isArray(product.variations) && product.variations.some((v: any) => Array.isArray(v?.options) && v.options.length)) continue;
    if (!Object.hasOwn(config.approvedListings,id)) continue;
    const entry = config.approvedListings[id];
    if (!entry || typeof entry !== "object") continue;
    const brand = text(entry.brand,150);
    const description = text(entry.description,5000);
    const image = approvedPhoto(entry.image_url, config.origin);
    if (!brand || !description || !image || !["new","refurbished","used"].includes(entry.condition)) continue;
    // Verify that the owner-reviewed photo remains attached to the exact current product.
    if (!Array.isArray(product.images) || !product.images.some(url => approvedPhoto(url,config.origin) === image)) continue;
    const price = Number(product.retailMin);
    const inventory = Number(product.inventory);
    if (typeof product.retailMin !== "number" || typeof product.inventory !== "number" || !Number.isFinite(price) || price <= 0 || Math.abs(price * 100 - Math.round(price*100)) > 1e-6 || !Number.isSafeInteger(inventory) || inventory < 0) continue;
    seen.add(id);
    result.push({
      item_id:id,title,description,url:`${config.origin}/products/${encodeURIComponent(id)}`,
      brand,seller_name:config.sellerName,image_url:image,
      availability:inventory>0?"in_stock":"out_of_stock",
      price:`${price.toFixed(2)} USD`,target_countries:["US"],condition:entry.condition,
      is_eligible_search:true,is_ads_eligible:false,
    });
  }
  return result;
}
export function escapeHtml(value: string) {
  return value.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
}
export function jsonLd(item: DiscoveryItem) {
  return {
    "@context":"https://schema.org","@type":"Product",name:item.title,description:item.description,
    sku:item.item_id,image:[item.image_url],brand:{"@type":"Brand",name:item.brand},
    offers:{"@type":"Offer",url:item.url,price:item.price.split(" ")[0],priceCurrency:"USD",
      availability:item.availability==="in_stock"?"https://schema.org/InStock":"https://schema.org/OutOfStock",
      itemCondition:`https://schema.org/${item.condition==="new"?"NewCondition":item.condition==="used"?"UsedCondition":"RefurbishedCondition"}`,
      seller:{"@type":"Organization",name:item.seller_name}}
  };
}
export function toSitemap(items: DiscoveryItem[], origin: string, includeHelp = false) {
  const locs=[`${origin}/`,`${origin}/catalog`,...(includeHelp?[`${origin}/help`]:[]),...items.map(i=>i.url)];
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+locs.map(loc=>`<url><loc>${escapeHtml(loc)}</loc></url>`).join("\n")+'\n</urlset>\n';
}
export function toChatGptFeed(items: DiscoveryItem[]) {
  return items.map(item=>JSON.stringify(item)).join("\n")+(items.length?"\n":"");
}
export function toGoogleFeed(items: DiscoveryItem[], origin: string) {
  const e=escapeHtml;
  return '<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel><title>Products4thePeople</title><link>'+e(origin)+'</link><description>Reviewed product catalog</description>'+
    items.map(i=>`<item><g:id>${e(i.item_id)}</g:id><g:title>${e(i.title)}</g:title><g:description>${e(i.description)}</g:description><g:link>${e(i.url)}</g:link><g:image_link>${e(i.image_url)}</g:image_link><g:availability>${i.availability}</g:availability><g:price>${i.price}</g:price><g:brand>${e(i.brand)}</g:brand><g:condition>${i.condition}</g:condition></item>`).join("")+
    '</channel></rss>';
}
function layout(title: string, description: string, url: string, body: string, schema = "") {
  const e = escapeHtml;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${e(title)} | Products4ThePeople</title><meta name="description" content="${e(description.slice(0,160))}"><link rel="canonical" href="${e(url)}"><meta property="og:title" content="${e(title)}"><meta property="og:description" content="${e(description.slice(0,160))}">${schema}<style>body{font:16px system-ui,sans-serif;background:#f7f8f6;color:#17231f;margin:0}header,main,footer{max-width:1080px;margin:auto;padding:24px}header{border-bottom:1px solid #dfe3df}a{color:#176c61}h1{font-size:clamp(2rem,4vw,3rem);margin:12px 0}img{width:100%;max-width:520px;aspect-ratio:1;object-fit:contain;background:white;border-radius:12px}.product{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:40px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:20px}.card{display:block;padding:16px;border:1px solid #dfe3df;border-radius:12px;background:white}.cta{display:inline-block;background:#176c61;color:white;padding:14px 20px;border-radius:8px;text-decoration:none}.description{white-space:pre-wrap;line-height:1.6}@media(max-width:680px){.product{grid-template-columns:1fr;gap:18px}}</style></head><body><header><a href="/">Products4thePeople</a> / <a href="/catalog">Product catalog</a></header><main>${body}</main><footer>Products4thePeople · <a href="/">Storefront</a></footer></body></html>`;
}
export function renderProductPage(item: DiscoveryItem, origin: string) {
  const e=escapeHtml;
  // Escape HTML-significant characters in JSON script data to prevent script termination.
  const schema='<script type="application/ld+json">'+JSON.stringify(jsonLd(item)).replace(/</g,"\\u003c")+'</script>';
  const buyLink = `${origin}/#product/${encodeURIComponent(item.item_id)}`;
  const body=`<article class="product"><img src="${e(item.image_url)}" alt="${e(item.title)}" width="520" height="520"><div><p>${e(item.brand)}</p><h1>${e(item.title)}</h1><p class="description">${e(item.description)}</p><h2>$${e(item.price.split(" ")[0])}</h2><p>${item.availability==="in_stock"?"In stock":"Out of stock"}</p><p>Condition: ${e(item.condition)} · Sold by ${e(item.seller_name)}.</p><a class="cta" href="${e(buyLink)}">View product in store</a><p>Check shipping and delivery details in the storefront before ordering.</p></div></article>`;
  return layout(item.title,item.description,item.url,body,schema);
}
export function renderCatalogPage(items: DiscoveryItem[], origin: string) {
  const e=escapeHtml;
  return layout("Product catalog","Explore our reviewed product listings.",`${origin}/catalog`,
    '<h1>Product catalog</h1><p>Explore current product information and availability.</p><section class="grid">'+
    (items.length?items.map(i=>`<a class="card" href="${e(i.url)}"><img src="${e(i.image_url)}" alt="${e(i.title)}" loading="lazy" width="230" height="230"><h2>${e(i.title)}</h2><p>$${e(i.price.split(" ")[0])}</p><p>${i.availability==="in_stock"?"In stock":"Out of stock"}</p></a>`).join(""):"<p>No reviewed products are currently listed.</p>")+'</section>');
}

/** Keep internal costs, marketplace sourcing URLs and admin notes off public
 * storefront responses while preserving product card and variant fields. */
export function publicStorefrontProducts(products: Record<string, any>[]) {
  return products.filter(p=>p.status==="Active" && !requiresSafetyReview(p)).map(p=>({
    id:p.id,name:p.name,niche:p.niche,subdomain:p.subdomain,status:p.status,
    retailMin:p.retailMin,retailMax:p.retailMax,inventory:p.inventory,priority:p.priority,
    contentAngle:consumerCopy(p as any),customerDescription:p.publicDetailsApproved===true ? p.customerDescription:undefined,publicDetailsApproved:p.publicDetailsApproved===true,
    images:p.images,trustBadges:p.publicDetailsApproved===true?p.trustBadges:[],
    productHighlights:p.publicDetailsApproved===true?p.productHighlights:[],faqs:p.publicDetailsApproved===true?p.faqs:[],reviews:p.reviews,
    variations:p.variations?.map((v:any)=>({id:v.id,label:v.label,options:v.options?.map((o:any)=>({id:o.id,value:o.value,imageIndex:o.imageIndex}))})),
    seoTitle:p.publicDetailsApproved===true?p.seoTitle:undefined,seoDescription:p.publicDetailsApproved===true?p.seoDescription:undefined,
    // Compatibility placeholders for the old shared frontend Product shape.
    // Deliberately not actual supplier costs or links.
    costMin:0,costMax:0,shippingMin:0,shippingMax:0,marginEst:"",aliexpressSearchUrl:"",
  }));
}
