# Problem statement: Nadir, Winter Immunity Planner for Chemo Patients

CodeTheCure Winter Hackathon (Devpost), category Patient Experience & Support. Deadline Jan 6, 2027, 10:30 IST.

> **Pitch:** Nadir predicts your low-immunity days after chemo, overlays local flu season and cold weather, and shows which days are safe for errands, visits and travel this winter.

Extracted from [docs/BLUEPRINT.md](../docs/BLUEPRINT.md) (Summary, Problem, Target users). Full blueprint with diagram: [nadir-blueprint.pdf](nadir-blueprint.pdf).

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

