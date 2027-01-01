# ChurchOS recovery report

30 December 2026. Phase 0, Phase 1 and the first ScrollXR scene. For the state of the rebuilt Tabernacle, sign-in and tests,
see [TRACEABILITY](TRACEABILITY.md); the figures below describe the first recovery round.

## Why the site did not work

Four separate faults, each confirmed:

1. **The domain is gone.** `scrollchurchos.xyz` expired on 11 July 2026. The .xyz registry has no record of it, so it is no longer registered to anyone.
2. **The Netlify site is still up** at `endearing-mousse-0232e0.netlify.app`, but it calls `http://localhost:8000`, which is the visitor's own device. Every visitor sees "Error loading dashboard data".
3. **The menu is empty.** The code signs everyone in as an invented "Prophet Sarah, Nation Seer" with an empty permission list, which hides all eight modules. Typing an address such as `/holy-land` gives a 404 because no routing rule was set.
4. **The backend, as committed, cannot start.** `app/main.py` imports modules that are not in the repository. Railway recorded five deployments; the last, at `api.scrollchurchos.xyz`, went inactive on 28 July 2025.

## Findings

| Severity | Finding | File (July 2025) | Now |
|---|---|---|---|
| Critical | Backend cannot be imported | `app/main.py`, `app/routers/scroll_license.py:311` | Fixed |
| Critical | Activation link creates a user for any token, unchecked | `app/routers/scroll_license.py:287` | Fixed |
| High | New sign-ups get ministry access automatically | `app/auth.py` | Fixed |
| High | An Apostle could demote a Nation Seer | `app/routers/scroll_seal.py` | Fixed |
| High | AI told to be Jesus giving spiritual guidance | `app/routers/bible_characters.py` | Removed |
| High | Invented analytics, giving totals, participants and "Prayer Team Alerted" | several | Removed |
| High | `requirements.txt` and `start.sh` saved as UTF-16, with a Windows-only package | backend | Fixed |
| Medium | Google Analytics loaded for everyone without consent | `public/index.html` | Removed |
| Medium | 53,600 dependency and build files in Git | frontend | Untracked in its own PR |
| Medium | `.env` in public history | both | Placeholders only; no live keys matched the scan |
| Medium | Healthy status was a fixed sentence | `app/main.py` | Real checks |

## Module status

| Module | July 2025 | On this branch |
|---|---|---|
| Holy Land Scene | Emoji placeholder | Working 3D scene |
| Lessons, Scripture memory | - | Working |
| Dashboard, Prayer, Composer, Scroll Seal | Broken | Server tested; not yet run against live sign-in |
| Bible Character Room | Broken | Off until review |
| Go Live, Mobile Control | Simulated | Planned |

## What was tested, and how

| Check | Result | Kind |
|---|---|---|
| Backend tests | 12 passed | Firebase simulated |
| Start, migrate, roll back, back up and restore on PostgreSQL 16 | Passed | Real, local database |
| Frontend unit tests | 13 passed | Real |
| Browser tests with production security headers | 7 passed | Real Chrome, software graphics |
| VR session, controller movement, AR session | Passed | **Emulated** Quest 3 |
| iPhone AR model | Valid file, 2.2 MB | **Not opened on an iPhone** |
| Dependency scan, both apps | No known high-severity issue in shipped packages | Real |

Scene cost: at most 156 draw calls and 51,300 triangles on desktop, about 130 KB of 3D code compressed. Frame rate
is not reported because the test machine has no graphics card.

## Not verified

Any real headset or phone; AR surface placement; live Firebase sign-in; a deployed backend; screen-reader use;
WCAG 2.2 AA; theological or historical accuracy by a qualified reviewer.

## Staging

Netlify is still linked to this repository and builds a preview for pull requests into `main`:
<https://deploy-preview-3--endearing-mousse-0232e0.netlify.app>. Three Netlify sites watch the repository
(`endearing-mousse-0232e0`, `melodic-moonbeam-41aeae`, `stellar-beijinho-cc4d34`). Two are probably duplicates.
There is no backend staging, so ministry tools say "Not connected yet".

## Preservation

`main` is untouched in both repositories: frontend `487c84930a97b13f962c66a166d1938126fa3f80`, backend
`89e642357d6818845de392ecb160db3ec17df131`. No database, storage bucket or 3D asset was found, so none was changed.
