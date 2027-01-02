import assert from "node:assert/strict";
import { test } from "node:test";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { createServer } from "node:net";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { setTimeout as delay } from "node:timers/promises";
import { requirePersistedContact, confirmLeadAfterSave } from "../src/lib/storefrontUX.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);

async function availablePort() {
  const socket = createServer();
  await new Promise((resolve, reject) => socket.once("error", reject).listen(0, "127.0.0.1", resolve));
  const { port } = socket.address();
  await new Promise((resolve, reject) => socket.close(error => error ? reject(error) : resolve()));
  return port;
}

test("newsletter contact storage failure returns non-success; explicit retry persists once", { timeout: 30000 }, async () => {
  const workingDir = await mkdtemp(join(tmpdir(), "p4tp-contact-test-"));
  const serverDir = join(workingDir, "server");
  const dbFile = join(serverDir, "db.json");
  // Use a regular file where the database directory belongs. A real write fails
  // even when CI runs with elevated file permissions, with no production data.
  await writeFile(serverDir, "intentional storage obstruction");
  const port = await availablePort();
  const base = `http://127.0.0.1:${port}`;
  const child = spawn(process.execPath, ["--import", pathToFileURL(require.resolve("tsx")).href, join(root, "server", "index.ts")], {
    cwd: workingDir,
    env: { ...process.env, NODE_ENV: "test", API_PORT: String(port), DATABASE_URL: "", STRIPE_SECRET_KEY: "", RESEND_API_KEY: "", TWILIO_ACCOUNT_SID: "", TWILIO_AUTH_TOKEN: "" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let logs = "";
  child.stdout.on("data", chunk => { logs += chunk; });
  child.stderr.on("data", chunk => { logs += chunk; });
  const stopped = new Promise(resolve => child.once("close", resolve));
  try {
    let health;
    for (let attempt = 0; attempt < 100; attempt++) {
      if (child.exitCode !== null) break;
      try {
        health = await fetch(`${base}/health`).then(r => r.json());
        if (health.ok) break;
      } catch { /* server starting */ }
      await delay(100);
    }
    assert.equal(health?.ok, true, logs);
    assert.match(health.dbMode, /Local File/);
    const email = "newsletter-fixture@example.test";
    const input = { email, customerName: "Synthetic Subscriber", source: "inline", niche: "general" };
    const submit = () => fetch(`${base}/api/contacts`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input),
    });

    const ui = { subscribed: false, dismissed: false, email };
    const confirm = () => {
      ui.subscribed = true;
      ui.dismissed = true;
      ui.email = "";
    };
    let lastResponse;
    const persist = async () => {
      const response = await submit();
      lastResponse = response.clone();
      await requirePersistedContact(response);
    };
    await assert.rejects(confirmLeadAfterSave(persist, confirm), /try again/i);
    assert.equal(lastResponse.status, 503);
    const failure = await lastResponse.json();
    assert.equal(failure.ok, false);
    assert.match(failure.error, /try again/i);
    assert.deepEqual(ui, { subscribed: false, dismissed: false, email });
    assert.match(logs, /Failed to write JSON DB/);
    assert.equal(await readFile(serverDir, "utf8"), "intentional storage obstruction");

    // Explicit retry only after restoring the file-store directory.
    await rm(serverDir);
    await mkdir(serverDir);
    await confirmLeadAfterSave(persist, confirm);
    assert.equal(lastResponse.status, 200);
    assert.equal((await lastResponse.json()).ok, true);
    assert.deepEqual(ui, { subscribed: true, dismissed: true, email: "" });
    let persisted = JSON.parse(await readFile(dbFile, "utf8"));
    assert.equal(persisted.contacts[email].email, email);
    assert.equal(persisted.contacts[email].customerName, input.customerName);
    const repeat = await submit();
    assert.equal((await repeat.json()).ok, true);
    persisted = JSON.parse(await readFile(dbFile, "utf8"));
    assert.deepEqual(Object.keys(persisted.contacts), [email]);
  } finally {
    child.kill();
    await stopped;
    await rm(workingDir, { recursive: true, force: true });
  }
});
