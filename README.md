# Ontario G1 prep

A web app to practise for the Ontario G1 knowledge test: mock tests, practice by topic, road signs, a study guide and a road test checklist. It has no server and no tracking, and it works offline once installed.

## Use it

- **Computer:** open `dist/Ontario-G1-Prep.html` in a browser.
- **Phone:** open https://omair-karim.github.io/ontario-g1-prep/ and add it to the Home Screen (iPhone: Safari, Share, Add to Home Screen). After that it works offline.

GitHub Pages serves the `docs/` folder on `main`, so a push updates the site.

## Change it

| File | What is in it |
| --- | --- |
| `src/questions*.js` | Rule questions, by topic |
| `src/official.js` | The ministry's eight sample questions, word for word |
| `src/signs*.js` | Signs, lights, markings and hand signals, drawn as SVG |
| `src/app.js`, `src/style.css`, `src/index.html` | The app |

Each rule question is `[topic, question, right answer, [three wrong answers], reason]`. Run `npm run build` after a change; it needs only Node. It writes `docs/` and `dist/Ontario-G1-Prep.html`.

To test, run `npm install`, then `npm test`. Set `CHROME` to the path of a Chrome or Chromium program.

## Sources and rights

- Rules were checked against the [official Driver's Handbook](https://www.ontario.ca/document/official-mto-drivers-handbook) and other ontario.ca pages in December 2026. The real G1 questions are not published.
- The questions in `src/official.js` are © King's Printer for Ontario, 2016. They may be reproduced unchanged, with credit, for non-commercial use only. Remove them before any commercial use.
- All other questions are original. The Overpass font is under the SIL Open Font License (`src/overpass-LICENSE.txt`).
- This is a study aid, not made or approved by the Ministry of Transportation or DriveTest.
