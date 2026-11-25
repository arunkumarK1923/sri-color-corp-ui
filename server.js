const path = require("node:path");
const fastify = require("fastify");
const fastifyStatic = require("@fastify/static");

async function buildFrontend(options = {}) {
  const app = fastify({ logger: options.logger ?? true });
  const backendUrl = new URL(options.backendUrl || process.env.BACKEND_URL || "http://127.0.0.1:4000");
  const apiPrefix = options.apiPrefix || process.env.BACKEND_API_PREFIX || "/api/v1";

  // Browser requests remain same-origin; only this server contacts the backend.
  app.route({
    method: ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    url: "/api/v1/*",
    handler: async (request, reply) => {
      try {
        const target = new URL(backendUrl);
        const incoming = new URL(request.raw.url, "http://localhost");
        target.pathname = apiPrefix.replace(/\/$/, "") + incoming.pathname.slice("/api/v1".length);
        target.search = incoming.search;
        const headers = {};
        for (const name of ["content-type", "authorization", "accept", "x-request-id"]) {
          if (request.headers[name]) headers[name] = request.headers[name];
        }
        const response = await fetch(target, {
          method: request.method,
          headers,
          body: request.body === undefined ? undefined : JSON.stringify(request.body),
          signal: AbortSignal.timeout(10000),
          redirect: "manual"
        });
        reply.code(response.status);
        if (response.headers.has("content-type")) reply.header("content-type", response.headers.get("content-type"));
        return reply.send(Buffer.from(await response.arrayBuffer()));
      } catch (error) {
        request.log.warn({ err: error }, "Backend request failed");
        return reply.code(502).send({ success: false, message: "The service is temporarily unavailable. Please try again." });
      }
    }
  });

  await app.register(fastifyStatic, { root: path.join(__dirname, "public") });
  return app;
}

async function start() {
  const app = await buildFrontend();
  await app.listen({
    port: Number(process.env.FRONTEND_PORT) || 3000,
    host: process.env.FRONTEND_HOST || "127.0.0.1"
  });
}

if (require.main === module) {
  start().catch(error => { console.error(error); process.exit(1); });
}

module.exports = { buildFrontend, start };
