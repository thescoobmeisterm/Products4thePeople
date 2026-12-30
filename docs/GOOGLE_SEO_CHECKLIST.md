# Google search readiness checklist (14-point reel)
Reference: https://www.instagram.com/reel/Df88-GlhZx9/ — observed vibecodingiseasy checklist on Dec 29. The actions below apply its guidance to a real ecommerce storefront. Nothing guarantees a Google ranking.

| Checklist item | What v1.26.0 prepares | Owner/live validation |
|---|---|---|
| HTML before JS | Server-rendered root with only reviewed catalog links; canonical product directory and full product pages. | Configure Plesk root proxy to Node or serve static fallback; inspect Search Console rendered HTML. |
| Real links | Approved product titles and catalog use anchor links with resolvable paths. | Verify from homepage and mobile. |
| Search Console | Recorded as owner activation step. | Verify canonical domain using DNS TXT or another supported method; submit sitemap. |
| Sitemap | The /sitemap.xml endpoint contains root and reviewed real product URLs, never draft/hash paths. | Check response 200, XML validity, indexed URLs. |
| Indexing directives | robots allows legitimate search crawlers but disallows admin/API/private draft concepts; 404s marked noindex. | Check live robots and X-Robots-Tag/noindex; do not block production pages accidentally. |
| Meaningful 404 | Unknown Express paths and inactive product IDs return real 404; known legacy entry redirects. | Confirm Plesk also returns 404 on unknown paths; no catch-all 200 rewrite. |
| One canonical URL | Canonical HTML product page and root; legacy application routes retained for shopping. | Redirect www/http duplicate hosts, use preferred https domain and canonical links. |
| Unique title | Reviewed product name and seller plus unique descriptions and schema. | Test search preview and avoid boilerplate/keyword stuffing. |
| Mobile content parity | Responsive layout uses same product content and real path on all devices. | Complete real device/mobile testing. |
| Image alt text | Product photos use descriptive title; AI concepts retain labels; lazy decode on card media. | Verify actual SKU photo plus helpful alt, not marketing claims. |
| Structured data | Product + Offer matching live catalog and photo condition implemented. | Run Google Rich Results test and Merchant Center diagnostics. |
| Core Web Vitals | Smaller JS by removing browser admin Medusa SDK; lazy card media, responsive layout and fixed image sizes. | Measure real LCP (target <=2.5s), INP (<=200ms), CLS (<=0.1) at 75th percentile on mobile/desktop; cannot claim pass without measurement. |
| Fact checking | Draft metadata and 23 research products are unverified, unpublished and have separate concept illustrations. Remove fake counts, testimonials and unsupported claim defaults. | Confirm supplier identity, SKU photos, fulfillment terms, cost, stock, factual product descriptions and safety claims. |
| Business presence | Google Merchant Center and free listings prioritized. | Google Business Profile only if eligible through real in-person customer interaction. Online-only ecommerce ordinarily does not qualify. Never create a fictional storefront/address. |

Official documentation:
- https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics
- https://developers.google.com/search/docs/appearance/core-web-vitals
- https://developers.google.com/search/docs/specialty/ecommerce/share-your-product-data-with-google
- https://support.google.com/business/answer/13763036
- https://developers.openai.com/commerce/specs/file-upload/products

Additional precautions: no mass low-quality AI pages, copied images, fake reviews, hidden manipulative prompts, fake purchases or unverified product markup. Prioritize Merchant Center data and an honest first-sale experiment after the actual ordering process is operational.
