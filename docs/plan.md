# Nadir Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build Nadir, a 14-day chemo-nadir and winter-virus planner (FastAPI engine + React client) that is live, tested and submitted by Jan 5, 2027.

**Architecture:** A pure-Python engine (`nadir_planner/engine`) turns a cycle, community virus levels and weather into 14 explained `DayPlan`s. `data_sources/` clients fetch CDC, WHO FluNet and Open-Meteo through a JSON file cache with bundled snapshots. A thin React app keeps the cycle in localStorage and renders the plan.

**Tech Stack:** Python 3.11 (uv), FastAPI, pydantic-settings, PyYAML, httpx, structlog, pytest, ruff; React 19, Vite 7, TypeScript, Tailwind 4, TanStack Query, zustand, zod, react-hook-form, Radix, lucide-react, sonner, react-router-dom, vitest, Playwright.

**Spec:** `docs/design.md` (wins for build details), `docs/BLUEPRINT.md` (clinical evidence, copy, storyboard).

## Global Constraints

- Layout mirrors `project-02-report-automation-system` per design section 6; leave out `database/`, `workers/`, `workflows/`, `api/security.py`, `api/templates/`, `static/`, LLM folders. Keep `README.md`, `docs/`, `project-problem-statement/`.
- Python is not on PATH: use `uv run ...` (uv 0.13.6, Python 3.11). Node 26; frontend builds with `npm`.
- All numbers (thresholds, shoulders, TTLs, cutoffs) live in YAML, never hard-coded in the engine.
- Ratings: points = phase (baseline/infusion 0, lower 1, nadir 2) + community (levels 0-1 → 0, 2 → 1, 3-4 → 2) + 1 if icy (errands, travel only). Errands Avoid ≥4, Care 2-3; visits Avoid ≥3, Care 2; travel Avoid ≥2, Care 1; else Go. G-CSF never changes ratings.
- Regimens: ac 10-14, docetaxel 5-10, paclitaxel 9-13, other 7-12; all cycle 21; 3 shoulder days each side, clamped to cycle.
- Stale rule: data whose `week_end` is more than 21 days before `start_date` counts as missing. icy = min ≤ 0 °C and precip ≥ 0.5 mm.
- `last_infusion` ≤ `start_date` and ≤ 60 days before it, else 422; `start_date` = server today ± 1 day; `cycle_length_days` 7..42.
- Wording is "typical pattern" / "likely"; fever always routes to the care team; disclaimer text verbatim from BLUEPRINT "Disclaimer text". No ANC, dosing or G-CSF advice.
- Privacy: no database, request bodies never logged (path, status, duration only), share link cycle in URL fragment `#d=`, never the phone number.
- Tests never hit the network or the real clock; Playwright server pins today to **2026-12-26**.
- Ask Vinod before creating a GitHub repo, pushing, or deploying to Render.
- Schedule: core loop (tag `core-loop`) Dec 23; judge-boost set Dec 27; polish Dec 28-30; freeze Dec 31. Cut order if behind: Hindi, Delhi, print. Never cut live URL, why panel, caregiver link.

## Review Focus

- Infusion date in the future, or exactly `start_date`: 422 vs day 0 `infusion` phase (each tested in Task 6/10).
- Location geocodes to nothing or to an ambiguous ZIP: `location_not_found` error code, not a 500 (Task 3, 10).
- US state with zero sampling sites, or FluNet country with no recent weeks: chip says "No recent data", adds 0 points, manual level honored when set (Task 7).
- All feeds down on cold start: bundled snapshot used for Philadelphia and Delhi, marked stale, never an error (Task 2, 10).
- Cycle crossing a year boundary, or infusion 60 days back with a 7-day cycle (wrap math) (Task 6).
- Corrupt or tampered share fragment: caregiver view shows a friendly error, never crashes (Task 13).
- Non-ASCII/Hindi location input and very long strings are accepted or rejected cleanly (Task 10).

