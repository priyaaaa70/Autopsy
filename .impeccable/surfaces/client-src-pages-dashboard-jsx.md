---
version: 1
slug: "client-src-pages-dashboard-jsx"
primary_target: "client/src/pages/Dashboard.jsx"
related_targets: ["client/src"]
---

Scope: the whole Autopsy web app (dashboard, projects, project detail, risk monitor, settings, auth). Visitor mode: Operate.

Audience and job: every project team member, checking what is quietly going wrong across their projects and acting on it.
Constraints: real data only (no trend chart, no Tasks/Team/Analytics pages, no notification bell; nothing the API cannot supply). "A" mark replaces the skull. WCAG 2.2 AA is the goal.

## Direction contract

THESIS: A calm lavender workspace where risk is the only loud thing. Refuses the dark ops-console look and the generic grey SaaS admin: colour is spent on risk states and pastel summaries, never on chrome.

OWN-WORLD: Lavender-white canvas, white rounded cards (18-20px) with soft offset violet-tinted shadows, hairline lilac borders. Violet primary (#7c3aed), lavender selected states. Pastel summary tiles (lavender, mint, peach, sky) with coloured line icons. Risk palette: rose/red high, amber/orange medium, green healthy, violet flapping. Manrope throughout, heavy headings.

STORY: The member sees their greeting, four real totals, then which project is most at risk, what kind of risks exist, the specific alerts, and that project's task board; one click reaches any project or the risk monitor.

FIRST VIEWPORT: Left sidebar with "A" mark, lavender pill for the active item, feature card at the foot. Main: large "Good morning, {name}!" greeting; Risk Monitor callout top right (open risks across projects, arrow to /risks); four pastel stat tiles; row of Project Risk Overview (bars per project), Risk Breakdown donut, Risk Alerts list; task board for the riskiest project below.

FORM: Pinned reference dashboard, applied as an app-wide system. seed: none (pinned) "make the application UI like the picture (for reference)"

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
