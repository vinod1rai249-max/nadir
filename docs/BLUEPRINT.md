# Nadir: Winter Immunity Planner for Chemo Patients — Hackathon Blueprint

> Exported from the living Claude Doc on Dec 20, 2026: https://claude.ai/artifact/EgULoRbSUAueQoSA7F1Dzf. The doc is the source of truth; re-export if it changes. The architecture diagram is in the doc and in `project-problem-statement/nadir-blueprint.pdf`.

Dec 20, 2026 · @Vinod

## Summary

Nadir turns a chemo patient’s regimen and infusion dates into a 14-day “safe days” calendar for winter: it estimates when their white-cell count bottoms out (the nadir), overlays local flu, COVID and RSV activity plus cold weather, and tells them which days are lower-risk for errands, visits and travel, with a one-tap fever action plan.

Why it can win: the problem is clinically real and seasonal, it fits Patient Experience & Support exactly, it runs on free public data so a judge can try it live, and it extends the kind of education OncoLink already publishes (neutropenia precautions, fever rules) into a personal, date-aware plan. The scope is small enough for one person to finish and polish in 17 days.

**Positioning rule for the whole project:** Nadir is a planning and education aid, not a diagnostic or a dosing tool. Every risk label is “typical pattern” language, and every screen routes fever to the patient’s care team.

## Problem

Chemo patients get a predictable window of very low immunity every cycle, it lands in the middle of winter virus season, and nothing tells them which specific days that is.

