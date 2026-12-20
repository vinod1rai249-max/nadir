# Nadir: Design

Dec 20, 2026 · @Vinod · Status: draft for review

This is the build design for Nadir. It is derived from [BLUEPRINT.md](BLUEPRINT.md), which stays the source for the clinical evidence, citations, judging strategy, video storyboard and abstract. Where this document and the blueprint differ, this document wins for the build. Decisions marked **(builder's call)** were made while writing this design and can be changed by Vinod.

## 1. Intent

Chemo patients have a predictable window of very low immunity every cycle (the nadir), and in winter it overlaps flu, COVID and RSV season. Advice they get is generic ("avoid crowds"). Nadir turns their regimen, last infusion date and city into a dated, explained 14-day plan: which days are lower-risk for errands, visits and travel, and what to do about a fever.

It is an entry for the CodeTheCure Winter Hackathon (Devpost, Patient Experience & Support). Submission deadline Jan 6, 2027, 10:30 IST; we submit Jan 5. Judges weight prototype quality 35%, feasibility and impact 30%, problem relevance 20%, category fit 15%. So a working, deployed, tested app with honest limits beats a longer feature list.

## 2. Goals, non-goals, anti-goals

**Goals**
- One complete loop a judge can try on a live URL in under a minute: demo patient, 14-day calendar, tap a day, see why, plan an activity, fever card.
- Every rating explained by 2 to 4 facts, each with a source and date.
- Real, live public data (CDC wastewater, WHO FluNet, Open-Meteo), with a last-good fallback so the demo never breaks.
- Works for Philadelphia (English, °F first) and Delhi (Hindi, °C first).
- Caregiver read-only share link and a one-page printable plan.
- Tested at three layers (pytest, vitest, Playwright desktop + mobile) with recorded fixtures; no test hits the network.

**Non-goals**
- Lab values, ANC prediction, dosing or G-CSF advice.
- Accounts, logins, a database, or any server-side storage of patient data.
- Push notifications, native apps, LLM features (LLM "explain my day" is post-freeze stretch only).

**Anti-goals (failure even if it works)**
- Anything that reads like medical advice or a prediction of blood counts. Wording is always "typical pattern", "likely", and fever always routes to the care team.
- Showing data as live when it is stale or made up. Every virus chip shows its week-ending date and source.
- Rating a day "safer" because of a G-CSF shot.
- A demo that fails during judging because a feed is down.

## 3. Constraints

- Solo build with Claude as implementer. Compressed schedule (Vinod's choice): core loop by **Dec 23**, judge-boost set by **Dec 27**, Dec 28 to 31 feedback and polish, **feature freeze Dec 31**, submit **Jan 5**.
- Zero cost: free feeds with no keys, free hosting (Render free web service, Docker).
- Folder structure mirrors Vinod's reference repo, `project-02-report-automation-system` (section 6). Vinod's requirement.
- Local machine: Windows 11, uv 0.13.6 (manages Python 3.11; Python is not on PATH), Node 26, git. All four feeds were reachable from this machine on Dec 20.
- Ask Vinod before creating a GitHub repo, pushing, or deploying.

## 4. Approaches considered

1. **Server engine, thin React client (chosen).** FastAPI fetches and caches the public feeds and runs a pure-Python rating engine; React renders and keeps the cycle in the browser. Matches the reference repo, gives a last-good cache for the demo, and the engine is easy to cover with golden cases.
2. **Everything in the browser.** Engine in TypeScript, feeds called directly. Breaks the reference layout and loses the server cache, so a slow feed breaks the demo.
3. **Precomputed static snapshot.** Cheapest hosting but not live, which undercuts a key judging point.

Vinod set the stack in the blueprint, so option 1 was taken as the builder's pick.

## 5. Architecture

```
Browser (React)                         FastAPI (one container)                     Public feeds
cycle in localStorage  --POST plan-->   routes/v1 -> services/plan_service  -->    CDC Socrata atcp-73re (US states)
share link in URL #                     data_sources/* (httpx + JSON cache) -->    WHO FluNet CSV (other countries)
                       <--14 DayPlans-- engine/* (pure, no I/O)             -->    Open-Meteo forecast + geocoding
```

- The client sends the cycle on every request; the server never stores or logs it (request bodies are not logged; only path, status and duration).
- The engine has no I/O. Data-source clients return typed models; the service glues them together.
- FastAPI serves the built frontend at `/app/` with an SPA fallback for `/app/*`, and `/` redirects to `/app/`.

## 6. Repository layout (mirrors project-02)

The reference ("Research Workbench", `project-02-report-automation-system`) is in the project files as `project-02-report-automation-system-main.zip`; copy its `pyproject.toml`, `logger/custom_logger.py`, `Dockerfile`, `.gitignore`, `build-and-push-docker-image.sh`, README section list and `tests/workbench_server.py` pattern as starting points.

Root is `F:\nadir_hackathon`. Existing `README.md`, `docs/` and `project-problem-statement/` stay.

```text
.dockerignore  .env.example  .gitignore  Dockerfile
build-and-push-docker-image.sh     # build + push image (registry TBD, see section 13)
main.py                            # uvicorn.run("nadir_planner.api.main:app", host="127.0.0.1", port=8000)
pyproject.toml  requirements.txt   # setuptools + uv dependency-groups (dev: pytest, ruff), same shape as reference
README.md                          # reference sections, see section 12
docs/  BLUEPRINT.md  design.md  plan.md
project-problem-statement/
scenarios/calendar_cases.json      # golden cases (like benchmarks/research_cases.json)
nadir_planner/
  __init__.py
  api/  __init__.py  main.py  dependencies.py
        models/request_models.py
        routes/v1.py
        services/plan_service.py
  config/  configuration.yaml  regimens.yaml  guidance.yaml  settings.py
  data_sources/  cdc_wastewater.py  who_flunet.py  open_meteo.py  cache.py
                 snapshots/        # bundled last-good JSON for the demo locations (package data)
  engine/  nadir.py  community.py  risk.py  guidance.py
  schemas/  __init__.py  plan.py
  logger/  __init__.py  custom_logger.py   # structlog JSON logger, as in reference
  utils/  __init__.py  dates.py
frontend/
  index.html  package.json  package-lock.json  tsconfig.json
  vite.config.ts  vitest.config.ts  playwright.config.ts
  e2e/  nadir.desktop.spec.ts  nadir.mobile.spec.ts
  src/  App.tsx  main.tsx  api.ts  types.ts  styles.css  print.css
        components/  Shell.tsx  DayCell.tsx  Legend.tsx  FeverButton.tsx  ui.tsx
        features/    Welcome.tsx  Setup.tsx  Calendar.tsx  DayDetail.tsx  FeverPlan.tsx
                     Sources.tsx  CaregiverView.tsx  PrintPlan.tsx  share.ts  share.test.ts
        stores/      cycle.ts  cycle.test.ts
        i18n/        en.json  hi.json  i18n.ts  i18n.test.ts
  dist/                            # committed, as in reference, so the app runs without Node
tests/
  fixtures/                        # recorded CDC, FluNet, Open-Meteo, geocoding responses
  test_foundation.py  test_nadir.py  test_community.py  test_risk.py
  test_data_sources.py  test_plan_api.py  test_scenarios.py
  nadir_server.py                  # offline server for Playwright (like workbench_server.py)
data/                              # runtime cache, git-ignored
```

Left out from the reference on purpose: `database/`, `workers/`, `workflows/`, `api/security.py` and auth, `api/templates/`, `static/`, `agents/`, `evaluation/`, `observability/`, `prompt_lib/`, `setup-app-infrastructure.sh` (Azure-specific; Render needs none). `data_sources/` plays the role of `research/tools.py` and `engine/` the role of `workflows/`.

## 7. API contract

All under `/api/v1`. JSON. Pydantic models in `schemas/plan.py`.

**`POST /api/v1/plan`** (POST so the location and cycle never appear in URLs or access logs)

Request `PlanRequest`:
| Field | Type | Notes |
| --- | --- | --- |
| regimen_id | str | from `/regimens`; `other` = CDC default |
| last_infusion | date | must be on or before start_date and no more than 60 days before it, else 422 |
| cycle_length_days | int 7..42 | defaults from regimen in the UI |
| nadir_override | {start_day, end_day} \| null | cycle days, 1 ≤ start ≤ end ≤ cycle length; wins over regimen |
| location | str | city name or postcode, geocoded server-side |
| start_date | date | first day of the 14; client sends its local "today"; server accepts today ± 1 day (time zones), so past calendars with live data can't be requested |
| gcsf | bool | note only, never changes ratings |
| manual_flu_level | low/some/a_lot \| null | used only when no feed data is available |

Response `PlanResponse`:
| Field | Notes |
| --- | --- |
| location | {name, admin1, country_code, lat, lon, timezone} |
| nadir_window | {start_date, end_date, source_id} for the current or next window in range |
| community | list of `CommunityLevel` {virus: covid/flu_a/rsv/flu, level: 0–4 or null, label_key, region, week_end, source_id, stale: bool} |
| days | 14 × `DayPlan` |
| notes | list of keys, e.g. `gcsf_note`, `stale_data`, `manual_level_used` |
| data_freshness | per feed: fetched_at, from_cache, stale |
| disclaimer | verbatim disclaimer text (part of the contract) |

`DayPlan`: date, cycle_day, phase (`infusion` / `baseline` / `lower` / `nadir`), weather {temp_min_c, temp_max_c, precip_mm, freezing, icy} or null, ratings {errands, visits, travel} each `go` / `care` / `avoid`, reasons (list of `{key, params, source_id}`), better_day {errands, visits, travel} each a date or null.

Reasons and labels are translation keys with params (for example `{key: "reason.nadir", params: {cycle_day: 10}}`), so the client renders them in English or Hindi. `source_id` points into `/sources`.

**`GET /api/v1/regimens`**: id, label key, default cycle length, nadir start/end day, source_id.
**`GET /api/v1/sources`**: id, title, url, accessed date, and what it is used for.
**`GET /api/v1/health`**: status, version, last fetch time per feed.

Errors: 422 for invalid input; 404-style `location_not_found` error code when geocoding returns nothing; feed failures never error, they degrade (section 9).

## 8. Engine rules (all numbers in YAML)

**Regimens (`regimens.yaml`)**, from the blueprint's cited table:
| id | Window (cycle days) | Default cycle | Source |
| --- | --- | --- | --- |
| ac (doxorubicin-containing) | 10–14 | 21 | Davis's Drug Guide |
| docetaxel | 5–10 | 21 | FDA label |
| paclitaxel | 9–13 | 21 | Pfizer PI |
| other (not listed / not sure) | 7–12 | 21 | CDC |

Rows without a source are not listed. The care-team override always wins.

**Phase per day (`engine/nadir.py`)**: cycle_day = (date − last_infusion) mod cycle_length, with day 0 = infusion day. Assumes future infusions stay on schedule (the UI says so). `nadir` inside the window; `lower` for **3 shoulder days** on each side of the window, clamped to the cycle **(builder's call**, configurable; CDC says the low can last up to a week); `infusion` on day 0; otherwise `baseline`.

**Community level (`engine/community.py`)**
- US: for the location's state, take CDC site WVALs for the latest `week_end` per pathogen, compute the state median, and map with CDC's state-level cutoffs per virus (stored in `configuration.yaml`; values copied from the CDC state page during implementation). Levels: 0 Very Low, 1 Low, 2 Moderate, 3 High, 4 Very High. Site count is shown.
- Outside the US: WHO FluNet for the country (ISO2). Weekly % positive = sum(INF_ALL) / sum(SPEC_PROCESSED_NB) across sentinel and non-sentinel rows. Compared with that country's own previous 52 weeks: ≤ median Low (1), ≤ 80th percentile Moderate (2), above High (3) **(builder's call)**. Flu only; labelled "national, less precise than CDC state data".
- Stale or missing: data whose week_end is more than 21 days before start_date counts as missing **(builder's call)**. Missing → the chip says "No recent data"; if the user set a manual flu level, it is used (low 1, some 2, a lot 3) and labelled "set by you"; otherwise it adds 0 points with a reason saying data is unavailable.

**Weather**: Open-Meteo daily min/max temp and precipitation for the 14 days. `freezing` = min ≤ 0 °C; `icy` = min ≤ 0 °C and precipitation ≥ 0.5 mm **(builder's call)**. Beyond the forecast range weather is null and adds no points.

**Rating (`engine/risk.py`)**, from the blueprint:
- Points = phase (baseline/infusion 0, lower 1, nadir 2) + community (highest virus level: 0–1 → 0, 2 → 1, 3–4 → 2) + 1 if icy (errands and travel only).
- Thresholds: errands Avoid ≥ 4, Care 2–3; visits Avoid ≥ 3, Care 2; travel Avoid ≥ 2, Care 1; else Go.
- Every point writes one reason. A day with 0 points still gets one reason ("Outside your typical low window"). Infusion day adds an informational reason only.
- **Better day nearby**: for a day rated Care or Avoid, the nearest day within ±5 days in the 14 with a strictly better rating for that activity, ties going to the earlier day.

**Guidance (`engine/guidance.py` + `config/guidance.yaml`)**: per activity and rating, 2 to 4 precaution keys (mask, off-peak timing, ask visitors to test or stay away if sick, hand hygiene), each linked to an OncoLink or CDC source. No new medical claims; wording paraphrases the linked pages.

## 9. Data sources and caching

| Client | Endpoint | Cache TTL |
| --- | --- | --- |
| `open_meteo.py` geocode | `geocoding-api.open-meteo.com/v1/search` (US ZIPs confirmed working, e.g. 19104 → Philadelphia, PA) | 30 days |
| `open_meteo.py` forecast | `api.open-meteo.com/v1/forecast`, daily, 16 days, timezone auto | 1 hour |
| `cdc_wastewater.py` | `data.cdc.gov/resource/atcp-73re.json`, filtered by state, last ~4 weeks | 6 hours |
| `who_flunet.py` | `xmart-api-public.who.int/FLUMART/VIW_FNT?$format=csv`, filtered by country, last ~60 weeks | 12 hours |

- httpx with a 10 s timeout. Cache is JSON files under `data/` (path from settings), keyed by feed + query.
- Fallback order: fresh cache → live fetch → stale cache (marked stale) → bundled snapshot in `data_sources/snapshots/` for the two demo locations (marked stale) → missing.
- Render's disk is wiped on restart, so the bundled snapshots guarantee the demo works on a cold start even if a feed is down.

## 10. Frontend

React 19 + Vite 7 + TypeScript + Tailwind 4, same libraries as the reference (TanStack Query, zustand persist, zod + react-hook-form, Radix, lucide-react, sonner, react-router-dom). Mobile-first, large type, every colour paired with a word and an icon, 44 px tap targets, WCAG AA, keyboard navigable, works at 200% zoom.

Routes (BrowserRouter, basename `/app`):
| Route | Screen |
| --- | --- |
| `/welcome` | What Nadir does, verbatim disclaimer, "I understand", "Try demo patient" (Maria) and "Try Delhi demo" (Hindi) |
| `/setup` | Regimen, last infusion date, cycle length, city or ZIP; "My care team gave me different low-count days" override; G-CSF yes/no; after-hours phone; "Saved only on this device" |
| `/` | Calendar: low-window strip, virus chips with week-ending date, 2 × 7 grid, activity tabs, legend |
| `/day/:date` | Day detail: three ratings, Why list (reasons with source links), precautions, better day nearby |
| `/fever` | Fever plan: 100.4 °F / 38 °C rule (°C first outside the US), call now, saved number with `tel:` link, what to have ready |
| `/sources` | Every source with link and date, data freshness, disclaimer, "window is a display rule, not a clinical claim" |
| `/print` | One-page print plan (print.css): 14 days, window, fever plan, sources, blank lines for the care team's own nadir days |
| `/shared` | Caregiver view: read-only, from the share fragment |

- A red "I have a fever" button is fixed on every screen.
- First visit without a stored cycle goes to `/welcome`.
- **Store** (`stores/cycle.ts`, zustand persist to localStorage): cycle fields, patient first name (optional, for the share banner), after-hours phone, language, units, acknowledged-disclaimer flag. Nothing else.
- **Demo patients use rolling dates (builder's pick, confirmed by the coordinator; Vinod can switch to frozen December dates later):** so judges after Jan 6 always see a current calendar on live data. Maria: AC, last infusion = today − 6 days, 21 days, Philadelphia, English; her grandson's party is shown as an event on today + 4, the first day of her low window. Delhi: docetaxel, last infusion = today − 4 days (so the window starts tomorrow), 21 days, Delhi, Hindi. start_date is always the browser's today. Demo mode shows a "Demo patient" badge and does not overwrite a real saved cycle.
- **Share link:** `/app/shared#d=<base64url JSON>` with the cycle fields, first name and "updated" date, never the phone number. The fragment is never sent to the server. The share dialog warns "Anyone with this link can see this plan". The caregiver view hides editing and shows "Shared by Maria, updated Dec 26".
- **i18n:** a small in-house `t(key, params)` over `en.json` and `hi.json` (no library). A vitest checks both files have the same keys. The fever card and disclaimer show English beneath the Hindi. Hindi wording is reviewed by a native speaker (Vinod or someone he picks) before Dec 27.
- **Units:** °F first for US locations, °C first elsewhere, decided by the location's country.

## 11. Testing

- Tests never depend on the real clock: the engine takes start_date as input, the API takes an injectable clock, and Playwright's offline server pins "today" to Dec 26, 2026 so fixtures and assertions are fixed.
- **pytest** (`tests/`): engine unit tests (cycle wrap, override, unknown regimen, shoulders clamped, state with no sites, stale data, FluNet with no recent weeks, icy rule, better-day search), data-source parsing against recorded fixtures with `httpx.MockTransport`, cache fallback order, API tests with fixture-backed clients, and `test_scenarios.py` running every case in `scenarios/calendar_cases.json` (at least 6, including Maria and Delhi). Ruff clean.
- **vitest**: store, share encode/decode round trip and bad input, i18n key parity, date formatting.
- **Playwright** desktop and mobile against `tests/nadir_server.py` (the real app with fixture data sources, no network): Maria flow to Dec 30 detail and fever card, Delhi + Hindi flow, share link opens read-only in a new context, print page renders one page, keyboard-only navigation of the core flow.
- Process: TDD for every engine and data-source unit; systematic debugging for failures; code review at the end of each phase; verification before any "done" claim.

## 12. Deployment and README

- Multi-stage Dockerfile as in the reference: `node:22-slim` builds `frontend/dist`, `python:3.11-slim` with uv installs `requirements.txt`, copies `nadir_planner/` and `frontend/dist`, runs uvicorn on `$PORT` (default 8000).
- Render free web service from the GitHub repo using the Dockerfile. Cold start of about a minute is noted in the README; warm the URL before submitting. Fallback: README `docker run` command.
- README sections, as in the reference: Architecture (mermaid), Local setup (uv), Data sources (in place of Model providers), Docker, Render deployment (in place of Azure deployment), Tests and evaluation, Security and limitations, Verification status. Plus the clinical sources and validation quotes.

## 13. Schedule (compressed)

| Date | Milestone |
| --- | --- |
| Dec 20–21 | Design and plan approved; repo skeleton; fixtures recorded from live feeds; validation messages sent by Vinod (Dec 21) |
| Dec 22 | Data sources + cache; engine (nadir, community, risk, guidance) with golden cases |
| **Dec 23** | API + frontend setup, calendar, day detail, fever card, sources on real API. **Core loop works end to end** (tag `core-loop`) |
| Dec 24–25 | Caregiver link, print plan, empty/error/stale states, Hindi + English, Delhi demo |
| Dec 26–27 | Playwright desktop + mobile, accessibility pass, Docker build; deploy to Render after Vinod's go-ahead. **Judge-boost set done** |
| Dec 28–30 | Validator feedback as GitHub issues and fixes, polish at 375 px and 1280 px; .ics export only if everything else is green |
| **Dec 31** | Feature freeze; full code review; all suites green |
| Jan 1–5 | Fresh-clone verification, README, abstract, video (Vinod), submit Jan 5 |

Cut order if behind: Hindi, then Delhi, then print. Never cut the live URL, the why panel or the caregiver link.

## 14. Hosting window

Keep the Render URL up through the end of judging (dates to be confirmed on Devpost); the free tier's 750 hours a month cover one always-on-demand service.

## 15. Left to the builder

- Exact Tailwind visual design, component structure, copy for non-safety text.
- CDC cutoff values (copy from the CDC state page and cite), FluNet percentile details, cache file naming.
- Which registry `build-and-push-docker-image.sh` targets (Docker Hub or GHCR); Render builds from the repo, so the script is a convenience.
- Exact precaution wording, as long as it paraphrases the linked OncoLink or CDC page and adds no new claims.
