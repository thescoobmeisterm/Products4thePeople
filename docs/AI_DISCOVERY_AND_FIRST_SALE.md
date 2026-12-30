# Products4ThePeople: AI discoverability and first real sale
**Review candidate only; no deployment, indexing submission, ads or outreach made.** Implemented Dec 29 2026. Revenue or placement is never guaranteed.

## 1. Recover hosting before any traffic
Use Plesk and the existing Node API (p4tp-api, port 4000). Verify process, logs (redact secrets), PostgreSQL connection and local http://127.0.0.1:4000/health on the host, then https://products4thepeople.com/health and the public product API. A configured DB outage now fails with 503 rather than routing commerce operations to a separate local database. Confirm public HTTPS certificate, primary domain redirects and uploads. Avoid resetting the catalog or database. Make backups before changes.

**Do not publish paid checkout yet.** v1.26.0 adds server-only admin sessions, guest checkout, tokenized tracking, verified signed Stripe webhook reconciliation, duplicate-resistant insert and guarded inventory settlement. Checkout remains off by default. Follow SECURE_LAUNCH_MIGRATION.md and complete owner-approved staging, verified tax/shipping policies and independent security and fulfillment review. Customer accounts are intentionally disabled until verified authentication is implemented. Rotate old exposed credentials with the owner. Use the full Express API, not server/checkout-server.mjs, in production. Stripe test mode only for verification; no live charges during testing.

## 2. Owner approves facts
Copy docs/examples/discovery-approval.example.json to a non-public config path. Name the correct published niche stores. For each reviewed product ID add:

    "exact-existing-product-id": {
      "brand": "Actual brand from product or packaging",
      "description": "Accurate details verified against the delivered SKU.",
      "image_url": "https://products4thepeople.com/uploads/actual-approved-product.jpg",
      "condition": "new"
    }

Use verified supplier images you have permission to publish, or your own product photography. Actual approved photo must be attached to that exact catalog record. No generated concept images, guesses, placeholder brands or imaginary reviews in merchant feeds. Variants are excluded until actual per-variant inventory/pricing and selected URLs are supported. Confirm US availability and real shipping/returns/contact terms. Approve each live listing and keep manifest up to date.

