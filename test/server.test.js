const { test } = require("node:test");
const assert = require("node:assert/strict");
const fastify = require("fastify");
const { buildFrontend } = require("../server");

test("frontend serves UI and forwards API requests to the separate backend", async t => {
  // The frontend is independently testable: this small HTTP server represents
  // the separately deployed backend rather than importing its source code.
  const backend = fastify();
  backend.post("/api/v1/leads", async (request, reply) => {
    if (!request.body?.fullName) return reply.code(400).send({ success: false });
    return reply.code(201).send({ data: { id: "lead-test", ...request.body } });
  });
  backend.get("/api/v1/missing", async (_request, reply) => reply.code(404).send({ error: "Not Found" }));
  t.after(() => backend.close());
  const backendUrl = await backend.listen({ port: 0, host: "127.0.0.1" });
  const frontend = await buildFrontend({ backendUrl, logger: false });
  t.after(() => frontend.close());

  const page = await frontend.inject("/");
  assert.equal(page.statusCode, 200);
  assert.match(page.body, /Quick Painting Cost Estimator/);
  assert.equal((await frontend.inject("/missing.js")).statusCode, 404);

  const lead = await frontend.inject({
    method: "POST", url: "/api/v1/leads",
    payload: { fullName: "Integration Test", phone: "9876543210", location: "Coimbatore", serviceType: "Interior Painting" }
  });
  assert.equal(lead.statusCode, 201);
  const saved = lead.json().data;
  assert.equal(saved.id, "lead-test");
  assert.equal(saved.fullName, "Integration Test");

  const invalid = await frontend.inject({ method: "POST", url: "/api/v1/leads", payload: {} });
  assert.equal(invalid.statusCode, 400);
  const missing = await frontend.inject("/api/v1/missing");
  assert.equal(missing.statusCode, 404);
  assert.equal(missing.json().error, "Not Found");

  await backend.close();
  const unavailable = await frontend.inject("/api/v1/catalog/services");
  assert.equal(unavailable.statusCode, 502);
  assert.equal(unavailable.json().success, false);
});
