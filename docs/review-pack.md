# Review pack: things that need a person

Everything here is ready to copy. Nothing in this file changes the app.

## 1. Clinician review sheet (nurse, pharmacist or oncologist)

Nadir is a planning aid. It does not predict blood counts. Please check only the following, and tell us what to change.

Nadir windows used (days after infusion, infusion day = day 0), from `nadir_planner/config/regimens.yaml`:
- AC / doxorubicin-containing: days 10 to 14
- Docetaxel: days 5 to 10
- Paclitaxel: days 9 to 13
- Other / not sure: days 7 to 12 (CDC general range)

Questions:
1. Are these windows reasonable as "typical pattern" ranges for patient education?
2. The "lower immunity" shoulder is 1 day either side of the window. Is that sensible?
3. Is the fever wording right: 100.4°F (38°C) or higher, call your care team now?
4. Is any shown sentence a diagnosis, dosing, prediction or "safe" claim? (The English strings are in `frontend/src/i18n/en.json`.)
5. Which other regimens would your patients ask about first?

Reviewer name, role and date to show on the Sources screen (with permission): ____________

## 2. Regimens that are not added yet

FOLFOX, carboplatin/gemcitabine and CHOP currently fall under "Other / not sure" (7 to 12 days). A search on Dec 26, 2026 found no source that states a nadir day for them in a form we can cite (drug labels and trials give grade 3/4 rates and dose-delay rules, not a clear day range). They are left out on purpose, because an uncited window would break the project's own rule that every window carries its source. To add one: get a citable source or a clinician's confirmed range, then add a row to `regimens.yaml`, a `sources` entry in `configuration.yaml`, a `regimen.<id>` string in the three language files, and the id to `REGIMENS` in `frontend/src/features/Setup.tsx`.

## 3. Message for a nurse or patient/caregiver quote

> Hi [name], I'm a student building Nadir, a free planning tool for people on chemo: it shows which days of a cycle are likely lowest-immunity, overlays local flu/COVID/RSV levels and weather, and has a one-tap fever plan. It does not give medical advice. Could you try it for 5 minutes at [live link] (use the demo patient) and send me one or two sentences on whether it would be useful, and anything confusing or wrong? May I quote you, with your name and role, in my hackathon submission? Thank you.

## 4. Message for Hindi and Spanish review

> Hi [name], could you read the safety text in my app in [Hindi/Spanish]? The most important parts are the fever card and the disclaimer, then the setup page and the calendar labels. A list of strings is in `frontend/src/i18n/hi.json` (or `es.json`). Please mark anything that is wrong, unclear or unnatural. Thank you.

Priority keys: `disclaimer.text`, `fever.*`, `setup.*`, `snap.*`, `preview.*`, `header.*`, `rating.*`.

## 5. Devpost rules checklist

- Confirm eligibility (student status and age) in the official rules.
- Check whether AI assistance must be disclosed. The README has a "How AI was used" section; copy it into the Devpost form if needed.
- Submit: abstract (docs/abstract.md), working demo URL, GitHub link, video of 3 minutes or less.
- Category: Patient Experience & Support. Deadline Jan 6, 2027, 10:30 IST; aim for Jan 5.

## 6. WHO FluNet terms

WHO data is generally offered under CC BY 4.0 with extra WHO terms, which require attribution and forbid implying WHO endorsement. This search could not confirm that FluNet itself uses those terms. Before submitting, open https://www.who.int/toolkits/flunet and read its terms page. Attribution already used in the app: "WHO FluNet" with a link on the Sources screen. Suggested full citation: "Global Influenza Surveillance and Response System, World Health Organization. FluNet." If the terms do not allow reuse, switch non-US places to the manual flu level.

## 7. Uptime monitor (keeps the free Render instance awake)

1. Make a free account at UptimeRobot (or similar).
2. Add an HTTP(s) monitor for `https://nadir-yax4.onrender.com/api/v1/health`, interval 5 minutes.
3. Turn on email alerts.

## 8. Before submitting

- Warm the URL, then run `uv run python scripts/check_deployment.py https://nadir-yax4.onrender.com`.
- Re-record snapshots if feeds changed: `scripts/build_snapshots.py`.
- Check the video plays when logged out.