- **The low-immunity window is predictable.** OncoLink defines nadir as “the point after treatment when your blood counts are at their lowest” and says it “often occurs 7-10 days after chemotherapy” ([OncoLink: All About Neutropenia](https://www.oncolink.org/support/side-effects/low-blood-counts/all-about-neutropenia)). CDC puts it at 7 to 12 days after each dose, lasting up to a week, and notes it varies by regimen ([CDC: Neutropenia and Risk for Infection](https://www.cdc.gov/cancer-preventing-infections/patients/neutropenia.html); [CDC: Preventing Infections in Cancer Patients](https://www.cdc.gov/cancer/features/preventing-infections.html)).
- **Infection in that window is an emergency.** OncoLink: a fever of 100.4°F (38.0°C) or higher in a neutropenic patient “is an emergency” needing IV antibiotics quickly to prevent sepsis ([OncoLink: Neutropenic Fever](https://www.oncolink.org/cancer-treatment/hospital-helpers/oncologic-emergencies/neutropenic-fever)). In 41,779 US adults hospitalized with febrile neutropenia, in-hospital mortality was 9.5%, median stay 6 days and mean cost $19,110 per episode (Kuderer et al., *Cancer* 2006, via PubMed, [DOI](https://doi.org/10.1002/cncr.21847)).
- **Winter raises the exposure.** CDC says people with current cancer are at higher risk of serious flu complications, should call their doctor right away for a fever, and should ask about antivirals after a flu exposure if they had chemo in the last month ([CDC: Flu and People with Cancer](https://cdc.gov/flu/highrisk/flu-cancer.html)). OncoLink’s own advice is to “avoid large crowds, like the mall during the holidays” and avoid sick people ([OncoLink](https://www.oncolink.org/support/side-effects/low-blood-counts/all-about-neutropenia)).
- **The gap.** The advice is generic (“avoid crowds”) and static. Patients and caregivers have to work out themselves which days of *this* cycle are riskiest and whether flu is surging *in their area this week*. The result is either over-isolation through the whole cycle (loneliness, missed holidays) or unplanned exposure during nadir.

Nadir closes that gap by combining three things patients already have but never see together: their infusion dates, the published nadir pattern for their regimen, and live local virus and weather data.

## Target users

The primary user is an adult outpatient on cyclic chemotherapy (every 2 or 3 weeks) during winter; the caregiver is the close second.

| User | Situation | What they need from Nadir |
| --- | --- | --- |
| Patient on cyclic chemo (primary) | Breast, colon, lymphoma or lung regimens on 14- or 21-day cycles, managing life at home between infusions | “Which days this cycle can I go to the pharmacy, see family, or travel?” and “What do I do if I get a fever?” |
| Family caregiver | Plans errands, visits and holidays around the patient | A shareable calendar of high-risk days so visitors and gatherings are timed well |
| Oncology nurse navigator (secondary, not built) | Gives the same precautions talk to every patient | A printable one-page plan to hand over at the infusion chair (built in the judge-boost set) |

Demo persona: **Maria, 54, breast cancer on AC chemotherapy every 21 days, last infusion Dec 20, lives in Philadelphia.** Her grandchild’s birthday is on Dec 30 and she wants to know if she can go. A Philadelphia persona makes the demo land with the OncoLink (Penn Medicine) judges.

## MVP versus stretch features

The MVP is one complete loop: enter cycle, see 14-day calendar, tap a day, plan an activity, know what to do about fever. A judge-boost set follows once the loop works on Dec 26; true stretch only starts after the Dec 31 freeze.

**MVP (must ship, all demoed in the video)**

1. **Cycle setup.** Pick a regimen from a short list (or “Other / not sure”), enter last infusion date and cycle length, enter ZIP or city. No account; data stays in the browser.
2. **Nadir window estimate.** Rule-based, transparent: each regimen carries a cited typical nadir range; unknown regimens use CDC’s general 7 to 12 days. The patient can override the window if their care team gave them different days. Output per day: Recovering, Lower immunity, Likely lowest (nadir).
3. **Local virus layer.** State-level weekly wastewater activity for COVID, influenza A and RSV from CDC (Very Low to Very High), shown as three chips with the week it covers.
4. **Weather layer.** 14-day forecast low and precipitation from Open-Meteo, flagged for freezing or icy days.
5. **14-day Safe Days calendar.** Each day gets Go, Go with care, or Avoid if you can, computed per activity: errands, small visits, travel. Every day shows *why* in one line (“Likely nadir + flu High in PA”).
6. **Plan an activity.** Tap a day, choose an activity, get precautions from OncoLink/CDC guidance (mask, timing off-peak, ask visitors to test) and a suggested better day nearby.
7. **Fever action card.** Always one tap away: the 100.4°F / 38°C rule, “call your care team now, do not wait”, a field for their oncology after-hours number, and click-to-call.
8. **Disclaimer and sources screen.** Plain-language “not medical advice” plus every data source with its date.

**Judge-boost set (built Dec 27 to 30, after the core loop works; cut from the bottom if time runs short)**

1. **Live public URL** on a free host, with the demo patient one click from the landing page.
2. **“Why this day” panel** on every day: the 2 to 4 facts behind the rating, each with its source and date (the reason strings from the engine, made prominent).
3. **Caregiver mode:** a read-only share link. The cycle is encoded in the URL fragment (`#`), which browsers never send to the server, so sharing still stores nothing. The caregiver view hides editing and shows “Shared by Maria, updated Dec 26”.
4. **Printable one-page plan for the oncology visit:** print stylesheet that fits the 14 days, the nadir window, the fever plan and sources on one A4/Letter page, with space for the care team to write their own nadir days.
5. **Outside the US:** works in any city (see Global support below); demo shows Delhi.
6. **Hindi + English:** language switch on every screen, starting with fever card, disclaimer and calendar labels.

**Stretch (only after Dec 31 freeze criteria are met)**

1. Add-to-calendar export (.ics).
2. Daily temperature log with the fever card triggered at 38°C.
3. Plain-language “explain my day” using an LLM over the computed facts only.
4. More languages (Spanish first, for US reach).

**Explicitly out of scope:** lab-value entry or ANC prediction from blood counts, dosing or G-CSF advice, accounts and cloud storage of health data.

## Differentiators and why it’s unique

Nadir’s edge is the combination: it puts the patient’s own treatment calendar and live community virus data on the same 14-day grid, which none of the tools below do.

| Existing approach | What it does | What Nadir adds |
| --- | --- | --- |
| Patient education pages (OncoLink, CDC) | Correct, general precautions: avoid crowds, call at 100.4°F | Turns the same guidance into dated, personal “which day” answers |
| Chemo symptom-tracking apps | Log symptoms after they happen and alert clinicians | Plans *ahead* of exposure instead of reacting to symptoms |
| Flu / COVID dashboards (CDC) | Show community activity by state | Filters that data through the patient’s immunity window, so “High” means something actionable |
| Weather apps | Forecast | Flags icy or freezing days that make an outing riskier for a fatigued patient |

A quick search found symptom-monitoring chemo apps but none that schedule activities around the nadir window with local virus data; treat that as “not found”, not as proof none exist, and re-check on Day 1 of brainstorming.

**Five things judges should remember:**

1. **Personal and dated.** “Dec 30 to Jan 3 are your riskiest days” beats “avoid crowds”.
2. **Explainable.** Every label shows the two or three facts behind it and its source. No black-box score.
3. **Live public data, zero cost.** CDC wastewater data covers COVID, flu A and RSV in one feed; Open-Meteo needs no key.
4. **Privacy by design.** No account, no server-side health data; the cycle lives in the browser.
5. **Built to OncoLink’s own guidance.** Precaution text is drawn from and linked to OncoLink and CDC pages, which makes it easy for the Penn team to imagine it inside their ecosystem.

## Global support (outside the US)

Nadir works in any city: the nadir engine and weather are global, and the virus layer degrades gracefully from CDC data to WHO data to the patient’s own setting.

| Location | Virus layer | Weather | What the screen says |
| --- | --- | --- | --- |
| US state | CDC wastewater: COVID, flu A, RSV by state, weekly | Open-Meteo | “Flu A High in Pennsylvania, week ending Dec 18 (CDC)” |
| Country that reports to WHO FluNet | [WHO FluNet](https://www.who.int/toolkits/flunet) country-level influenza detections, updated weekly, from the public CSV `xmart-api-public.who.int/FLUMART/VIW_FNT?$format=csv`; Nadir turns % positive vs that country’s own recent weeks into Low / Moderate / High | Open-Meteo | “Flu activity Moderate in India, week 50 (WHO FluNet, national)” |
| No usable recent data | Manual setting: “How much flu is going around where you live?” Low / Some / A lot, with a link to the local health department | Open-Meteo | “Flu level set by you” |

Checks for Dec 22: download the FluNet CSV, confirm India has recent weeks and that WHO’s [data policy](https://www.who.int/toolkits/flunet) allows reuse with attribution; if not, India uses the manual setting and the demo says so. The FluNet level is national and lab-based, so it is labelled less precise than CDC’s state data. Units switch to °C and the fever rule shows 38°C first outside the US.

**Demo city outside the US: Delhi.** A second persona, Arjun, whose mother is on chemo in Delhi, uses the Hindi interface; the video shows the same calendar working there in about 15 seconds.

## Clinical credibility

Nadir uses only published timing, cites it on screen, and never tells anyone to change treatment.

**Nadir timing by drug or regimen (starting table for `regimens.yaml`)**

| Drug or regimen | Typical neutrophil low point | Source | How Nadir uses it |
| --- | --- | --- | --- |
| Any regimen, not listed or not sure | 7 to 12 days after the dose, may last up to a week | [CDC](https://www.cdc.gov/cancer/features/preventing-infections.html) | Default window: days 7 to 12 |
| General patient guidance | Often 7 to 10 days | [OncoLink](https://www.oncolink.org/support/side-effects/low-blood-counts/all-about-neutropenia) | Shown as context on the Sources screen |
| Docetaxel | Median 7 days to nadir; severe neutropenia median 7 days | [FDA label](https://www.accessdata.fda.gov/drugsatfda_docs/label/2018/020449s079lbl.pdf) | Window days 5 to 10 (median ± shoulders) |
| Paclitaxel | Median 11 days | [Pfizer prescribing information](https://www.pfizermedical.com/paclitaxel/warnings) | Window days 9 to 13 |
| Doxorubicin-containing (e.g. AC) | WBC nadir 10 to 14 days, recovery by about day 21 | [Davis’s Drug Guide](https://www.unboundmedicine.com/washingtonmanual/view/Davis-Drug-Guide/110849/all/DOXOrubicin_hydrochloride) | Window days 10 to 14 |

Rules for this table: every row links a source the patient can open; regimens without a source found by Dec 23 are not listed and fall back to the CDC default; and the care-team override always wins. The “window” column is the app’s display rule, not a clinical claim, and the Sources screen says so. The demo persona uses the AC row: last infusion Dec 20, so her low window is Dec 30 to Jan 3 and the Dec 30 party falls on its first day.

**Growth-factor (G-CSF) shots.** Many patients get pegfilgrastim (for example Neulasta) to lower the risk of infection with fever. Its FDA label says not to give it from 14 days before to 24 hours after chemotherapy ([FDA label](https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/125031s210lbl.pdf)). In one study of patients on pegfilgrastim, the median time to the lowest count was still about day 7 ([Cancer Chemother Pharmacol 2016](https://pmc.ncbi.nlm.nih.gov/articles/PMC4819939)). So Nadir asks “Did you get a white-cell booster shot this cycle?” only to show a note (“Your low days may be shorter or milder; keep the same precautions”); it does **not** shrink the window or rate days safer, and it never advises on the shot itself.

**In-app credibility:** a Sources screen listing every fact with its link and date; a “Why this day” panel citing sources per day; the disclaimer on first launch, on the fever card and in the printout; and a README section naming every clinical source.

## User validation plan

Get 3 short quotes (at least one oncology nurse and one patient or caregiver) by Dec 30, and put them in the README, abstract and video.

| Who | Where to find them | Ask |
| --- | --- | --- |
| Oncology nurses or nurse navigators | Your own network and LinkedIn (search “oncology nurse navigator”); nurses at a local cancer hospital in your city | 10-minute call or written reply |
| Patients or caregivers | Friends and family who have been through chemo; moderated online cancer communities that allow research or feedback posts (read the rules first; ask moderators) | 5 questions in a short form |
| Hackathon community | CodeTheCure Devpost discussion and other entrants with clinical backgrounds | Quick review of the demo link |

Script (5 questions): 1) During chemo, how did you decide when it was OK to go out? 2) Did anyone tell you which days were riskiest? 3) Show the calendar: would this help? What’s confusing? 4) What would you add or remove? 5) May we quote you, with first name or role only?

Ground rules: ask for opinions, not medical records; get explicit permission to quote; use role or first name only; never present a quote as clinical endorsement. Send messages on Dec 21, follow up Dec 26 with the working demo, and record feedback as GitHub issues so judges can see changes made from it.

## Recommended tech stack

The stack mirrors your reference repo (Research Workbench): a Python 3.11 FastAPI package managed with uv, and a React 19 + Vite + TypeScript front end built into `frontend/dist` and served by FastAPI at `/app/`, all in one Docker image. Everything is free; no paid API is needed for the MVP.

| Layer | Choice | Why for Nadir |
| --- | --- | --- |
| Backend | Python 3.11, uv, FastAPI, pydantic-settings, PyYAML, httpx, structlog | Same as reference repo. Backend fetches and caches CDC and weather data (avoids CORS, keeps the demo working if a feed is slow) and runs the nadir and risk engine as pure, testable Python. |
| Config | `config/configuration.yaml` + `config/regimens.yaml` | Same YAML + pydantic validation pattern. Regimen nadir windows and risk weights live in YAML, each with a source URL. |
| Storage | File cache under `data/` (JSON snapshots); no user database | Reference uses SQLite for users and jobs. Nadir has no accounts, so SQLite is dropped on purpose; patient data stays in the browser. |
| Frontend | React 19, Vite 7, TypeScript, Tailwind 4, TanStack Query, zustand (persist), zod + react-hook-form, Radix, lucide-react, sonner | Same libraries as reference. zustand `persist` keeps the cycle in localStorage, which is the privacy story. |
| Calendar visuals | Plain CSS grid for the 14-day calendar; recharts only if a trend chart is added | A custom grid is easier to make accessible and readable than a calendar library. |
| Tests | pytest + ruff; vitest; Playwright desktop + mobile against an offline fixture server | Same three layers as the reference repo, with recorded CDC and weather fixtures so tests never hit the network. |
| Deploy | Multi-stage Dockerfile (node:22 build, python:3.11-slim run) on a free container host | Same Dockerfile shape. Render free web service (see Live deployment below). |
| Optional LLM (stretch only) | Reuse the reference repo’s provider profile pattern (Groq free tier) | Only to rephrase already-computed facts; never to generate medical advice. |

**Data APIs (checked Dec 20, 2026)**

| Source | What Nadir uses | Access | Status |
| --- | --- | --- | --- |
| [CDC Wastewater Viral Activity Level, dataset atcp-73re](https://catalog.data.gov/dataset/cdc-wastewater-viral-activity-level-for-sars-cov-2-influenza-a-and-rsv) | Weekly WVAL for SARS-CoV-2, influenza A and RSV per sampling site, with `state_territory`, `site_wval`, `site_wval_category`, `week_end`, `pathogen_target` | Socrata endpoint `data.cdc.gov/resource/atcp-73re.json`, no key | Last updated Dec 4, 2026; updates Fridays. CDC says no update on Dec 25, resuming Dec 29 ([CDC state page](https://cdc.gov/wastewater/respiratory-viruses/state.html)). |
| [CDC wastewater category cutoffs](https://cdc.gov/wastewater/respiratory-viruses/state.html) | Map state median WVAL to Very Low to Very High per virus | Static table, store in YAML | Verified (e.g. flu A High is >10.2 to 15.6) |
| [WHO FluNet](https://www.who.int/toolkits/flunet) | Country-level weekly influenza detections, for locations outside the US | Public CSV `xmart-api-public.who.int/FLUMART/VIW_FNT?$format=csv`, no key | WHO says country data is updated weekly; India coverage and reuse terms to confirm Dec 22 |
| [Open-Meteo Forecast](https://open-meteo.com/en/docs) | `temperature_2m_min`, `temperature_2m_max`, precipitation, up to 16 forecast days, worldwide | `api.open-meteo.com/v1/forecast`, no key for non-commercial use | Verified on docs page |
| Open-Meteo Geocoding | City or postcode to lat/long, country and state (`admin1`) | `geocoding-api.open-meteo.com/v1/search`, no key | Documented; confirm postcode search on Dec 22 |
| [Delphi Epidata FluView](https://cmu-delphi.github.io/delphi-epidata/api/fluview) | Not used | Free | **Do not use the V3 endpoint.** Delphi says V3/V4 stopped receiving new data on Sep 22, 2026 ([migration guide](https://ftp.fau.de/cran/web/packages/epidatr/vignettes/migration-guide.html)). |

**Live deployment (free).** Deploy the Docker image to a [Render free web service](https://render.com/docs/free) from the GitHub repo on Dec 29. Render’s free tier spins down after 15 minutes idle and takes about a minute to wake, has 750 free hours a month, and loses local files on restart, so Nadir rebuilds its data cache on startup and ships a bundled snapshot for the demo patient. Open the URL a few minutes before judging windows and say in the README that the first load can take a minute. Avoid Hugging Face Docker Spaces: [community reports](https://discuss.huggingface.co/t/official-community-complaint-revert-free-cpu-basic-spaces-and-remove-anti-developer-sdk-restrictions/177703) say new free Docker Spaces were restricted in mid-2026. Fallback: the README’s one-line `docker run` command, which judges can run locally. Confirm on Dec 29 that Render’s free plan accepts a Dockerfile deploy; if not, use its native Python runtime with a build step that runs `npm run build`.

I could only verify these from their documentation pages, because this workspace’s network blocks the API hosts. Day 3 starts with a live call to each one and saving the responses as test fixtures.

## Data model, architecture and repo structure

One FastAPI service exposes a single planning endpoint; a pure-Python engine combines the cycle, cached CDC data and the forecast into 14 explained days; the React app only renders and stores the cycle locally.

*Diagram: Patient data stays in the browser; the server only combines public data (Nadir architecture · browser, one FastAPI service, two public feeds)*

The engine (highlighted) is pure Python with no network calls, so it is fully covered by fixture tests; the data-source clients fall back to the last good snapshot if a feed is down.

**Repo structure (mirrors the reference repo’s layout)**

```text
nadir/
├── .dockerignore  .env.example  .gitignore  Dockerfile
├── README.md                      # same sections as reference: Architecture (mermaid), Local setup, Docker, Tests, Security and limitations, Verification status
├── main.py                        # uvicorn.run("nadir_planner.api.main:app")
├── pyproject.toml  requirements.txt
├── project-problem-statement/     # problem brief, functional + technical flow diagrams, this blueprint (PDF export)
├── scenarios/                     # like benchmarks/: golden cases (regimen + dates + fixture data -> expected 14-day labels)
│   └── calendar_cases.json
├── nadir_planner/                 # like research_and_analyst/
│   ├── api/
│   │   ├── main.py                # create_app(settings), serves frontend/dist at /app/
│   │   ├── dependencies.py
│   │   ├── models/request_models.py
│   │   ├── routes/v1.py           # /api/v1/plan, /regimens, /sources, /health
│   │   └── services/plan_service.py
│   ├── config/
│   │   ├── configuration.yaml     # cache TTLs, risk weights, WVAL cutoffs
│   │   ├── regimens.yaml          # regimen -> nadir window + source URL
│   │   └── settings.py
│   ├── data_sources/              # like research/tools.py: one client per feed
│   │   ├── cdc_wastewater.py      # US; who_flunet.py beside it for other countries
│   │   ├── open_meteo.py
│   │   └── cache.py               # JSON snapshots in data/, last-good fallback
│   ├── engine/                    # pure functions, no I/O
│   │   ├── nadir.py               # cycle -> immunity phase per day
│   │   ├── community.py           # site WVAL -> state level per virus
│   │   ├── risk.py                # phase x community x weather x activity -> Go / Care / Avoid
│   │   └── guidance.py            # precaution text + source links
│   ├── schemas/plan.py            # pydantic models below
│   └── logger/                    # same structlog JSON logger
├── frontend/
│   ├── e2e/  nadir.desktop.spec.ts  nadir.mobile.spec.ts
│   ├── src/
│   │   ├── App.tsx  main.tsx  api.ts  types.ts  styles.css
│   │   ├── components/            # Shell, DayCell, Legend, FeverButton, ui.tsx
│   │   ├── features/              # Setup, Calendar, DayDetail (why panel), FeverPlan, Sources, CaregiverView, PrintPlan (+ *.test.ts)
│   │   └── stores/cycle.ts        # zustand persist, browser only; i18n/en.json + hi.json and print.css sit beside stores/
│   ├── package.json  vite.config.ts  vitest.config.ts  playwright.config.ts
└── tests/
    ├── fixtures/                  # recorded CDC + Open-Meteo responses
    ├── test_nadir.py  test_community.py  test_risk.py  test_plan_api.py  test_scenarios.py
    └── nadir_server.py            # like workbench_server.py: offline server for Playwright
```

Deliberate differences from the reference repo: no `database/`, `workers/`, `workflows/`, auth or JWT, because Nadir stores no user data and has no long-running jobs. Fewer moving parts is also a feasibility point for judges.

**Data model (pydantic, in `schemas/plan.py`)**

| Model | Fields | Notes |
| --- | --- | --- |
| `CycleInput` | regimen\_id, last\_infusion (date), cycle\_length\_days, nadir\_override (start, end) optional, location (query string) | Sent per request, never stored server-side |
| `Regimen` | id, label, cycle\_length\_days, nadir\_start\_day, nadir\_end\_day, source\_url | From `regimens.yaml`; “unknown” = CDC 7 to 12 days |
| `CommunityLevel` | state, virus (covid / flu\_a / rsv), level (0 to 4), wval, week\_end, fetched\_at | Median of site WVALs in the state, mapped with CDC cutoffs |
| `WeatherDay` | date, temp\_min\_c, temp\_max\_c, precip\_mm, icy (bool) | From Open-Meteo |
| `DayPlan` | date, cycle\_day, phase (baseline / lower / nadir), community (list), weather, ratings {errands, visits, travel} each Go / Care / Avoid, reasons (list of short strings), sources (list) | 14 of these per response |
| `PlanResponse` | days (14), data\_freshness, disclaimer | Disclaimer is part of the API contract |

**Rating rule (MVP, in YAML so it’s tunable and testable).** Exposure points = phase (baseline 0, lower 1, nadir 2) + community (highest virus level: Very Low/Low 0, Moderate 1, High/Very High 2) + 1 if icy day for errands or travel. Activity threshold: errands Avoid at 4+, Care at 2 to 3; visits Avoid at 3+, Care at 2; travel Avoid at 2+, Care at 1. Every point added writes one reason string, which is what the UI shows.

## Screen-by-screen UX flow

Five screens, mobile-first, readable by a tired patient: large type, one decision per screen, colour always paired with a word and an icon.

1. **Welcome and disclaimer.** One sentence on what Nadir does, a plain “This is a planning aid, not medical advice. Always follow your care team.” and an “I understand” button. A “Try demo patient” link loads Maria’s data for judges.
2. **Set up your cycle (3 fields).** Regimen picker with “Other / not sure”; last infusion date; city or ZIP. An expandable “My care team gave me different low-count days” sets the override. Footer: “Saved only on this device.”
3. **Your next 14 days (home).** Top strip: “Lowest-immunity days: Dec 30 to Jan 3” and three virus chips (COVID, Flu A, RSV) with level and “week ending” date. Below: a 2-row by 7-column grid; each day shows date, phase shading, three small activity dots (errands, visits, travel) and a snowflake if icy. Activity filter tabs switch the big label to Go / Go with care / Avoid if you can for that activity. Fixed red “I have a fever” button on every screen.
4. **Day detail (tap a day).** Headline rating for each activity, “Why” list built from the reason strings (“Day 10 after infusion: likely lowest counts”, “Flu A High in Pennsylvania, week ending Dec 18”, “Low of −4°C, icy”), precautions with OncoLink/CDC links, and “Better day nearby: Dec 27, before your low window (Go with care)”.
5. **Fever plan.** The 100.4°F / 38°C rule, “Call now, day or night.” (all wording taken from OncoLink’s neutropenic fever page, nothing added), the saved after-hours number with a call button, and what to have ready (temperature, time, regimen, last infusion date).

Secondary: **Sources and data freshness** (every feed, its date and link), reachable from the footer. Stretch screens: Share with caregiver, Export to calendar, Temperature log.

Accessibility targets: WCAG AA contrast, all ratings readable without colour, 44 px tap targets, works at 200% zoom, keyboard navigable (Playwright mobile and desktop runs cover this).

## Day-by-day plan (Dec 20 to Jan 5)

Your Superpowers schedule works as written; the plan below fills each day with a concrete deliverable and a “done when” check, and keeps the core loop working end to end by Dec 26 so the second half is polish, not rescue.

| Day | Date | Superpowers skill | Deliverable | Done when |
| --- | --- | --- | --- | --- |
| 1 | Sun Dec 20 | brainstorming | Design doc from this blueprint: personas (Maria in Philadelphia, Arjun in Delhi), MVP + judge-boost list, rating rule; draft validation outreach message | `docs/design.md` committed; outreach list of 8+ people |
| 2 | Mon Dec 21 | brainstorming, then writing-plans | Regimen table with a source per row; implementation plan of 2-to-5-minute tasks with tests named; **send validation messages** | `docs/plan.md` has every task with its test file; repo skeleton matching the structure above; messages sent |
| 3 | Tue Dec 22 | executing-plans + test-driven-development | Live calls to CDC, WHO FluNet and Open-Meteo saved as fixtures; `cdc_wastewater.py`, `who_flunet.py`, `open_meteo.py`, `cache.py` | Fixture pytest green; smoke script prints PA and India levels and a 14-day forecast for Philadelphia and Delhi; FluNet India decision recorded |
| 4 | Wed Dec 23 | test-driven-development | `engine/nadir.py` (incl. G-CSF note flag), `engine/community.py` (CDC, FluNet, manual) | Tests cover cycle wrap, override, unknown regimen, state with no sites, country with no recent weeks |
| 5 | Thu Dec 24 | test-driven-development | `engine/risk.py`, `engine/guidance.py`, “why” reasons as translation keys, 6 golden cases incl. Delhi | `test_scenarios.py` green; every rating has 2+ reasons with a source |
| 6 | Fri Dec 25 | executing-plans | `/api/v1/plan`, `/regimens`, `/sources`, `/health`; `create_app` serving `/app/` | API test with fixtures green; Swagger shows disclaimer field. (Light day; CDC does not update today.) |
| 7 | Sat Dec 26 | subagent-driven-development | Frontend: Setup + Calendar screens on real API | **Core loop works end to end on localhost.** Tag `core-loop`; send screenshots to validators |
| 8 | Sun Dec 27 | subagent-driven-development | Day detail with “Why this day” panel, Fever plan, Sources screen; first UI polish pass | All core screens navigable; vitest for formatters and store |
| 9 | Mon Dec 28 | subagent-driven-development | Caregiver read-only share link; printable one-page plan; empty, error and stale-data states | Share link opens read-only in a private window; print preview fits one page |
| 10 | Tue Dec 29 | executing-plans | Deploy to Render; Hindi + English strings with language switch; second polish pass (375 px and 1280 px) | **Public URL** loads demo patient; Hindi fever card and disclaimer checked by a native speaker |
| 11 | Wed Dec 30 | test-driven-development | Playwright desktop + mobile: Maria flow, Delhi + Hindi flow, share link, print; accessibility pass; **quotes deadline** | E2E green; keyboard-only run; 3 quotes with permission saved |
| 12 | Thu Dec 31 | requesting-code-review | **Feature freeze.** Review engine, API and UI; fix findings | No open must-fix findings; ruff + pytest + vitest + Playwright green |
| 13 | Fri Jan 1 | verification-before-completion | Fresh clone, follow README exactly, Docker build, deployed URL on a phone in both languages | Every README command runs as written; evidence in README “Verification status” |
| 14 | Sat Jan 2 | verification-before-completion | README (reference format) with quotes, clinical sources and the scoring self-check; final abstract; screenshots | README complete; abstract under 300 words |
| 15 | Sun Jan 3 | (none) | Record the story-first video below | Raw takes of every shot, including Delhi/Hindi |
| 16 | Mon Jan 4 | verification-before-completion | Edit to 2:50 or less, English captions; upload unlisted to YouTube | Video plays logged-out; 3:00 or less |
| 17 | Tue Jan 5 | verification-before-completion | Warm the Render URL, then submit on Devpost: abstract, demo URL, repo, video, category | Confirmation screenshot; deadline is Jan 6, 10:30 AM IST |

**When something breaks:** use systematic-debugging, never guess-and-patch. If the core loop is not working by end of Dec 27, cut the judge-boost set from the bottom (Hindi, then Delhi, then print) but keep the live URL, the why panel and the caregiver link.

**Schedule risks:** Dec 24, Dec 25 and Jan 1 are holidays in many places, so those days carry the lightest tasks. CDC’s feed skips its Dec 25 update and resumes Dec 29, so record the demo with data that shows the week-ending date clearly.

## How each judging criterion is won

Prototype and feasibility are 65% of the score, so a working, deployed, tested app with honest limits beats a bigger feature list.

| Criterion | Weight | What judges look for | How Nadir earns it | Proof in the submission |
| --- | --- | --- | --- | --- |
| Prototype & technical execution | 35% | Does it work, is it real, is it well built | Live deployed URL with a demo patient; real CDC and Open-Meteo data; pure engine with golden-case tests; Playwright on desktop and mobile; offline fallback cache | Demo URL, repo with green test commands in README, “Verification status” section, video showing live data dates |
| Feasibility & impact | 30% | Could this be used by real patients soon; does it matter | Free data, no accounts, no PHI stored, runs on a free host; reuses OncoLink/CDC guidance so clinical review is about wording, not a new model; impact framed with the 9.5% FN mortality and $19,110 cost figures | Abstract impact paragraph; README “Security and limitations”; a “path to pilot” line (nurse navigators hand out the link at infusion) |
| Problem relevance | 20% | Real, specific, evidenced problem | Seasonal, predictable nadir window + winter viruses, all cited to OncoLink, CDC and PubMed | Problem section of README and first 25 s of video |
| Category alignment (Patient Experience & Support) | 15% | Directly improves patient and caregiver experience | Reduces uncertainty and isolation, supports caregivers, plain-language and accessible | Persona story (Maria and the Dec 30 birthday) in the video |

**What would lose points, and the counter:** looking like medical advice (disclaimer screen, “typical pattern” wording, fever always routes to care team); fake data (show week-ending dates and source links on screen); a broken live demo (cached last-good snapshot plus the demo patient).

## Scoring self-check

The original plan scores about 6.5 out of 10 by the judges’ weights; with the additions in this version the target is 8.2.

| Criterion | Weight | Original plan (/10) | Target (/10) | What moves it |
| --- | --- | --- | --- | --- |
| Problem relevance | 20% | 8 | 8.5 | 3 real quotes from a nurse and patients or caregivers |
| Prototype & technical execution | 35% | 6 | 8 | Live URL, why-this-day panel, caregiver link, print plan, E2E tests incl. Hindi and Delhi |
| Feasibility & impact | 30% | 6 | 8 | Works outside the US, cited regimen table, G-CSF handled safely, free hosting, path to pilot via nurse navigators |
| Category alignment | 15% | 7 | 9 | Caregiver mode, Hindi, printable plan for the clinic visit, story-first video |
| **Weighted total** | 100% | **6.55** | **8.25** |  |

Re-score on Dec 31 (freeze) and Jan 2 (README), using only what actually works on the live URL. If a judge-boost item was cut, drop its points rather than describe it as done.

## Demo video storyboard (2:50 target, 3:00 hard limit)

Story first: the video follows one family’s decision from worry to plan, and the technology appears only as the reason the plan can be trusted.

| Time | Beat | Shot | Voice-over (summary) |
| --- | --- | --- | --- |
| 0:00–0:15 | The hook | Birthday invitation on a fridge: “Leo turns 5, Dec 30”. A hand holds it next to a chemo appointment card dated Dec 20 | “Maria wants to be at her grandson’s party. She’s also 10 days out from chemo, in the middle of flu season.” |
| 0:15–0:35 | The real problem | Phone search results full of generic advice; OncoLink and CDC lines appear with citations | “Her counts will hit their lowest about 10 to 14 days after treatment. A fever then is an emergency. Everyone says avoid crowds. Nobody says which days.” |
| 0:35–0:55 | The moment of change | Maria (or narrator) opens Nadir: three fields, done in 15 seconds | “Nadir starts with what she already knows: her chemo, her last infusion, her city. Nothing leaves her phone.” |
| 0:55–1:30 | The answer | 14-day calendar; Dec 30 reads “Avoid if you can” for visits; tap it to open “Why this day” | “Dec 30 is her lowest day, and flu is high in Pennsylvania this week. Every rating shows why, with its source and date.” |
| 1:30–1:50 | The better plan | “Better day nearby: Dec 27”; tap share; daughter’s phone opens the read-only caregiver view | “So the family moves the celebration to Dec 27, before her low window. Her daughter sees the same plan.” |
| 1:50–2:05 | Safety net | Tap “I have a fever”; then the printed one-page plan on a clinic desk | “If a fever comes, one tap to the 100.4°F rule and her care team’s number. And a one-page plan she can take to her oncologist.” |
| 2:05–2:25 | It travels | Switch to Hindi; Arjun in Delhi sees his mother’s calendar with WHO flu data | “The same plan works in Delhi, in Hindi, using WHO flu data.” |
| 2:25–2:40 | Why trust it | Quick montage: a nurse’s quote on screen, tests going green, the Sources screen, the live URL | “Built on OncoLink and CDC guidance, reviewed by an oncology nurse, tested end to end, and live today on free public data.” |
| 2:40–2:50 | Close | Party photo moment (staged or illustrated), then disclaimer card and logo | “Nadir doesn’t replace your care team. It helps you live the days in between.” |

Recording tips: write the voice-over first (about 380 words), then capture screen shots to fit it; record at 1080p in a phone-sized browser frame; add English captions; say the data’s week-ending date out loud so judges know it’s live. Pin the demo patient’s “today” to Dec 26 so the story is the same whatever day you film. Only use the nurse quote if the nurse gave permission, and show it as feedback, not endorsement. If the real flu level isn’t High on filming day, say the actual level; the Dec 30 rating is still “Avoid” or “Go with care” from the nadir alone, so the story holds.

## Draft abstract (about 285 words, 300 limit)

Finalize on Jan 2 so every claim matches what actually shipped; drop any feature sentence that didn’t make it.

> **Nadir: Winter Immunity Planner for Chemo Patients**
>
> Each chemotherapy cycle brings a predictable window of very low white-cell counts, the nadir, usually 7 to 12 days after an infusion. A fever of 100.4°F (38°C) in that window is an emergency, and hospitalization for febrile neutropenia carries 9.5% in-hospital mortality. In winter that window overlaps flu, COVID and RSV season. Patients get good but generic advice (“avoid crowds”), yet nobody tells them which days of this cycle are riskiest, or whether viruses are surging where they live this week. Many isolate for the whole cycle; others walk into exposure at their most vulnerable.
>
> Nadir turns three things patients already have into one 14-day plan. A patient enters their regimen, last infusion date and city. Nadir estimates their low-immunity window from cited drug timing (or the days their care team gave them), overlays local virus activity (CDC wastewater data for COVID, flu and RSV in the US; WHO FluNet elsewhere) and flags icy days from Open-Meteo. Each day is rated Go, Go with care, or Avoid if you can for errands, visits and travel, with a “why this day” panel citing its sources. Nadir suggests a better day nearby; patients can share a read-only link with caregivers, print a one-page plan for their oncologist, and reach a fever action card in one tap. It works in English and Hindi.
>
> Nadir is live on a free host, built with FastAPI and React, needs no account and keeps the cycle on the patient’s device. A transparent rules engine is covered by golden-case and end-to-end tests.
>
> Nadir is a planning aid, not medical advice. It helps families plan holidays, errands and visits around chemotherapy with less fear and less isolation.

## Risks and medical disclaimer

The biggest risk is being read as medical advice; the second is a data feed failing during judging. Both have built-in counters.

| Risk | Impact | Mitigation |
| --- | --- | --- |
| Perceived as medical advice or a diagnostic | Loses feasibility points; could mislead a patient | Disclaimer screen and API field; “typical pattern” wording; no ANC, dosing or G-CSF logic; fever always routes to care team; precaution text quoted from OncoLink/CDC with links |
| Nadir timing varies by regimen and person | A “safe” day may not be safe | Window is a range with shoulder days; care-team override; unknown regimens use CDC 7 to 12 days; every regimen row cites its source or is left out |
| Wastewater data is weekly, site-based, and lags | Levels may be a week old; some states have few sites | Show week-ending date on every chip; state median with site count; “No recent data” state instead of guessing |
| CDC or Open-Meteo down or changed during judging | Broken demo | Last-good JSON cache in `data/`; demo patient runs on recorded fixtures; stale-data banner |
| US-only virus data | Limits reach (and you’re in India) | Frame MVP as US because judges and OncoLink are US-based; virus layer is a pluggable `data_sources/` module, second country is a stretch item |
| Scope creep in a 17-day solo build | Unfinished core | Core loop checkpoint Dec 26; feature freeze Dec 31; stretch only after freeze criteria are met |
| Health data privacy | Trust and compliance concerns | No accounts, no server-side storage of cycle data, nothing logged beyond request counts; stated in README |
| Free host cold starts | Slow first load for judges | Warm the URL before submitting; README notes a local Docker run as backup |

Added with the global and language features: **WHO FluNet may lag or not cover India recently** (fall back to the manual setting and say so on screen); **Hindi translation errors in safety text** (native-speaker review of the fever card and disclaimer on Dec 29, and English shown beneath them); **share links exposing the cycle** (data in the URL fragment only, never sent to the server; warn “anyone with this link can see your plan”).

**Disclaimer text (use verbatim on the welcome screen, Sources screen, README and video end card):**

> Nadir is a planning and education tool. It is not medical advice and does not diagnose, treat or predict your blood counts. Low-immunity days are estimated from typical patterns and may differ for you. Always follow your oncology care team’s instructions. If you have a temperature of 100.4°F (38°C) or higher, or feel unwell, call your care team right away. In an emergency, call your local emergency number.

## Sources

- [OncoLink: All About Neutropenia](https://www.oncolink.org/support/side-effects/low-blood-counts/all-about-neutropenia)
- [OncoLink: Neutropenic Fever](https://www.oncolink.org/cancer-treatment/hospital-helpers/oncologic-emergencies/neutropenic-fever)
- [CDC: Neutropenia and Risk for Infection](https://www.cdc.gov/cancer-preventing-infections/patients/neutropenia.html)
- [CDC: Preventing Infections in Cancer Patients](https://www.cdc.gov/cancer/features/preventing-infections.html)
- [CDC: Flu and People with Cancer](https://cdc.gov/flu/highrisk/flu-cancer.html)
- Kuderer NM et al. Mortality, morbidity, and cost associated with febrile neutropenia in adult cancer patients. *Cancer* 2006;106(10):2258-66, via PubMed. [DOI](https://doi.org/10.1002/cncr.21847)
- [Docetaxel FDA label (nadir timing)](https://www.accessdata.fda.gov/drugsatfda_docs/label/2018/020449s079lbl.pdf)
- [Paclitaxel prescribing information, Pfizer (nadir timing)](https://www.pfizermedical.com/paclitaxel/warnings)
- [Davis’s Drug Guide: doxorubicin (nadir timing)](https://www.unboundmedicine.com/washingtonmanual/view/Davis-Drug-Guide/110849/all/DOXOrubicin_hydrochloride)
- [Neulasta (pegfilgrastim) FDA label](https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/125031s210lbl.pdf)
- [Trajectory of ANC with pegfilgrastim same day vs next day, Cancer Chemother Pharmacol 2016](https://pmc.ncbi.nlm.nih.gov/articles/PMC4819939)
- [CDC Wastewater Viral Activity Level dataset (atcp-73re)](https://catalog.data.gov/dataset/cdc-wastewater-viral-activity-level-for-sars-cov-2-influenza-a-and-rsv)
- [CDC State/Territory Wastewater Data for Respiratory Viruses](https://cdc.gov/wastewater/respiratory-viruses/state.html)
- [WHO FluNet](https://www.who.int/toolkits/flunet)
- [Open-Meteo Forecast API docs](https://open-meteo.com/en/docs)
- [Delphi Epidata FluView docs](https://cmu-delphi.github.io/delphi-epidata/api/fluview) and [V5 migration guide](https://ftp.fau.de/cran/web/packages/epidatr/vignettes/migration-guide.html)
- [Render free tier docs](https://render.com/docs/free) and [Hugging Face community thread on free Docker Spaces](https://discuss.huggingface.co/t/official-community-complaint-revert-free-cpu-basic-spaces-and-remove-anti-developer-sdk-restrictions/177703)
