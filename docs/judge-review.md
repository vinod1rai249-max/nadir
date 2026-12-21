# Nadir: mock judging panel review

Date: Dec 21, 2026. Panel: oncology (OncoLink/Penn style), senior engineer, product/UX. No code was changed in this pass.

## Scope and honesty note

- **Live app not reviewed.** The Render URL in the request was still the placeholder `<PASTE RENDER URL>`, and README says Render is "not done yet". Every live-app item below is marked NOT VERIFIED. Run `uv run python scripts/check_deployment.py <url>` and a phone click-through once the URL exists.
- **No visual judgement from screenshots.** I did not open the app in a browser. Visual and UX comments come from code, copy, and the Playwright suite (which drives the real UI on desktop and a Pixel 7 profile). `docs/ui-reference.png` was never supplied, so "matches the reference" cannot be judged.
- Suites run today on this machine: `pytest` 207 passed; `ruff` clean; `vitest` 65 passed; Playwright 38 passed (19 desktop, 19 mobile, includes axe WCAG A/AA, keyboard-only flow, print). The README's counts match.

## Step 1: Acceptance criteria

**A. Problem relevance (20%)**
1. A cancer patient or caregiver can name the problem (low-immunity days plus winter viruses) from the first screen without reading docs.
2. The app addresses a winter-specific challenge (respiratory virus, cold weather), not a generic calendar.
3. The problem is backed by cited clinical sources, not assertion.
4. Evidence that real patients, caregivers or clinicians were consulted and influenced the product.

**B. Prototype and technical execution (35%)**
5. A first-time judge on a phone reaches a personalised 14-day plan in under 60 seconds with no documentation.
6. Every risk rating shows the facts behind it, each with a source and date.
7. Clinical timing (nadir windows) matches the cited regimen sources.
8. Feeds are real, public, and the app degrades gracefully when one fails (cache, stale, snapshot, "No recent data").
9. The app works for a non-US location with an honest accuracy caveat.
10. No patient data leaves the browser except the plan request; the server stores and logs none.
11. Cold start (Render free tier, about 60 s) is handled gracefully for a judge.
12. Automated tests cover the engine, API, UI flows, accessibility, and the privacy/logging claims, and all are green.
13. README lets a judge run it locally in 5 commands or fewer.
14. A live public URL passes a deployment check.

**C. Feasibility and impact (30%)**
15. There is a believable path to real use (who uses it, who pays, how it stays current).
16. Limits are stated: not medical advice, no lab values, no dosing, no diagnosis.
17. Fever and emergency guidance is always reachable and routes to the care team.
18. Maintenance cost is low (no keys, no database, free hosting).
19. Regimen coverage is broad enough to be useful beyond a demo.

**D. Category alignment (15%)**
20. The product supports patient experience (planning, anxiety reduction, caregiver sharing), not clinical decision-making.
21. Accessibility: WCAG AA contrast, keyboard use, no horizontal scroll at 375 px, risk never conveyed by colour alone.
22. Language access (Hindi, Spanish) is useful and honestly labelled.

**E. Submission and side prizes**
23. Abstract is 300 words or fewer and matches what exists.
24. Public GitHub repo with a clean first impression (README, license, screenshots, no stray files).
25. Demo video of 3 minutes or less tells a story (Best Project Video) and the UI is distinctive (Best UI Design).

## Step 2: Verification