---

## File Structure

Exactly as design section 6. Responsibilities: `config/` YAML + `settings.py` (typed settings, paths); `data_sources/` one client per feed returning typed models, plus `cache.py`; `engine/` pure functions; `schemas/plan.py` all pydantic models; `api/services/plan_service.py` glue; `api/routes/v1.py` HTTP; `frontend/src/features/*` one screen each; `tests/` mirrors modules; `scenarios/calendar_cases.json` golden cases.

---

## Phase 1: Foundation and data (Dec 20-22)

### Task 1: Repo skeleton, toolchain, logger, settings

**Files:**
- Create: `.dockerignore`, `.env.example`, `.gitignore`, `main.py`, `pyproject.toml`, `requirements.txt`, `build-and-push-docker-image.sh`, `nadir_planner/{__init__,api/__init__,api/main,api/dependencies,api/models/request_models,api/routes/v1,api/services/plan_service,schemas/__init__,utils/__init__,logger/__init__,logger/custom_logger}.py`, `nadir_planner/config/{configuration.yaml,regimens.yaml,guidance.yaml,settings.py}`, `scenarios/`, `tests/fixtures/`
- Test: `tests/test_foundation.py`

**Interfaces:**
- Produces: `Settings` (pydantic-settings) with `data_dir: Path`, `frontend_dist: Path`, `config_dir: Path`, `http_timeout_s: float = 10`; `get_settings() -> Settings` (cached); `load_config() -> dict` and `load_regimens() -> dict[str, Regimen]` from YAML; `get_logger(name: str)` in `logger/custom_logger.py`; `create_app(settings: Settings | None = None) -> FastAPI` (stub with `/api/v1/health`).

- [ ] **Step 1:** Unzip `project-02-report-automation-system-main.zip` into the scratchpad directory (not the repo). Copy `.gitignore`, `Dockerfile`, `build-and-push-docker-image.sh`, `logger/custom_logger.py`, and the `pyproject.toml` shape (setuptools + `[dependency-groups] dev = [pytest, ruff]`); strip Azure, DB, auth, LLM entries. Name the package `nadir-planner`.
- [ ] **Step 2:** Write `tests/test_foundation.py`: `test_settings_defaults` (data_dir ends with `data`), `test_regimens_loaded` asserts ids `{ac, docetaxel, paclitaxel, other}` with windows (10,14),(5,10),(9,13),(7,12) and cycle 21 and a non-empty `source_url` each, `test_health_ok` (`TestClient(create_app()).get("/api/v1/health").json()["status"] == "ok"`), `test_logger_json` (record contains no request body keys).
- [ ] **Step 3:** Run `uv run pytest tests/test_foundation.py -v`. Expected: FAIL (modules missing).
- [ ] **Step 4:** Implement the modules above. `regimens.yaml` carries window, cycle, `source_id`; `configuration.yaml` carries `shoulder_days: 3`, `stale_days: 21`, `icy_precip_mm: 0.5`, rating weights/thresholds, cache TTLs (geocode 30d, forecast 1h, cdc 6h, flunet 12h) and a `cdc_cutoffs:` placeholder per virus filled in Task 7. Add the sources registry (`sources.yaml` or inside configuration.yaml) with ids from BLUEPRINT "Sources".
- [ ] **Step 5:** Run `uv sync` then `uv run pytest tests/test_foundation.py -v` and `uv run ruff check .`. Expected: PASS, clean.
- [ ] **Step 6:** Commit `chore: project skeleton mirroring project-02`.

### Task 2: JSON file cache with fallback chain and snapshots

**Files:**
- Create: `nadir_planner/data_sources/{__init__,cache.py}`, `nadir_planner/data_sources/snapshots/` (filled in Task 3-5)
- Test: `tests/test_data_sources.py` (cache section)

