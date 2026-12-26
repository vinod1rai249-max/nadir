# Nadir: Winter Immunity Planner for Chemo Patients

[![CI](https://github.com/vinod1rai249-max/nadir/actions/workflows/ci.yml/badge.svg)](https://github.com/vinod1rai249-max/nadir/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Nadir estimates the days of a chemo cycle when immunity is typically lowest, overlays local flu, COVID and RSV activity plus cold weather, and shows which days look lower-risk for errands, visits and travel. Every rating comes with the two to four facts behind it, each with its source and date.

**Live demo: https://nadir-yax4.onrender.com/app/** (free host: the first visit after idle can take about a minute; the app tells you while it wakes up).

Entry for the CodeTheCure Winter Hackathon (Devpost), category Patient Experience & Support. Submission deadline: Jan 6, 2027, 10:30 IST.

> Nadir is a planning and education tool. It is not medical advice and does not diagnose, treat or predict your blood counts. Low-immunity days are estimated from typical patterns and may differ for you. Always follow your oncology care team's instructions. If you have a temperature of 100.4°F (38°C) or higher, or feel unwell, call your care team right away. In an emergency, call your local emergency number.

![Today screen](docs/screenshots/today.png)

## Screenshots

| | |
| --- | --- |
| ![Calendar](docs/screenshots/calendar.png) | ![Day detail with the Why list](docs/screenshots/day-detail.png) |
| ![Fever plan](docs/screenshots/fever.png) | ![Setup](docs/screenshots/setup.png) |

Phone view, English and Hindi (Delhi demo):

<img src="docs/screenshots/today-mobile.png" alt="Today screen on a phone" width="260"> <img src="docs/screenshots/delhi-hindi-mobile.png" alt="Delhi demo in Hindi on a phone" width="260">

- Hackathon abstract draft: [docs/abstract.md](docs/abstract.md). Items that need a person (clinical review, translation review, quotes): [docs/review-pack.md](docs/review-pack.md).
- Design: [docs/design.md](docs/design.md) (wins for build details). Blueprint with the clinical evidence and judging strategy: [docs/BLUEPRINT.md](docs/BLUEPRINT.md). Implementation plan: [docs/plan.md](docs/plan.md).
- Problem brief and blueprint PDF: [project-problem-statement/](project-problem-statement/).

## What it does

1. Enter your regimen, last infusion date, cycle length and city or ZIP. No account; the cycle is saved only in your browser.
2. See 14 days with a rating per activity (Go, Go with care, Avoid if you can) shown as three icons on each day, the likely low-immunity window, and three virus chips with the week they cover.
3. Tap a day for the "Why" list (facts with sources), precautions linked to OncoLink and CDC pages, and a better day nearby.
4. A fever plan is always one tap away (100.4°F / 38°C, call your care team now, saved after-hours number).
5. Share a read-only caregiver link, print a one-page plan for the oncology visit, switch between English, Spanish and Hindi (Spanish and Hindi are machine-translated and marked beta). A Philadelphia demo patient and a Delhi demo (Hindi) are one click from the welcome screen.

## Review and feedback

Nadir has not yet had clinical review, and its Hindi and Spanish text has not been checked by native speakers. Help is welcome, and no account other than GitHub is needed. Use the [issue forms](https://github.com/vinod1rai249-max/nadir/issues/new/choose):

- **Clinician review** (nurse, pharmacist, doctor): check the nadir windows and the fever wording, about 5 minutes.
- **Translation review** (Hindi or Spanish): read the safety text in your language.
- **Tester feedback** (anyone): try the demo patient and say what was clear or confusing.

Please do not post personal health information. Message templates for asking people to review are in [docs/review-pack.md](docs/review-pack.md).

## Path to real use

Nadir needs no account, no key and no database, so it can be handed out as a link: an oncology nurse navigator or infusion-centre educator can share it at the infusion visit, next to the printed neutropenia precautions, and patients can print the one-page plan to bring to their next appointment. Before any clinic uses it, a clinician should review the regimen windows and wording (see Security and limitations). It costs nothing to run on a free host, and the data feeds are public.

## Architecture

```mermaid
flowchart LR
  B["Browser (React)<br/>cycle in localStorage<br/>share link in URL #"] -- "POST /api/v1/plan" --> R["FastAPI routes/v1"]
  R --> S["services/plan_service"]
  S --> D["data_sources/* (httpx + JSON cache + snapshots)"]
  S --> E["engine/* (pure, no I/O)"]
  D --> C["CDC wastewater (US states)"]
  D --> W["WHO FluNet (other countries)"]
  D --> M["Open-Meteo forecast + geocoding"]
  E --> S
  S -- "14 DayPlans" --> B
```

The browser sends the cycle (dates, regimen and place) with every plan request; the server never stores or logs it (only path, status and duration are logged). The place name is also sent to Open-Meteo to find it on the map and get the weather. The engine has no I/O. Feeds fall back in this order: fresh cache, live fetch, stale cache, bundled snapshot (Philadelphia and Delhi), then "No recent data".

Rating rule (all numbers in `nadir_planner/config/configuration.yaml`): points = phase (lower 1, nadir 2) + community level (Moderate 1, High or Very High 2) + 1 for an icy day (errands and travel only). Errands: Care at 2, Avoid at 4. Visits: Care 2, Avoid 3. Travel: Care 1, Avoid 2. A G-CSF shot adds a note only and never changes a rating.

## Local setup

Requirements: [uv](https://docs.astral.sh/uv/) (manages Python 3.11) and, only to rebuild the UI, Node 22+.

### 1. Create the environment and install dependencies

```bash
uv sync
```

### 2. Configure environment variables

Optional. No API keys are needed because every feed is public. Copy `.env.example` to `.env` to override the data directory or HTTP timeout (variables are prefixed `NADIR_`).

### 3. Run the application

```bash
uv run python main.py        # http://127.0.0.1:8000/app/
```

### 4. Optional frontend setup and build

`frontend/dist` is committed so the app runs without Node.js. To rebuild it or use the dev server:

```bash
cd frontend && npm install && npm run build
npm run dev                  # Vite dev server with an /api proxy to port 8000
```

### Editable package installation

`uv sync` installs the project in editable mode. With plain pip: `python -m venv .venv`, activate it, then `pip install -e . pytest ruff`.

## Data sources

| Feed | Used for | Cache |
| --- | --- | --- |
| [CDC wastewater viral activity, atcp-73re](https://catalog.data.gov/dataset/cdc-wastewater-viral-activity-level-for-sars-cov-2-influenza-a-and-rsv) | US state COVID, flu A, RSV levels (state median mapped with CDC's published cutoffs) | 6 h |
| [WHO FluNet](https://www.who.int/toolkits/flunet) | Flu outside the US: weekly % positive vs the country's own previous 52 weeks | 12 h |
| [Open-Meteo](https://open-meteo.com/en/docs) | Geocoding (city or ZIP) and a 16-day forecast | 30 d / 1 h |

Regimen timing (AC days 10-14, docetaxel 5-10, paclitaxel 9-13, other 7-12) comes from the sources listed in `nadir_planner/config/configuration.yaml` and on the in-app Sources screen. The window is a display rule, not a clinical claim, and a care-team override always wins. Recorded feed responses used by the tests are in `tests/fixtures/`; `scripts/record_fixtures.py` re-records them and `scripts/build_snapshots.py` rebuilds the bundled snapshots.

## Docker

```bash
docker build -t nadir .
docker run --rm -p 8000:8000 nadir       # http://localhost:8000/app/
```

`./build-and-push-docker-image.sh [tag]` builds the image; set `REGISTRY=ghcr.io/<user>` (or a Docker Hub user) to also push it.

## Render deployment

Create a Render free web service from the GitHub repo using the Dockerfile (no build command needed; Render passes `$PORT`). The free tier sleeps after 15 minutes and takes about a minute to wake, and its disk is wiped on restart, which is why bundled snapshots exist. Open the URL a few minutes before anyone needs it. Fallback: the `docker run` command above.

## Tests and evaluation

```bash
uv run ruff check . && uv run pytest -q          # engine, data sources, API, golden scenarios
cd frontend && npm test                          # vitest: store, share link, i18n, formats
cd frontend && npx playwright install chromium && npm run test:e2e   # desktop + mobile, offline fixture server
```

No test touches the network or the real clock. Playwright starts `tests/nadir_server.py` (the real app with fixture feeds, server clock pinned to 2026-12-26) and pins the browser clock to the same day. Golden calendar cases live in `scenarios/calendar_cases.json` (the equivalent of the reference repo's `benchmarks/`).

## Monitoring

- `GET /api/v1/health` returns `status`, the last fetch time per feed and `feed_stats`: counters per feed (`geocode`, `forecast`, `cdc`, `flunet`) for `live`, `cache_hit`, `stale_cache`, `snapshot` and `missing` outcomes. They are counts only, never queries or values, and reset when the process restarts. A growing `snapshot` or `missing` count means a public feed is failing and the app is running on its fallbacks.
- `uv run python scripts/check_deployment.py https://<service>.onrender.com` checks health, the UI, and a demo plan end to end. Stale feed data is a warning, any other problem is a failure (exit code 1). Run it after warming the URL and before judging.
- For uptime alerts, point a free external monitor (for example UptimeRobot) at `/api/v1/health` with a 5-minute interval. This also keeps the free Render instance warm.
- Render's own health check uses the same path (`render.yaml`).

Only four regimen choices are included because every window must cite a source; other regimens use the general 7 to 12 day CDC range until a citable window is added (see docs/review-pack.md).

## How AI was used

This project was built with Claude Code (Anthropic) as a coding assistant: design, code, tests and documentation were written by the AI with the author directing, reviewing and approving the work. All clinical statements come from the cited public sources (OncoLink, CDC, drug labels), not from the model. Spanish and Hindi text was machine-translated and is marked beta until a native speaker reviews it.

## License

[MIT](LICENSE).

## Security and limitations

- No accounts, no database, no server-side storage of patient data. The cycle lives in the browser; share links carry it in the URL fragment (never sent to the server) and never include the phone number. Anyone with a share link can see that plan.
- Not medical advice: no lab values, ANC prediction, dosing or G-CSF advice. Ratings use "typical pattern" wording and fever always routes to the care team. A test (`frontend/src/i18n/wording.test.ts`) fails the build if any shown text in any language claims a diagnosis, dose, prediction or that a day is "safe".
- Wastewater data is weekly and lags; FluNet is national and lab-based, so it is less precise than CDC state data. Data older than 21 days counts as missing and is shown as "No recent data".
- Future infusions are assumed to stay on schedule. Windows that do not fit the chosen cycle length (for example paclitaxel on a 7-day cycle) ask the person to enter their care team's days.
- Clinical review: the nadir windows and wording come from the cited public sources and have not yet been reviewed by a clinician; the Sources screen says so. A self-review checklist and a back-translation check of the Hindi and Spanish safety text are in docs/review-pack.md.
- Hindi and Spanish text still need native-speaker review (English is shown beneath them on the fever card and disclaimer).
- Render's free tier cold-starts in about a minute.

Logging and errors: `nadir_planner/logger` writes JSON lines to the console and to `logs/` (git-ignored), and logs only the request path, status code, duration and a request id (also returned as `X-Request-ID`), never request bodies, locations, dates or phone numbers. httpx request logging is switched off because it would print the typed location. Expected failures use typed exceptions with stable error codes (`location_not_found`, `location_service_unavailable`, `regimen_window_exceeds_cycle`, `start_date_out_of_range`); anything unexpected is logged by exception type only and returned as a generic 500.

## Verification status

See the section below, updated at each checkpoint with the commands actually run.

| Check | Command | Result (Dec 20, 2026, Windows 11) |
| --- | --- | --- |
| Python tests | `uv run pytest -q` | 207 passed (Dec 26, 2026) |
| Lint | `uv run ruff check .` | clean |
| Frontend unit tests | `cd frontend && npm test` | 68 passed (Dec 26, 2026) |
| Frontend typecheck and build | `cd frontend && npm run build` | clean |
| Browser tests (incl. axe WCAG A/AA, no horizontal scroll, keyboard-only, one-page print, page-to-page navigation) | `cd frontend && npm run test:e2e` | 52 passed (26 desktop, 26 mobile) (Dec 26, 2026) |
| Container contents | clean venv from `requirements.txt` + `nadir_planner/` + `frontend/dist`, run with uvicorn | `/api/v1/health` ok, `/app/` 200 |
| Docker image build and run | `docker build -t nadir .` then `docker run -p 8000:8000 nadir` | built (270 MB); `/api/v1/health` 200, `/app/` 200, SPA fallback 200, `/` redirects to `/app/`, runs as non-root; live plan for ZIP 19104 returned real CDC and Open-Meteo data, second call from cache |
| Live feeds | plan request for ZIP 19104 against CDC and Open-Meteo | returned real levels (week ending Dec 12) |
| Render deployment | `uv run python scripts/check_deployment.py https://nadir-yax4.onrender.com` | OK, no warnings (Dec 21, 2026) |