| # | Result | Evidence |
|---|---|---|
| 1 | PARTIAL | `welcome.title` "Which days look lower-risk this cycle?" and body in `frontend/src/i18n/en.json:19-20`. Clear, but the disclaimer card sits between headline and action, and there is no screenshot or illustration. Not seen in a browser. |
| 2 | PASS | CDC flu A, COVID, RSV plus icy-day weather in `nadir_planner/config/configuration.yaml`. |
| 3 | PARTIAL | 17 sources registered (`configuration.yaml` `sources:`). Regimen windows cite a drug label for docetaxel and paclitaxel, but AC cites "Davis's Drug Guide" on a third-party reader site and "other" cites a CDC page. The window is described as "a display rule, not a clinical claim" (`regimens.yaml:1`). |
| 4 | **FAIL** | `docs/BLUEPRINT.md:126-138` plans validation messages for Dec 21, but no responses, quotes, or issues exist in the repo. Nothing in README. |
| 5 | PARTIAL | Demo patients are one tap from Welcome (`Welcome.tsx`), so a judge can reach a plan in about 10 seconds. The real path needs the disclaimer tap, then a 6-field form. Live timing NOT VERIFIED. |
| 6 | PASS | Day detail "why" cards with source links; `Sources` screen; Playwright flow to Dec 30 detail. |
| 7 | PARTIAL | Windows AC 10-14, docetaxel 5-10, paclitaxel 9-13, other 7-12 are in `regimens.yaml`. Plausible, but not reviewed by a clinician, and only four regimens exist. |
| 8 | PASS | Fallback order tested in `tests/test_data_sources.py`; `/api/v1/health` exposes `feed_stats`; 21-day staleness rule in `configuration.yaml`. |
| 9 | PARTIAL | Delhi demo and WHO FluNet path exist and are tested with fixtures. FluNet is national, lab-based, and its reuse terms are unverified (plan Decision Log). |
| 10 | PASS | `test_request_body_not_logged` (caplog), httpx logging silenced, share link uses a URL fragment with a whitelisted codec that never includes the phone. The plan request itself sends location and dates to the server and to Open-Meteo (the location text goes to a third party for geocoding). That is disclosed only partly: README says feeds are public, the in-app privacy line says "saved only on this device". |
| 11 | **FAIL / NOT VERIFIED** | No loading or wake-up message exists for a 60 s cold start; README only advises opening the URL early. No UptimeRobot monitor yet. |
| 12 | PASS | Counts above. Gaps: no CI workflow (`.github/` absent), so the green badge a judge expects does not exist. |
| 13 | PASS | `uv sync` then `uv run python main.py` (2 commands, `frontend/dist` committed). |
| 14 | **NOT VERIFIED** | No deployment yet. `scripts/check_deployment.py` is ready. |
| 15 | PARTIAL | No stated path to adoption (clinic hand-out, OncoLink link, nurse navigator use) and no funding or maintenance story in the README. |
| 16 | PASS | README "Security and limitations", wording lint test `i18n/wording.test.ts`, no ANC prediction. |
| 17 | PASS | `/fever` route, always reachable from the bottom nav and Today; English text kept beneath translations. |
| 18 | PASS | No keys, no DB, free plan in `render.yaml`. |
| 19 | PARTIAL | Four regimen choices. Common regimens (carboplatin/gemcitabine, FOLFOX, CHOP, etc.) fall into one generic "other" window of 7-12 days. |
| 20 | PASS | Planning, caregiver link, print for the oncology visit. |
| 21 | PASS (tests) | axe A/AA, no horizontal scroll, keyboard-only flow, risk shown with labelled icons and chips, in Playwright. Contrast of the yellow hero was tested only by axe; not eyeballed. |
| 22 | PARTIAL | Hindi and Spanish are machine-written and unreviewed; the beta badge is honest, but a judge may still read it as an unfinished feature. README still says "English and Hindi" only. |
| 23 | NOT DONE | Draft was 285 words in an earlier session; not in the repo, and it claims a live host that does not exist yet. |
| 24 | PARTIAL | Good README structure and a mermaid diagram. Missing: screenshots or GIF, live demo link, LICENSE, CI badge. The repo root contains `project-02-report-automation-system-main.zip` (git-ignored, not pushed, but present locally) and `docs/BLUEPRINT.md` at about 7,000 words. |
| 25 | NOT DONE | No video; no reference image for UI fidelity. |

Things that were confusing or questionable (from reading, not from use):