**Interfaces:**
- Produces: `class FeedCache(data_dir: Path, snapshot_dir: Path, clock: Callable[[], datetime])` with `get_or_fetch(feed: str, key: str, ttl_s: int, fetch: Callable[[], T], snapshot_key: str | None = None) -> CacheResult[T]`; `CacheResult` = `{value, fetched_at, from_cache: bool, stale: bool, missing: bool}`.

- [ ] **Step 1:** Tests: `test_fresh_cache_skips_fetch`, `test_expired_cache_refetches`, `test_fetch_failure_returns_stale_cache_marked_stale`, `test_no_cache_falls_back_to_snapshot_marked_stale`, `test_nothing_available_returns_missing_not_raise`, `test_cache_key_is_filesystem_safe` (Hindi/space/slash in key).
- [ ] **Step 2:** Run `uv run pytest tests/test_data_sources.py -k cache -v`; expect FAIL.
- [ ] **Step 3:** Implement fallback order from design section 9 (fresh cache → live → stale cache → snapshot → missing); hash keys to filenames; write atomically.
- [ ] **Step 4:** Run the same command; expect PASS. Commit `feat: feed cache with last-good fallback`.

### Task 3: Open-Meteo geocoding and forecast client + fixture recorder

**Files:**
- Create: `nadir_planner/data_sources/open_meteo.py`, `scripts/record_fixtures.py`, `tests/fixtures/{geocode_19104,geocode_delhi,geocode_empty,forecast_philadelphia,forecast_delhi}.json`
- Test: `tests/test_data_sources.py` (open-meteo section)

**Interfaces:**
- Produces: `Location(name, admin1: str|None, country_code, lat, lon, timezone)`; `WeatherDay(date, temp_min_c, temp_max_c, precip_mm)`; `class OpenMeteoClient(http: httpx.Client, cache: FeedCache)` with `geocode(query: str) -> Location | None` and `forecast(loc: Location) -> list[WeatherDay]` (16 days, `timezone=auto`); `class LocationNotFound(Exception)`.

- [ ] **Step 1:** Write `scripts/record_fixtures.py` (live GETs for 19104, "Delhi", a nonsense query, both forecasts; also CDC PA and FluNet India are added in Tasks 4-5). Run it once; commit fixtures.
- [ ] **Step 2:** Tests with `httpx.MockTransport` serving fixtures: `test_geocode_zip_19104_is_philadelphia_pa` (admin1 "Pennsylvania", country "US"), `test_geocode_delhi_country_in`, `test_geocode_empty_returns_none`, `test_forecast_parses_16_days`, `test_geocode_cached_30_days`.
- [ ] **Step 3:** Run, expect FAIL. Implement. Run, expect PASS.
- [ ] **Step 4:** Copy the two forecast/geocode fixtures into `data_sources/snapshots/` under the snapshot keys the cache uses for `philadelphia` and `delhi`. Commit `feat: open-meteo client and fixtures`.

### Task 4: CDC wastewater client

**Files:**
- Create: `nadir_planner/data_sources/cdc_wastewater.py`, `tests/fixtures/cdc_pa.json`, `cdc_empty.json`
- Test: `tests/test_data_sources.py` (cdc section)

**Interfaces:**
- Produces: `SiteReading(state, pathogen: Literal["covid","flu_a","rsv"], site_wval: float, week_end: date)`; `CdcWastewaterClient(http, cache).state_readings(state_name: str) -> list[SiteReading]` mapping `pathogen_target` values (SARS-CoV-2, Influenza A, RSV) and querying the last ~4 weeks of `data.cdc.gov/resource/atcp-73re.json` filtered by `state_territory`.

- [ ] **Step 1:** Extend the recorder to save PA and an empty-state response; run it.
- [ ] **Step 2:** Tests: `test_parses_three_pathogens`, `test_drops_rows_without_wval`, `test_empty_state_returns_empty_list`, `test_query_uses_state_filter` (assert the `$where`/params on the MockTransport request), `test_fallback_to_snapshot_marks_stale`.
- [ ] **Step 3:** Run (FAIL), implement, run (PASS). Save PA snapshot. Commit `feat: CDC wastewater client`.

