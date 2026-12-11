const test = require("node:test");
const assert = require("node:assert/strict");
const { boot } = require("./helpers");

test("team data: 30 current, 67 classic and 30 all-time teams with unique ids", async t => {
  const app = await boot(t);
  const { DEFAULT_TEAMS: cur, EXTRA_TEAMS: extra } = app.win;
  const classic = extra.filter(x => x.cat === "classic"), allTime = extra.filter(x => x.cat === "allTime");
  assert.equal(cur.length, 30);
  assert.equal(classic.length, 67);
  assert.equal(allTime.length, 30);
  const ids = [...cur, ...extra].map(x => x.id);
  assert.equal(new Set(ids).size, ids.length);
});

test("team data: every team has five valid starters, colours and ratings", async t => {
  const app = await boot(t);
  for (const tm of [...app.win.DEFAULT_TEAMS, ...app.win.EXTRA_TEAMS]) {
    assert.equal(tm.starters.length, 5, tm.id);
    assert.equal(tm.starters.map(p => p[1]).join(), "PG,SG,SF,PF,C", tm.id);
    for (const [name, pos, ovr] of tm.starters) {
      assert.ok(name && pos, tm.id);
      assert.ok(ovr >= 60 && ovr <= 99, `${tm.id} ${name} ${ovr}`);
    }
    assert.match(tm.c1, /^#[0-9a-f]{6}$/i, tm.id);
    assert.match(tm.c2, /^#[0-9a-f]{6}$/i, tm.id);
    assert.ok(tm.ovr >= 60 && tm.ovr <= 99, tm.id);
    assert.ok(tm.conf === "E" || tm.conf === "W", tm.id);
  }
});

test("classic teams: ids, names, years and eras are derived from the season", async t => {
  const app = await boot(t);
  const c = app.win.EXTRA_TEAMS.find(x => x.id === "CHI96");
  assert.equal(c.name, "1995-96 Chicago Bulls");
  assert.equal(c.yr, "'96");
  assert.equal(c.era, "90s");
  assert.equal(c.abbr, "CHI");
  const eras = new Set(app.win.EXTRA_TEAMS.filter(x => x.cat === "classic").map(x => x.era));
  assert.deepEqual([...eras].sort(), ["00s", "10s", "60s", "70s", "80s", "90s"]);
  assert.equal(app.win.EXTRA_TEAMS.find(x => x.id === "SEA96").name, "1995-96 Seattle SuperSonics");
  assert.equal(app.win.EXTRA_TEAMS.find(x => x.id === "NJN02").name, "2001-02 New Jersey Nets");
  assert.equal(app.win.EXTRA_TEAMS.find(x => x.id === "A_LAL").name, "All-Time Los Angeles Lakers");
  assert.equal(app.win.EXTRA_TEAMS.find(x => x.id === "A_LAL").yr, "AT");
});

test("the 1999-00 Raptors are filed under 2000", async t => {
  const app = await boot(t);
  assert.ok(app.win.EXTRA_TEAMS.some(x => x.id === "TOR00" && x.name === "1999-00 Toronto Raptors"));
});
