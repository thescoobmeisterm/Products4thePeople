# Agent product API (draft-only)

Lets an AI agent add and update product listings without admin credentials. Agents can only save Draft or Review products and upload photos. They cannot publish, edit live (Active) products, or touch orders, customers, settings or secrets. Publishing stays an owner action in the admin.

## Setup (owner, once)
1. Generate a key per agent (32+ chars, letters/digits/`-`/`_`): `openssl rand -base64 36 | tr '+/' '-_' | tr -d '='`.
2. Add to the server `.env`: `AGENT_API_KEYS=timmy-bot:<key>` (comma-separate more agents: `name:key,name2:key2`). Names are lowercase `a-z0-9_-`.
3. Restart the API. Revoke an agent by removing its entry and restarting.
4. Give the agent the key through a secret store, never chat or the repo.

## Calls (header `Authorization: Bearer <key>`)
- `GET /api/agent/template` rules and a complete example product.
- `GET /api/agent/products` list with status and `editableByAgent`.
- `GET /api/agent/products/:id` one product.
- `PUT /api/agent/products/:id` create or update (status must be `Draft` or `Review`). Validates against the same product schema as the admin and returns field-level errors (422).
- `POST /api/agent/media` body `{"dataUrl":"data:image/png|jpeg|webp;base64,..."}` (max 8 MB, content checked) returns `{"path":"/uploads/..."}` for the product `images` array.

## Safety rules enforced by the server
- Status can only be Draft or Review (403 otherwise). Active products return 409.
- `publicDetailsApproved`, `safetyReviewApproved`, `medusaId`, `source` are owner-only.
- Images must be https URLs or /uploads paths.
- Failed key attempts are rate limited (10 per 15 minutes per IP). Every write is appended to `server/agent-audit.log` with the agent name.
- Agents must not invent reviews, certifications, shipping times or refund promises, and must use `inventory: 0` until supplier stock is verified.