### Task 5: WHO FluNet client

**Files:**
- Create: `nadir_planner/data_sources/who_flunet.py`, `tests/fixtures/flunet_in.csv`, `flunet_empty.csv`
- Test: `tests/test_data_sources.py` (flunet section)

**Interfaces:**
- Produces: `FluWeek(country_code, week_end: date, inf_all: int, spec_processed: int)`; `WhoFluNetClient(http, cache).country_weeks(iso2: str) -> list[FluWeek]` (last ~60 weeks, sentinel + non-sentinel rows summed per week, CSV parsed with `csv`).

- [ ] **Step 1:** Record India CSV; check it has weeks in the last 60 and note WHO reuse terms in `README` Data sources draft (decision recorded in `docs/plan.md` Decision Log below: use FluNet for India, or manual setting if terms disallow).
- [ ] **Step 2:** Tests: `test_sums_sentinel_and_nonsentinel_per_week`, `test_blank_counts_treated_as_zero`, `test_unknown_country_empty`, `test_snapshot_fallback`.
- [ ] **Step 3:** Run (FAIL), implement, run (PASS). Save India snapshot. Commit `feat: WHO FluNet client`.

### Task 6: Engine: nadir phases

**Files:**
- Create: `nadir_planner/engine/{__init__,nadir.py}`, `nadir_planner/utils/dates.py`
- Test: `tests/test_nadir.py`

**Interfaces:**
- Produces: `Phase = Literal["infusion","baseline","lower","nadir"]`; `cycle_day(last_infusion: date, d: date, cycle_length: int) -> int`; `phase_for_day(cycle_day: int, window: tuple[int,int], cycle_length: int, shoulder: int) -> Phase`; `resolve_window(regimen: Regimen, override: tuple[int,int] | None) -> tuple[int,int]` (override wins); `nadir_window_dates(last_infusion, start_date, window, cycle_length) -> tuple[date, date] | None`.

- [ ] **Step 1:** Tests: `test_cycle_day_zero_on_infusion`, `test_cycle_wraps_after_cycle_length`, `test_cycle_across_year_boundary`, `test_ac_window_days_10_to_14_nadir`, `test_shoulders_are_lower_three_days_each_side`, `test_shoulders_clamped_to_cycle` (docetaxel window 5-10 with shoulder 3 stays ≥1; window near cycle end does not wrap), `test_override_beats_regimen`, `test_day_zero_is_infusion_phase`, `test_maria_dec_30_is_nadir_day_10` (last infusion 2026-12-20).
- [ ] **Step 2:** Run, FAIL; implement; run, PASS. Commit `feat: nadir phase engine`.

### Task 7: Engine: community levels

**Files:**
- Create: `nadir_planner/engine/community.py`; fill `cdc_cutoffs` in `config/configuration.yaml`
- Test: `tests/test_community.py`

**Interfaces:**
- Consumes: `SiteReading`, `FluWeek` (Tasks 4-5).
- Produces: `CommunityLevel(virus: Literal["covid","flu_a","rsv","flu"], level: int | None, label_key: str, region: str, week_end: date | None, source_id: str, stale: bool, site_count: int | None, set_by_user: bool)`; `us_levels(readings, state, start_date, cutoffs, stale_days) -> list[CommunityLevel]`; `who_level(weeks: list[FluWeek], country_name: str, start_date, stale_days) -> CommunityLevel`; `apply_manual(levels, manual: Literal["low","some","a_lot"] | None) -> list[CommunityLevel]` (1/2/3, `set_by_user=True`, only for missing flu data).

