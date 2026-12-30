import test from "node:test";
import assert from "node:assert/strict";
import { parseAgentKeys, authenticateAgent, prepareAgentProduct, decodeAgentImage, AgentProductError, AGENT_PRODUCT_EXAMPLE } from "../server/agent-api.ts";
const secret = "A".repeat(20) + "b".repeat(20);
const keys = parseAgentKeys(`timmy-bot:${secret},bad key:short,:nokey,x:tooshort`);
test("only well-formed agent keys are accepted and compared by name", () => {
  assert.equal(keys.length, 1);
  assert.deepEqual(authenticateAgent(`Bearer ${secret}`, keys), { name: "timmy-bot" });
  assert.equal(authenticateAgent(`Bearer ${secret}x`, keys), null);
  assert.equal(authenticateAgent(secret, keys), null);
  assert.equal(authenticateAgent(undefined, keys), null);
  assert.equal(authenticateAgent(`Bearer ${secret}`, []), null);
});
test("agents can create drafts but never publish", () => {
  const draft = prepareAgentProduct("new-item", { ...AGENT_PRODUCT_EXAMPLE, id: "ignored" }, undefined);
  assert.equal(draft.id, "new-item"); assert.equal(draft.status, "Draft");
  assert.equal(draft.publicDetailsApproved, false); assert.equal(draft.safetyReviewApproved, false);
  assert.throws(() => prepareAgentProduct("new-item", { ...AGENT_PRODUCT_EXAMPLE, status: "Active" }, undefined), (e) => e instanceof AgentProductError && e.status === 403);
  assert.equal(prepareAgentProduct("new-item", { ...AGENT_PRODUCT_EXAMPLE, status: "Review" }, undefined).status, "Review");
});
test("agents cannot self-approve or edit live products", () => {
  assert.throws(() => prepareAgentProduct("a-b", { ...AGENT_PRODUCT_EXAMPLE, publicDetailsApproved: true }, undefined), /owner-only/);
  assert.throws(() => prepareAgentProduct("a-b", { ...AGENT_PRODUCT_EXAMPLE, safetyReviewApproved: true }, undefined), /owner-only/);
  assert.throws(() => prepareAgentProduct("a-b", { name: "x" }, { id: "a-b", status: "Active" }), (e) => e.status === 409);
  const kept = prepareAgentProduct("a-b", { name: "Renamed" }, { id: "a-b", status: "Review", inventory: 5, name: "Old" });
  assert.equal(kept.name, "Renamed"); assert.equal(kept.inventory, 5); assert.equal(kept.status, "Review");
});
test("ids and image references are restricted", () => {
  assert.throws(() => prepareAgentProduct("../etc", {}, undefined));
  assert.throws(() => prepareAgentProduct("ok-id", { images: ["javascript:alert(1)"] }, undefined));
  assert.throws(() => prepareAgentProduct("ok-id", { images: ["http://insecure.example/x.png"] }, undefined));
  assert.doesNotThrow(() => prepareAgentProduct("ok-id", { images: ["https://cdn.example/x.png", "/uploads/abc-1.webp"] }, undefined));
});
test("uploads must be real images of the declared type and size", () => {
  const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47]), Buffer.alloc(20)]).toString("base64");
  assert.equal(decodeAgentImage(`data:image/png;base64,${png}`, 1000).extension, ".png");
  assert.throws(() => decodeAgentImage(`data:image/jpeg;base64,${png}`, 1000), /do not match/);
  assert.throws(() => decodeAgentImage(`data:image/svg+xml;base64,${png}`, 1000), /dataUrl/);
  assert.throws(() => decodeAgentImage(`data:image/png;base64,${png}`, 5), (e) => e.status === 413);
});