- The risk model is intentionally simple (phase + community level + icy day, each point in YAML). A senior engineer will like the transparency; an oncology judge will ask why a "lower" phase scores 1 and whether weather belongs in an immunity score. The README should say plainly it is a transparent heuristic, not a validated model.
- Percentages on the day detail are shares of the day's display score, not infection probability. The chart note says so, but a big "63%" in a hero-sized font invites misreading in a medical app. This is the single most medically questionable UI element.
- The privacy line "saved only on this device" is true for storage but could be read as "nothing leaves the device". The location is sent to the API and to Open-Meteo.
- The Hindi/Spanish dropdown and "Try Delhi demo (हिन्दी)" button are a strong India story, but the Hindi has never been read by a native speaker.

## Step 3: Scorecard

| Criterion | Weight | Score | Why |
|---|---|---|---|
| Problem relevance | 20 | 15 | Specific, real, winter-linked problem with citations; loses points because there is no evidence from a single patient, caregiver or nurse. |
| Prototype and technical execution | 35 | 28 | Unusually strong engineering: 310 automated tests, live public feeds with fallbacks, privacy tests, axe, Docker. Held back by no live URL yet, no cold-start UX, no CI, a simple unvalidated model, and visuals unverified. |
| Feasibility and impact | 30 | 19 | Honest limits and zero running cost, but no adoption path, four regimens, no clinician review, no user evidence, no outcome measure. |
| Category alignment | 15 | 12 | Squarely patient experience; caregiver sharing and print help. Translations unreviewed. |
| **Total** | **100** | **74** | |

**Top 3 today?** Probably not yet, and it depends on the field. The engineering is likely top-tier among student entries, but top-3 prizes usually go to entries that show a real user and a polished story. Today there is no live URL, no video, no screenshots, no user quote and no clinician sign-off, so the 30% feasibility/impact bucket is where it loses to a rival with weaker code and a nurse's testimonial. With the items in Step 5 done, 84 to 88 is realistic and a top-3 finish becomes plausible. Best UI is possible only if the live app looks as good as the CSS intends, which I could not confirm.

## Step 4: Gaps, ranked by score impact ÷ effort

| Rank | Gap | Why a judge cares | Fix | Effort |
|---|---|---|---|---|
| 1 | Not deployed; no live URL, so no demo to open | Judges must have a working demo; this is a hard requirement and gates 35% | Deploy on Render, run `check_deployment.py`, add the URL to README, set an uptime monitor | 0.5 h (you) + 0.25 h |
| 2 | No video | Best Project Video prize and the "story" for every judge | Record from the storyboard below; I can write the voice-over script and a shot list | 2-3 h (you) |
| 3 | No user-validation evidence | "Problem relevance" and "impact" are judged on real need | Send the planned messages, collect 3-5 replies, log them as GitHub issues, add a short "What we heard and changed" README section with permission-based quotes | 2 h spread over days |
| 4 | No screenshots/GIF, no LICENSE, no CI badge in the repo | First 30 seconds of the repo is the README | Add 3 screenshots and a GIF of the demo flow, an MIT license, a GitHub Actions run of pytest, ruff, vitest | 2 h |
| 5 | Cold-start UX | Judges will hit a blank page for up to a minute and move on | A "Waking the server, about a minute on the free plan" state with retry in the app shell, plus a warm-up monitor | 1.5 h |
| 6 | Risk percentages shown big | Oncology judge will see a number that looks like a probability | Replace the large percentage with a "contributes X of Y points" bar, or add an inline "not a probability" label on the same card | 1 h |
| 7 | Clinical review of regimen windows | Credibility in an oncology panel | Ask one pharmacist or oncology nurse to review the four windows and the precaution wording; record the reviewer role and date in Sources | 1 h of your time plus outreach |
| 8 | Regimen coverage | "Other" is a thin fallback for many patients | Add 3-5 common regimens only where a label or guideline gives a window; otherwise keep "other" and explain | 3 h |
| 9 | Translation review | Hindi/Spanish unreviewed beta | Native-speaker review, or keep the beta badge and mention it in the video | 1 h outreach |
| 10 | Privacy statement precision | A careful judge will check what leaves the device | Add one line in-app and in README: location text goes to Open-Meteo for lookup | 0.5 h |
| 11 | Abstract, eligibility, AI-disclosure | Disqualification risk is cheaper to remove than any feature | Re-read the Devpost rules for student status, age and AI-use disclosure; add a short "How AI was used" section if required | 0.5 h |
| 12 | WHO FluNet reuse terms unverified | Legal/credibility risk for the India story | Read the terms and note them in `docs/` and Sources | 0.5 h |
| 13 | Repo hygiene | Looks generic or messy | Move `docs/BLUEPRINT.md` and `project-problem-statement/` under `docs/` with a short index, delete the local reference zip, update README "English and Hindi" to include Spanish | 0.5 h |
| 14 | Snapshots age | Offline fallback shows old data | Re-record near Jan 5 (`record_fixtures.py`, `build_snapshots.py`) | 0.25 h |