- [ ] **Step 1:** Copy per-virus state cutoffs (Very Low..Very High) from `cdc.gov/wastewater/respiratory-viruses/state.html` into YAML with a source comment. If the page is unreachable, stop and ask Vinod rather than inventing values.
- [ ] **Step 2:** Tests: `test_state_median_maps_to_cutoff` (flu A median in 10.2-15.6 → High=3), `test_latest_week_only`, `test_state_with_no_sites_is_missing_not_zero`, `test_data_older_than_21_days_is_missing`, `test_who_ratio_uses_sum_inf_over_sum_specimens`, `test_who_level_vs_own_52_week_history` (≤median 1, ≤p80 2, above 3), `test_who_no_recent_weeks_missing`, `test_manual_level_used_only_when_missing`, `test_missing_without_manual_adds_no_level`.
- [ ] **Step 3:** Run (FAIL), implement, run (PASS). Commit `feat: community level engine`.

### Task 8: Engine: risk, better-day search, guidance

**Files:**
- Create: `nadir_planner/engine/{risk.py,guidance.py}`; fill `config/guidance.yaml`
- Test: `tests/test_risk.py`

**Interfaces:**
- Consumes: `Phase`, `CommunityLevel`, `WeatherDay`.
- Produces: `Rating = Literal["go","care","avoid"]`; `Reason(key: str, params: dict, source_id: str)`; `rate_day(phase, community: list[CommunityLevel], weather: WeatherDay | None, cfg) -> tuple[dict[Activity, Rating], list[Reason]]`; `better_days(ratings_by_day: list[dict[Activity,Rating]], i: int, window: int = 5) -> dict[Activity, date_index | None]`; `precautions(activity, rating) -> list[Reason-like keys with source_id]` (2-4 each).

- [ ] **Step 1:** Tests: threshold table parametrized over points 0-5 per activity (exact blueprint thresholds), `test_icy_adds_point_only_for_errands_and_travel`, `test_every_point_has_a_reason`, `test_zero_point_day_has_baseline_reason`, `test_infusion_day_informational_reason_only`, `test_gcsf_never_changes_rating` (via service flag, asserted in Task 10 too), `test_better_day_nearest_strictly_better_ties_earlier`, `test_better_day_none_when_no_improvement`, `test_missing_data_reason_when_community_unavailable`, `test_every_guidance_rating_has_2_to_4_sourced_precautions`.
- [ ] **Step 2:** Run (FAIL); implement from YAML; run (PASS). Guidance wording paraphrases OncoLink/CDC pages only. Commit `feat: risk and guidance engine`.

### Task 9: Golden scenarios

**Files:**
- Create: `scenarios/calendar_cases.json`, `tests/test_scenarios.py`

**Interfaces:**
- Consumes: Tasks 6-8. Case schema: `{id, regimen_id, last_infusion, cycle_length, override, start_date, community: [...], weather: [...], expected: {date: {errands, visits, travel}}}`.

- [ ] **Step 1:** Write ≥6 cases: Maria (AC, 2026-12-20, flu A High PA, Dec 30 visits = avoid), Delhi docetaxel with FluNet Moderate, override window, unknown regimen, stale/missing data with manual "a_lot", icy day errands. Hand-compute expected ratings from the rules before running.
- [ ] **Step 2:** `test_scenarios.py` parametrizes over the JSON and also asserts each non-baseline rating has ≥2 reasons each with a `source_id` in the sources registry.
- [ ] **Step 3:** Run `uv run pytest tests -v`; fix engine (not expectations) on mismatch. Commit `test: golden calendar scenarios`.

---

## Phase 2: API and core loop (Dec 23)

### Task 10: Schemas, plan service, API routes, SPA serving

**Files:**
- Create: `nadir_planner/schemas/plan.py`; fill `api/{main,dependencies}.py`, `api/models/request_models.py`, `api/routes/v1.py`, `api/services/plan_service.py`
- Test: `tests/test_plan_api.py`

