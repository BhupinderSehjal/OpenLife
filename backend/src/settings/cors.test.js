const test = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const express = require("express");
const configureApp = require("./config.js");

async function startApp(t, env) {
  const app = express();
  configureApp(app, env);
  const server = app.listen(0, "127.0.0.1");
  t.after(() => server.close());
  await once(server, "listening");
  return `http://127.0.0.1:${server.address().port}/api-docs/`;
}

test("development allows the local Vite frontend by default", async (t) => {
  const url = await startApp(t, { NODE_ENV: "development" });
  const origin = "http://localhost:5173";
  const response = await fetch(url, { headers: { origin } });
  assert.equal(response.headers.get("access-control-allow-origin"), origin);
});

test("production without configured origins sends no CORS grant", async (t) => {
  const url = await startApp(t, { NODE_ENV: "production" });
  const response = await fetch(url, { headers: { origin: "http://localhost:5173" } });
  assert.equal(response.headers.get("access-control-allow-origin"), null);
});

test("production preflight allows only exact configured origins", async (t) => {
  const url = await startApp(t, {
    NODE_ENV: "production",
    CORS_ORIGINS: "https://app.example.com, https://admin.example.com",
  });
  const cases = [
    ["https://app.example.com", true],
    ["https://admin.example.com", true],
    ["https://app.example.com.other.org", false],
  ];
  for (const [origin, allowed] of cases) {
    const response = await fetch(url, {
      method: "OPTIONS",
      headers: { origin, "Access-Control-Request-Method": "GET" },
    });
    const expected = allowed ? origin : null;
    assert.equal(response.headers.get("access-control-allow-origin"), expected);
  }
});