Also checked:

- **First-30-seconds wow:** the one-tap Maria demo with the party-on-day-4 story is the right idea. Risk: the disclaimer card is above the buttons on a phone, so the demo buttons may land below the fold. Verify on the live phone view.
- **Looks AI-generated or generic:** the copy is specific and the wording lint is distinctive. The risk is generic card-and-chip styling; screenshots would settle it.
- **Accessibility:** strong for an entry of this size (tests, labels, no colour-only risk).
- **Data freshness and outages:** well handled, with a stale warning and a visible "No recent data" state.

## Step 5: Improvement plan (by Dec 31)

1. **Deploy and verify (Dec 22).** Render Blueprint, run the deployment check, put the URL in README, add an uptime monitor.
2. **Evidence of real users (Dec 22-28).** Send the messages, log feedback as issues, make at least two visible changes from it, and add a "What we heard" section.
3. **Cold-start and probability fixes (Dec 23-24).** Wake-up state; relabel or reshape the percentages; one privacy line about the location lookup.
4. **Clinical credibility pass (Dec 24-28).** One reviewer for windows and wording; show "reviewed by a pharmacist/nurse, date" in Sources; add the regimens you can cite.
5. **Repo first impression (Dec 26-27).** Screenshots, GIF, LICENSE, CI, tidy docs, Spanish in README.
6. **Video (Dec 29-30).** Record from the storyboard; add captions.
7. **Freeze and fresh-clone check (Dec 31).** Full suites, clean clone, live URL check, re-record snapshots on Jan 4.
8. **Submit Jan 5** after confirming eligibility and AI-disclosure rules.

### Recommended 300-word abstract outline

- **Problem (about 50 words):** Chemo lowers white cells about 5-14 days after infusion, exactly when winter flu, COVID and RSV peak; patients and caregivers guess which days are safe for errands, visits or travel.
- **Solution (about 70 words):** Nadir turns a regimen, last infusion date and city into a dated 14-day plan with a rating per activity, always showing the facts behind it with sources.
- **How it works (about 70 words):** Typical low-count window from cited regimen data, plus CDC wastewater levels (US) or WHO FluNet (elsewhere) and the forecast, via a transparent points rule in YAML; no account, cycle stays in the browser.
- **Safety and honesty (about 40 words):** Not medical advice; no lab values or dosing; fever always routes to the care team; stale data shown as "No recent data".
- **Reach (about 30 words):** Delhi demo, Hindi and Spanish (beta), caregiver share link, one-page print for the oncology visit.
- **Evidence (about 40 words):** 310 automated tests, accessibility checks, live public feeds, and "what N patients and caregivers told us". Fill the last item in only after step 2 above is real.

### 3-minute video storyboard (based on what exists)