**Interfaces:**
- Produces: models `PlanRequest`, `PlanResponse`, `DayPlan`, `CommunityLevel`, `Regimen`, `SourceInfo` exactly per design section 7; `PlanService(clients, cache, config, clock).build(req: PlanRequest) -> PlanResponse`; routes `POST /api/v1/plan`, `GET /regimens`, `GET /sources`, `GET /health`; error body `{"error": {"code": "location_not_found"}}`; `/` redirects to `/app/`, `/app/*` falls back to `index.html`.
- `create_app(settings, clock=None, clients=None)` so tests inject fixture-backed clients and a pinned clock.

- [ ] **Step 1:** Tests: `test_plan_returns_14_days_with_disclaimer_verbatim`, `test_infusion_in_future_422`, `test_infusion_older_than_60_days_422`, `test_start_date_outside_today_pm1_422`, `test_cycle_length_bounds_422`, `test_override_out_of_range_422`, `test_unknown_location_returns_location_not_found`, `test_us_location_uses_cdc_non_us_uses_flunet`, `test_all_feeds_down_uses_snapshots_and_marks_stale`, `test_gcsf_adds_note_not_rating_change` (identical ratings with gcsf true/false), `test_request_body_not_logged` (capture logs), `test_regimens_and_sources_endpoints`, `test_unicode_and_overlong_location`, `test_root_redirects_and_spa_fallback`.
- [ ] **Step 2:** Run (FAIL); implement; run `uv run pytest -v` (PASS) and `uv run ruff check .`. Commit `feat: plan API`.

### Task 11: Frontend scaffold, store, api client, i18n skeleton

**Files:**
- Create: `frontend/{index.html,package.json,tsconfig.json,vite.config.ts,vitest.config.ts,playwright.config.ts}`, `frontend/src/{main.tsx,App.tsx,api.ts,types.ts,styles.css}`, `components/{Shell,ui}.tsx`, `stores/{cycle.ts,cycle.test.ts}`, `i18n/{en.json,hi.json,i18n.ts,i18n.test.ts}`
- Test: `frontend/src/stores/cycle.test.ts`, `frontend/src/i18n/i18n.test.ts`

**Interfaces:**
- Produces: `useCycleStore` (zustand persist: regimenId, lastInfusion, cycleLength, override, location, gcsf, firstName, phone, language, units, acknowledged, demo flag; actions `setCycle`, `acknowledge`, `reset`, `loadDemo(kind: "maria"|"delhi", today: Date)`); `t(key: string, params?: Record<string,string|number>) => string`; `api.plan(req) => Promise<PlanResponse>`, `api.regimens()`, `api.sources()`; `types.ts` mirrors `schemas/plan.py`.

- [ ] **Step 1:** Scaffold with `npm create vite` (React TS), add the libraries from design section 10, base path `/app/`, dev proxy `/api` → `127.0.0.1:8000`.
- [ ] **Step 2:** Tests: `test_persist_roundtrip`, `test_demo_does_not_overwrite_real_cycle`, `test_maria_demo_dates_rolling` (infusion = today − 6, event on today + 4), `test_delhi_demo_dates` (today − 4, language hi), `test_i18n_key_parity` (en/hi same keys), `test_t_interpolates_params`, `test_t_missing_key_returns_key`.
- [ ] **Step 3:** Run `npm test` in `frontend` (FAIL); implement; run (PASS). Commit `feat: frontend scaffold, store, i18n`.

### Task 12: Welcome, Setup, Calendar, DayDetail, Fever, Sources (core loop)

**Files:**
- Create: `frontend/src/components/{DayCell,Legend,FeverButton}.tsx`, `features/{Welcome,Setup,Calendar,DayDetail,FeverPlan,Sources}.tsx`, route wiring in `App.tsx`
- Test: `frontend/src/features/format.test.ts` (date and unit helpers in `utils`), smoke check below

**Interfaces:**
- Consumes: Task 10 API, Task 11 store. Routes per design section 10 (`/welcome`, `/setup`, `/`, `/day/:date`, `/fever`, `/sources`), BrowserRouter basename `/app`.

