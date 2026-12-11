const test = require("node:test");
const assert = require("node:assert/strict");
const { boot } = require("./helpers");

test("boots in English with the setup screen and 30 current teams selected", async t => {
  const app = await boot(t);
  assert.equal(app.doc.documentElement.lang, "en");
  assert.ok(app.visible("setup"));
  assert.equal(app.$("poolCount").textContent, "30 / 30 teams selected");
  assert.equal(app.qa(".pchip").length, 30);
  assert.equal(app.$("btnStart").disabled, false);
});
