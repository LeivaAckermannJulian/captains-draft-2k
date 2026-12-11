# Captains Draft 2K

Captains Mode–style draft for NBA 2K: two captains alternate bans and picks from a team pool, with a turn clock, then play a series.
Draft estilo Captains Mode para NBA 2K: dos capitanes se turnan baneando y pickeando equipos de un pool, con reloj por turno, y después juegan una serie.

Static web app (HTML + CSS + vanilla JS, no build). Open `index.html` in a browser.

## Features
- Configurable ban/pick sequence (quick 1v1, Bo3, Bo5, custom), snake pick order, coin flip.
- Turn clock with optional reserve time; random pick on timeout (only from the pool).
- Team pool: choose categories (Current 30, Classic 67 from the NBA 2K23 list, All-Time 30), cap the pool size, draw at random or tick teams by hand.
- Series screen with random matchup draw (each captain uses a different team per game) and score tracking.
- English / Español interface (English by default).
- Team and starter OVR ratings are approximate and editable in the app (saved in the browser, JSON export/import).
- Crests are generated SVG (abbreviation + team colours); no official logos are included.

## Files
- `index.html`, `styles.css`, `app.js` — UI and draft logic
- `i18n.js` — EN/ES strings
- `teams.js` — the 30 current teams; `teams-extra.js` — classic and all-time teams

Ratings are from memory, not from the game, so adjust them to your 2K version with **Edit ratings**.

## Extra features

- **Rules**: each team only once across series, and a max total OVR per captain's picks (teams that make the limit impossible are disabled).
- **History and stats**: every finished series is saved in this browser (captains, teams, bans, results); open **Stats** for the tables.
- **Tournament**: single-elimination bracket for 2-16 captains; each match is a draft plus a series and the winner advances automatically.
- **Online draft** (aoe2cm style): *Create online draft* asks you to choose a role (host captain, guest captain or spectator) and gives you one URL for the other captain and one for spectators. When both captains are in, press *Start draft*. Each captain can only act on their own turn; the page that created the room runs the draft and must stay open. Connections use PeerJS (`vendor/peerjs.min.js`, MIT) with its free public broker, so only draft data travels.

## Tests

```
npm install
npm test
```

The suite (`test/*.test.js`, Node's built-in runner + jsdom) loads the real `index.html` and scripts in a simulated browser, instruments them with Istanbul and prints a coverage table. The run fails if statements, branches, functions or lines drop below 98 %. An HTML report is written to `coverage/` (git-ignored).

## Publishing

`.github/workflows/pages.yml` runs the tests and, if they pass, publishes the static app (no tests, no logos) to GitHub Pages on every push to `main`. Pages must be enabled once with source **GitHub Actions** (repository Settings → Pages). Online rooms need the app to be reachable by every guest, so share the Pages URL, not a local file.