- [ ] **Step 1:** Tests: `test_format_temp_f_first_for_us_c_first_elsewhere`, `test_format_date_localized`, `test_fever_threshold_text_order_by_units`.
- [ ] **Step 2:** Implement screens: Welcome (verbatim disclaimer, "I understand", demo buttons), Setup (zod + react-hook-form validation mirroring API rules; override accordion; "Saved only on this device"), Calendar (low-window strip, virus chips with week-ending date and source, 2×7 grid, activity tabs, legend, snowflake for icy), DayDetail (three ratings, Why list with source links, precautions, better day), FeverPlan (100.4 °F / 38 °C, call now, `tel:` link, ready list), Sources (all sources, freshness, disclaimer, "window is a display rule, not a clinical claim"). Red fever button fixed on every screen. 44 px targets, ratings paired with word + icon.
- [ ] **Step 3:** `npm run build` (output committed in `frontend/dist`), then `uv run python main.py` and walk Maria demo → Dec 30 detail → fever card in a browser; screenshot to scratchpad.
- [ ] **Step 4:** Run `uv run pytest -q`, `npm test`, `uv run ruff check .`. Expected: all green. Commit and tag: `git tag core-loop`. **Dec 23 gate: core loop works end to end.**

---

## Phase 3: Judge-boost set (Dec 24-27)

### Task 13: Caregiver share link and read-only view

**Files:**
- Create: `frontend/src/features/{share.ts,share.test.ts,CaregiverView.tsx}`; modify `Calendar.tsx` (Share button + warning dialog)

**Interfaces:**
- Produces: `encodeShare(cycle: ShareCycle, updated: Date) => string` (base64url JSON, no phone); `decodeShare(fragment: string) => ShareCycle | null` (zod-validated, null on bad input).

- [ ] **Step 1:** Tests: `test_roundtrip`, `test_phone_never_encoded`, `test_bad_base64_returns_null`, `test_valid_base64_wrong_shape_returns_null`, `test_unicode_first_name_roundtrip`, `test_oversize_fragment_rejected`.
- [ ] **Step 2:** Run (FAIL), implement, run (PASS). `/shared` renders calendar read-only with "Shared by Maria, updated Dec 26", no edit controls, friendly error when `decodeShare` is null; dialog says "Anyone with this link can see this plan".
- [ ] **Step 3:** Commit `feat: caregiver share link`.

### Task 14: Printable one-page plan

**Files:**
- Create: `frontend/src/features/PrintPlan.tsx`, `frontend/src/print.css`

- [ ] **Step 1:** Implement `/print`: 14 days, window, fever plan, sources, disclaimer, blank lines for the care team's nadir days; `@page` A4/Letter, single page.
- [ ] **Step 2:** Verified by the Playwright print test in Task 17. Commit `feat: print plan`.

### Task 15: Empty, error and stale states

**Files:**
- Modify: `Calendar.tsx`, `DayDetail.tsx`, `Setup.tsx`, `i18n/*.json`
- Test: `frontend/src/features/states.test.ts`

- [ ] **Step 1:** Tests for `viewState(query)` helper: loading, `location_not_found` → inline Setup error, network failure → retry banner with last result, stale feed → banner "Data may be out of date", "No recent data" chip, manual flu level prompt when flu missing.
- [ ] **Step 2:** Run (FAIL), implement, run (PASS). Commit `feat: degraded-data states`.

### Task 16: Hindi and Delhi demo

**Files:**
- Modify: `i18n/hi.json`, `Welcome.tsx`, `FeverPlan.tsx`, `Shell.tsx` (language switch on every screen)

- [ ] **Step 1:** Fill every `hi.json` key (parity test must pass); fever card and disclaimer show English beneath Hindi; units follow location country.
- [ ] **Step 2:** Send fever-card and disclaimer Hindi wording to Vinod for native-speaker review (due Dec 27); record result in Decision Log.
- [ ] **Step 3:** Run `npm test`. Commit `feat: Hindi UI and Delhi demo`.

