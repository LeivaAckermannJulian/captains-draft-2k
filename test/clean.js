// Removes stale coverage data before a test run.
const fs = require("fs"), path = require("path");
for (const d of [".coverage", "coverage"]) fs.rmSync(path.join(__dirname, "..", d), { recursive: true, force: true });
