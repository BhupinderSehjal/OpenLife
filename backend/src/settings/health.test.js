const test = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const configureApp = require("./config.js");

test("GET /health returns the app status and a timestamp without authentication", async (t) => {
  const app = express();
  configureApp(app);
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  }));

  const before = Date.now();
  const response = await fetch(`http://127.0.0.1:${server.address().port}/health`);
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type"), /application\/json/);
  const body = await response.json();
  assert.equal(body.status, "success");
  assert.equal(body.statusCode, 200);
  assert.equal(body.data.status, "ok");
  const timestamp = Date.parse(body.data.timestamp);
  assert.ok(timestamp >= before && timestamp <= Date.now());
});
