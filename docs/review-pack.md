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

## 3. Where reviews and feedback go

GitHub Issues is the channel: https://github.com/vinod1rai249-max/nadir/issues/new/choose. It has three forms: clinician review, translation review, tester feedback. The app's Sources screen and the README link to it. Send the matching message below by email, WhatsApp, LinkedIn or in person.

### 3a. Nurse, pharmacist or doctor

> Hi [name], I'm a student building Nadir, a free planning tool for people on chemo. It shows which days of a cycle are likely lowest-immunity, overlays local flu/COVID/RSV levels and weather, and has a one-tap fever plan. It gives no medical advice. Could you spend 5 minutes checking the nadir windows and the fever wording? Demo: https://nadir-yax4.onrender.com/app/ (tap the demo patient). The form is here: https://github.com/vinod1rai249-max/nadir/issues/new/choose (choose Clinician review). May I quote your role, not your name, if you prefer? Thank you.

### 3b. Hindi or Spanish speaker

> Hi [name], could you read the safety text in my app in [Hindi/Spanish]? Open https://nadir-yax4.onrender.com/app/ , switch the language (top right), and read the fever page (red button), the disclaimer and the Setup page. Tell me what is wrong or unnatural here: https://github.com/vinod1rai249-max/nadir/issues/new/choose (choose Translation review). Thank you.

### 3c. Anyone (family, friends, classmates): tester feedback

> Hi [name], I built a small app for a hackathon that helps people on chemo plan their days. Could you try it for 5 minutes (tap the demo patient) and answer 5 short questions? https://github.com/vinod1rai249-max/nadir/issues/new/choose (choose Tester feedback). No personal health information, please. Thank you.

### 3d. Patient or caregiver (only if you know someone)

> Hi [name], would you look at this planning tool and tell me whether it would help you or someone you care for, and what is confusing? Use the demo patient, not your own details: https://nadir-yax4.onrender.com/app/ . You can answer in the form (https://github.com/vinod1rai249-max/nadir/issues/new/choose, Tester feedback) or just by message. May I quote you by first name and role?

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

## 9. If no clinician or native speaker is available (what we did instead)

- The Sources screen now says plainly that nothing has been clinically reviewed and that Spanish and Hindi are machine-translated. The README and abstract say the same.
- Every nadir window cites a public source (CDC, FDA/drug label, Davis's Drug Guide).
- English is always shown beneath Spanish and Hindi on the fever card and the disclaimer.
- Back-translation check (done Dec 26, 2026 by reading each Spanish and Hindi string back into English; not a native-speaker review). The fever threshold, "call now" and "emergency" meaning survived in every safety string. Findings:
  - Hindi "Errands" was "काम-काज" (work or business); changed to "बाहर के काम" (outside tasks).
  - Hindi "regimen" is "कीमोथेरेपी की दवा" (chemo medicine): understandable, but "regimen" is a schedule of drugs. Minor; reviewer may prefer another term.
  - Spanish "Go" is "Adelante" (go ahead). Correct, but "Puedes ir" may read more naturally. Minor.
  - Everything else matched the English meaning.

## 10. Tester feedback (a substitute for clinician or patient quotes)

Send message 3c to 5 or more people (family, friends, classmates). They open the live link, tap the demo patient and answer. Quote them as "tester feedback", never as clinicians or patients unless they are.

> 1. In one sentence, what does this app do? (tests clarity)
> 2. Which day would you pick for a family visit, and why? (tests the calendar)
> 3. What would you do if you felt feverish? Find it. (tests the fever plan)
> 4. Anything confusing, missing or worrying?
> 5. May I quote you by first name and role?

Answers arrive as GitHub issues. Copy the permitted quotes into a table in the README ("What testers said") once you have them.