| Time | Shot | Voice-over idea |
|---|---|---|
| 0:00-0:20 | Maria, a grandmother, on her phone; a party is on Dec 30 | "Her chemo low point lands on her grandson's party. Which day is safe to see him?" (do not say "safe" on screen; use "lower-risk") |
| 0:20-0:50 | Tap "Try demo patient" and show the Today hero, 14-day chart, nadir window shaded | "Nadir reads her regimen, flu, COVID and RSV in her city, and the weather." |
| 0:50-1:30 | Open Dec 30 detail, the "why" cards with sources, then the better day nearby | "Every rating shows its facts and where each came from." |
| 1:30-1:50 | Fever card and disclaimer | "A fever always means call your care team. This is planning, not medical advice." |
| 1:50-2:20 | Switch to Delhi demo in Hindi; show the beta badge and English safety text beneath | "Built for people outside the US too, with honest labels on translations." |
| 2:20-2:40 | Share link opens the read-only caregiver view; print preview | "Her daughter sees the same plan, and she can bring one page to her oncology visit." |
| 2:40-3:00 | Health page with feed counters, tests passing, a nurse quote if permitted | "No accounts, no stored data, 310 tests. Here is what patients and a nurse told us." |

Say the data's week-ending date aloud so judges know it is live, and use the real level on filming day.

## Live app addendum (https://nadir-yax4.onrender.com/app/, checked Dec 21, 2026)

Run on a Pixel 7 profile with Playwright against the live site. Screenshots: `docs/live-welcome-mobile.png`, `docs/live-today-mobile.png`.

- `scripts/check_deployment.py`: **OK**, no warnings. Criterion 14 is now PASS.
- `/api/v1/health`: ok, live CDC and Open-Meteo feeds (week ending Dec 12). Criterion 8 confirmed live.
- Speed (instance was already warm): welcome page loaded in 2.0 s; demo tap to the Today screen in 0.9 s. Criterion 5 is PASS for the demo path. Cold start was not measured, so criterion 11 stays unverified.
- Live demo plan is correct and readable: Day 6 of 21, "Recovering", Errands and Visits "Go with care", Travel "Avoid if you can", grandson's party on Dec 25, nadir window Dec 25 to 29 shaded, COVID Very High, CDC source line on each virus card.

New findings from the live view:

1. **Demo buttons are below the fold on a phone.** On a 915 px tall viewport the first demo button starts at y=882, so a first-time judge sees a headline and a long disclaimer, and has to scroll to find "Try demo patient". Fix: put the demo button directly under the hero or shorten the disclaimer to two lines with a "Read more" link (the full text stays on Welcome and on every plan screen). About 1 hour. This is the biggest first-30-seconds issue.
2. **The red "I have a fever" button overlaps content** on the welcome screen (it covers the privacy sentence) and, on Today, the "Tonight's low" tile. It is a safety feature, so keep it, but give the page bottom padding or reduce it to an icon plus "Fever" on small screens. About 0.5 hour.
3. **The 14-day chart looks the same every day.** With COVID Very High and the patient in Philadelphia, every bar is black with an "avoid" icon in the strictest activity. The chart conveys the nadir window only through the shading. A judge may think the app always says "avoid". Fix: show the three activities per day (small stacked dots) instead of only the strictest, or show the most useful activity. About 2 hours. This also helps Best UI.
4. **Visual impression is good.** The yellow hero, black bars, labelled icons and chips (not colour alone) look intentional and not generic. The "not a probability" note is present under the chart (good). The large percentages I flagged on the day detail screen were not checked live.
5. Hero text on Welcome is very large for a phone; combined with the disclaimer it fills two screens. Covered by finding 1.

Revised scorecard after live verification: Prototype and technical execution 28 to 30, total about 76/100. The top-3 verdict is unchanged: video, user evidence and the first-screen fixes are what move it.

## What I need from you

1. Approval on which gaps to implement. Suggested start, all small and test-first: demo button above the fold, fever button overlap, chart per-activity dots, cold-start wake-up state, privacy line, README refresh (live URL, Spanish, screenshots).
2. I have not changed app code and will wait for your approval. The two live screenshots were saved to `docs/` and the report was updated. Nothing is committed yet.