### Task 17: Offline server and Playwright (desktop + mobile)

**Files:**
- Create: `tests/nadir_server.py`, `frontend/e2e/{nadir.desktop.spec.ts,nadir.mobile.spec.ts}`; configure `playwright.config.ts` projects

**Interfaces:**
- Consumes: `create_app(settings, clock, clients)`. `nadir_server.py` starts uvicorn on a free port with fixture-backed clients and clock pinned to 2026-12-26, mirroring `workbench_server.py`.

- [ ] **Step 1:** Specs (desktop and mobile each): Maria flow to Dec 30 detail and fever card; Delhi + Hindi flow; share link opens read-only in a fresh browser context; `/print` renders on one page (`page.pdf()` page count 1); keyboard-only core flow (Tab/Enter reaches a day and the fever button); bad share fragment shows the friendly error.
- [ ] **Step 2:** Run `npx playwright test`; expect PASS after fixes (use systematic debugging, not guess-patch).
- [ ] **Step 3:** Commit `test: playwright desktop and mobile`.

### Task 18: Docker, README, deploy readiness

**Files:**
- Create/Modify: `Dockerfile`, `README.md`, `build-and-push-docker-image.sh`, `render` notes inside README

- [ ] **Step 1:** Multi-stage Dockerfile (`node:22-slim` build → `python:3.11-slim` + uv from `requirements.txt`, copies `nadir_planner/` and `frontend/dist`, uvicorn on `$PORT` default 8000). Run `docker build -t nadir .` then `docker run -p 8000:8000 nadir`; `curl localhost:8000/api/v1/health` returns ok. If Docker is not installed, record that in Verification status and ask Vinod.
- [ ] **Step 2:** README sections: Architecture (mermaid), Local setup, Data sources, Docker, Render deployment, Tests and evaluation, Security and limitations, Verification status; clinical sources, disclaimer verbatim, cold-start note.
- [ ] **Step 3:** Ask Vinod for approval, then (only then) create GitHub repo, push, and deploy to Render. **Dec 27 gate: judge-boost set done** (live URL pending approval).
- [ ] **Step 4:** Commit `docs: README and Docker`.

---

## Phase 4: Feedback, polish, freeze (Dec 28-31)

### Task 19: Feedback fixes and accessibility pass (Dec 28-30)

- [ ] **Step 1:** Convert validator feedback to GitHub issues (after Vinod approves the repo); fix each with a failing test first.
- [ ] **Step 2:** Check 375 px and 1280 px, 200% zoom, WCAG AA contrast, keyboard order; fix findings with a Playwright or vitest assertion where practical.
- [ ] **Step 3:** Optional only if everything is green: `.ics` export. Commit per fix.

### Task 20: Freeze review (Dec 31)

- [ ] **Step 1:** Run superpowers:requesting-code-review over engine, API and UI; fix must-fix findings.
- [ ] **Step 2:** Run `uv run pytest -q`, `uv run ruff check .`, `npm test`, `npx playwright test`, `npm run build`; all must be green and `frontend/dist` committed. Evidence goes in README Verification status.
- [ ] **Step 3:** Tag `freeze`. Jan 1-5: fresh-clone README run-through, abstract, video (Vinod), submit Jan 5.

---

## Decision Log

- FluNet India reuse terms: NOT yet verified (India has weeks through 2026-12-07 in the recorded CSV). Using FluNet with attribution; Vinod to confirm WHO terms before submission, else switch India to manual setting.
- CDC cutoff values: pasted by Vinod Dec 20, 2026 from CDC state page (updated Dec 18, 2026); stored in configuration.yaml.
- Registry for `build-and-push-docker-image.sh` (Docker Hub or GHCR): _(Vinod)_
- Hindi wording reviewer and date: PENDING — Vinod to have a native speaker review hi.json (fever card, disclaimer first) before Dec 27; English is shown beneath Hindi on those screens.
