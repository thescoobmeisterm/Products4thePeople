import { createHash, timingSafeEqual } from "node:crypto";

// Scoped, draft-only access for AI agents. Agents can create and edit Draft/Review products and upload
// photos. They can never publish, touch Active products, orders, customers, settings or secrets.
const digest = (value: string) => createHash("sha256").update(value).digest();
const KEY_PATTERN = /^[A-Za-z0-9_-]{32,128}$/;
const NAME_PATTERN = /^[a-z0-9][a-z0-9_-]{0,31}$/;

export type AgentIdentity = { name: string };

/** AGENT_API_KEYS="name:secret,name2:secret2". Malformed entries are ignored (fail closed). */
export function parseAgentKeys(raw: string | undefined) {
  const keys: { name: string; hash: Buffer }[] = [];
  for (const entry of (raw || "").split(",")) {
    const index = entry.indexOf(":");
    if (index < 1) continue;
    const name = entry.slice(0, index).trim();
    const secret = entry.slice(index + 1).trim();
    if (NAME_PATTERN.test(name) && KEY_PATTERN.test(secret)) keys.push({ name, hash: digest(secret) });
  }
  return keys;
}

export function authenticateAgent(header: string | undefined, keys: { name: string; hash: Buffer }[]): AgentIdentity | null {
  const match = /^Bearer ([A-Za-z0-9_-]{32,128})$/.exec(header || "");
  if (!match) return null;
  const supplied = digest(match[1]);
  let found: AgentIdentity | null = null;
  for (const key of keys) if (timingSafeEqual(key.hash, supplied)) found = { name: key.name };
  return found;
}

const OWNER_ONLY_FIELDS = ["publicDetailsApproved", "safetyReviewApproved", "medusaId", "source"] as const;
const SAFE_IMAGE = /^(https:\/\/[^\s"'<>]+|\/uploads\/[A-Za-z0-9._-]+)$/;

export class AgentProductError extends Error {
  status: number;
  constructor(message: string, status = 400) { super(message); this.status = status; }
}

/** Build the record an agent may save. Throws AgentProductError when the request is not allowed. */
export function prepareAgentProduct(id: string, input: any, existing: any | undefined) {
  if (!/^[a-z0-9][a-z0-9-]{1,79}$/.test(id)) throw new AgentProductError("Product id must be lowercase letters, numbers and hyphens (2-80 chars).");
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new AgentProductError("Body must be a JSON product object.");
  if (existing && existing.status === "Active") {
    throw new AgentProductError("This product is Active (live). Agents cannot edit live products; ask the owner to unpublish it first.", 409);
  }
  const requested = input.status === undefined ? (existing?.status || "Draft") : input.status;
  if (requested !== "Draft" && requested !== "Review") {
    throw new AgentProductError("Agents may only save products as Draft or Review. Publishing is an owner action.", 403);
  }
  const product: any = { ...(existing || {}), ...input };
  for (const field of OWNER_ONLY_FIELDS) {
    if (field in input && existing?.[field] !== input[field]) throw new AgentProductError(`Field ${field} is owner-only.`, 403);
    if (existing && field in existing) product[field] = existing[field]; else delete product[field];
  }
  product.id = id;
  product.status = requested;
  product.source = "local";
  product.publicDetailsApproved = false;
  product.safetyReviewApproved = false;
  if (product.images !== undefined) {
    if (!Array.isArray(product.images) || product.images.length > 12 || !product.images.every((url: unknown) => typeof url === "string" && SAFE_IMAGE.test(url))) {
      throw new AgentProductError("images must be up to 12 https:// URLs or /uploads/ paths returned by the agent upload endpoint.");
    }
  }
  return product;
}

export const AGENT_PRODUCT_EXAMPLE = {
  id: "pet-hair-roller-reusable",
  name: "Reusable Pet Hair Roller",
  niche: "Pets",
  subdomain: "pets",
  status: "Draft",
  priority: 10,
  costMin: 4.5, costMax: 4.5,
  shippingMin: 2.99, shippingMax: 2.99,
  retailMin: 19.99, retailMax: 19.99,
  marginEst: "$12.50 est.",
  inventory: 0,
  aliexpressSearchUrl: "",
  aliexpressProductId: "1005006123456789", // numeric product ID from the AliExpress URL (needed for live shipping quotes)
  aliexpressSkuId: "12000038123456789", // numeric SKU/variant ID being sold
  contentAngle: "One-line angle for ads and the product page.",
  customerDescription: "Plain-language description shown to shoppers. No unverified claims.",
  images: [], // add paths returned by POST /api/agent/media
  trustBadges: ["Secure Checkout"],
  productHighlights: [{ id: "reusable", label: "Reusable", description: "Specific, verifiable benefit." }],
  faqs: [{ id: "shipping", question: "When will it ship?", answer: "Use only the owner-approved shipping policy wording." }],
  seoTitle: "Reusable Pet Hair Roller | Products4ThePeople",
  seoDescription: "Under 160 characters, factual.",
};

export const AGENT_RULES = [
  "Authenticate with header: Authorization: Bearer <agent key>. No cookies.",
  "PUT /api/agent/products/:id creates or updates a product. Status can only be Draft or Review.",
  "Active (live) products cannot be edited by agents. Publishing is done by the owner in the admin.",
  "Set aliexpressProductId and aliexpressSkuId (digits only, from the AliExpress listing) so shipping can be quoted per customer.",
  "inventory must reflect verified supplier stock; use 0 until verified. Do not invent reviews, certifications, shipping times or refund promises.",
  "Upload photos with POST /api/agent/media {fileName, dataUrl: data:image/(png|jpeg|webp);base64,...} (max 8 MB) and put the returned path in images.",
  "Only use photos you have the right to use. Real product photos are required before the owner can publish.",
  "Every agent write is recorded in an audit log with the agent name.",
];

const IMAGE_TYPES: Record<string, string> = { "image/png": ".png", "image/jpeg": ".jpg", "image/webp": ".webp" };
export function decodeAgentImage(dataUrl: unknown, maxBytes: number) {
  const match = typeof dataUrl === "string" ? /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl) : null;
  if (!match) throw new AgentProductError("dataUrl must be a base64 data URL of type image/png, image/jpeg or image/webp.");
  const bytes = Buffer.from(match[2], "base64");
  if (bytes.length === 0 || bytes.length > maxBytes) throw new AgentProductError(`Image must be between 1 byte and ${Math.floor(maxBytes / 1048576)} MB.`, 413);
  const head = bytes.subarray(0, 12);
  const okMagic = match[1] === "image/png" ? head.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))
    : match[1] === "image/jpeg" ? head[0] === 0xff && head[1] === 0xd8
    : head.subarray(0, 4).toString("latin1") === "RIFF" && head.subarray(8, 12).toString("latin1") === "WEBP";
  if (!okMagic) throw new AgentProductError("File contents do not match the declared image type.");
  return { bytes, extension: IMAGE_TYPES[match[1]] };
}