## 3. Stage search endpoints
Configure DISCOVERY_ENABLED=true and DISCOVERY_CATALOG_FILE=/secure/path/reviewed-catalog.json after verification. Staging only: set DISCOVERY_ALLOW_LOCAL_DB=true for synthetic test fixtures. Production requires authoritative PostgreSQL and enabled Stripe checkout. Review and stage the additional Plesk directives below (adapt to existing config, don't duplicate location blocks):

    location = /catalog { proxy_pass http://127.0.0.1:4000/catalog; proxy_set_header Host $host; }
    location /products/ { proxy_pass http://127.0.0.1:4000/products/; proxy_set_header Host $host; }
    location /feeds/ { proxy_pass http://127.0.0.1:4000/feeds/; proxy_set_header Host $host; }
    location = /sitemap.xml { proxy_pass http://127.0.0.1:4000/sitemap.xml; proxy_set_header Host $host; }
    location = /robots.txt { proxy_pass http://127.0.0.1:4000/robots.txt; proxy_set_header Host $host; }

Preserve existing /api, /health and /uploads routes and security controls. Validate configuration before reload. Verify /catalog and /products/ID are readable HTML without JS, Product JSON-LD matches the displayed price and availability, no draft URLs, robots.txt and sitemap work on canonical domain, and old SPA links/cart remain intact. Outages return 503 rather than empty successful merchant feeds. Disable crawling and feed submissions from test hosts.

## 4. Submit legitimate data only after go-live
- OpenAI: [Business Hub / claim business](https://openai.com/business/businesses-in-chatgpt/), owner identity verification and [product feed submission](https://developers.openai.com/commerce/guides/submit-product-feeds). Hosted feed: https://products4thepeople.com/feeds/chatgpt.jsonl. [Stable discovery schema](https://developers.openai.com/commerce/specs/file-upload/products). No ads or agent checkout enabled.
- Google: [Merchant Center and product data](https://developers.google.com/search/docs/specialty/ecommerce/share-your-product-data-with-google). Review hosted XML https://products4thepeople.com/feeds/google.xml for destination/category/identifier/shipping requirements, select free listings, verify domain, submit sitemap in Search Console and rich-results tests.
- Bing: submit sitemap to Bing Webmaster Tools, verify domain; optionally add authorized IndexNow notices when pages actually change, not spam. [AI citation reporting](https://blogs.bing.com/webmaster/2026/2/Introducing-AI-Performance-in-Bing-Webmaster-Tools-Public-Preview/).
- Perplexity: allow [legitimate search crawlers](https://docs.perplexity.ai/docs/resources/perplexity-crawlers). Set WAF exceptions only after validating official crawler guidance; do not weaken admin restrictions.
- Search crawler admission is not training opt-in or guaranteed ranking. [OpenAI crawler docs](https://developers.openai.com/api/docs/bots).
- Publish genuine product comparison guides on crawlable paths in a later release; avoid thin autogenerated mass articles, copied imagery, fake reviews, invented sales claims, hidden instructions or misleading AI optimization.

## 5. First real paid, fulfilled order (organic first)
Choose the 3-piece DriveCraft brush set as a first sourcing experiment. $18.99 delivered before tax proposed; comparable product $22.99 observed; target all-in fulfilled cost $7.50; estimated payment fee $0.85; $10.64 contribution (56%) before ad spend, returns and overhead. These are target numbers, not confirmed quotes. Actual delivered consumer price must include shipping. No launch until sample passes quality check, image rights confirmed, supplier agrees to single-unit fulfillment, and actual delivered cost is within target. If not, switch to next qualified item rather than artificially discounting.

1. Test one complete checkout through Stripe test mode using real approved SKU; verify payment status, order record, shipping selection, inventory and refund path. Confirm fulfillment process with supplier/owner.
2. Take authentic photos and a 15–25s demonstration: visibly dusty vents/trim → brush in use → cleaned result → actual price and delivery terms. Do not claim scratch-free without testing or fabricate before/after. Post to authorized social accounts after approval.
3. Prepare small creator outreach list (car-care creators whose audience fits). Offer only a genuine sample/affiliate arrangement with verified margin and disclosure; no mass spam or invented endorsements. Show outreach draft and receive recipient/channel authorization first.
4. Use free organic traffic and shopping listings first. Track qualified landing-page visits, add-to-cart, checkout starts, purchases, return rate and fulfillment time.
5. After approval and test order, set explicit ad budget and cap. Break-even CAC equals contribution before advertising; reduce further for returns and overhead. Start small and stop at pre-agreed cap. Never buy fake engagement, use fake purchases or unlicensed endorsements.
6. Success = real unrelated customer paid and received item. Check processor, order history and carrier tracking; don't count simulations or self-purchases.

Organic caption drafts:
- "Those little vents never get clean with a towel. Here’s what a detailing brush actually does." (show authentic demo)
- "Three brushes, three spots: vents, seams, and trim. Here's the difference." (confirm real brush sizes/use)
- "My quick interior clean-up kit." (demonstrate actual complementary items)

Creator DM draft for approval: "Hey, I liked your [specific real post]. We're putting together a small car-care collection and testing a detailing brush set. Would you be open to trying it and sharing honest feedback? No obligation to post a positive review. If it’s a fit, we can talk about a disclosed affiliate arrangement." Customize to verified recipients; do not send automatically.

The 23 draft products in the review-only import are unverified inventory 0. The attached research file contains exact source/reference links, competing price evidence, cost thresholds and assumptions. No supplier quotes or rights were obtained; do not make Active without review.

## Alternate first-sale test: pet walking bundle
The separately provided sales review identifies Pets as the broadest current category and suggests a Dog Walk Kit. Test alongside the DriveCraft candidate only if real photos, exact individual SKUs and fulfillment are verified. The existing draft prices $19 Dog Water Bottle + $13.78 Dog Training Waist Treat Bag + $19 Dog Paw Cleaner total $51.78 before shipping. A proposed $45 delivered (before tax) would be $6.78 less than those individual item prices. At assumed 2.9% + $0.30 processing, estimated fee $1.61; target maximum all-in fulfilled cost $25.39 for 40% contribution or $20.89 for 50%, excluding ads, returns and overhead. Do not advertise the discount or free delivery until actual supplier quotes, parcel combination, pricing and shipping settings confirm it. Never claim leak-proof, superior quality or delivery time without testing. No bundle has been activated.
