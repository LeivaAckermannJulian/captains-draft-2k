// Merges the coverage collected by every test file, prints a report and enforces the thresholds.
const fs = require("fs"), path = require("path");
const libCoverage = require("istanbul-lib-coverage");
const libReport = require("istanbul-lib-report");
const reports = require("istanbul-reports");

const ROOT = path.join(__dirname, "..");
const DIR = path.join(ROOT, ".coverage");
const THRESHOLD = { statements: 98, branches: 98, functions: 98, lines: 98 };

const map = libCoverage.createCoverageMap({});
if (!fs.existsSync(DIR)) { console.error("No coverage data found: run the tests first."); process.exit(1); }
for (const f of fs.readdirSync(DIR)) map.merge(JSON.parse(fs.readFileSync(path.join(DIR, f), "utf8")));

const ctx = libReport.createContext({ dir: path.join(ROOT, "coverage"), coverageMap: map });
reports.create("text").execute(ctx);
reports.create("html").execute(ctx);
reports.create("lcovonly").execute(ctx);

const s = map.getCoverageSummary().toJSON();
let failed = false;
for (const k of Object.keys(THRESHOLD)) {
  const pct = s[k].pct;
  if (pct < THRESHOLD[k]) { failed = true; console.error(`Coverage for ${k} is ${pct}% (required ${THRESHOLD[k]}%)`); }
}
if (failed) process.exit(1);
console.log(`Coverage OK: statements ${s.statements.pct}%, branches ${s.branches.pct}%, functions ${s.functions.pct}%, lines ${s.lines.pct}%`);
