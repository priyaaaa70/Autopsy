# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Every member of a project team uses Autopsy to manage their own work. They create, track and move tasks through Todo → In Progress → Done, and they all see the project's risks. Risk detection is a safety net the whole team shares, not a separate tool for managers.

Inside a project, people hold one of three roles:

- **Admin**: full control. Edits or deletes the project and changes member roles.
- **Project admin**: manages tasks, adds members and removes plain members.
- **Member**: views the project and changes task status.

## Product Purpose

Projects rarely fail dramatically; they fail silently. Tasks sit untouched, statuses bounce around and deadlines slip without anyone saying so. Autopsy watches a project's tasks for these patterns and raises them as risk signals while there is still time to act. It then explains in plain language what the risks mean and what to do about them.

Success: a team learns about a stalled, unstable or overdue piece of work from Autopsy, before a missed deadline tells them.

## Positioning

Two parts make one promise, and neither is the pitch on its own:

1. **Detection of what is *not* happening.** Rules flag the following without anyone having to report a problem:
   - **Stagnation**: an open task with no activity for more than 3 days.
   - **Status flapping**: a task's status has changed 3 or more times.
   - **Overdue work**: an open task past its due date.
2. **An explanation of those risks.** An LLM turns the open signals into:
   - a short health summary
   - the patterns it sees
   - three concrete corrective actions

   The explanation is grounded only in the detected signals. The prompt forbids inventing causes, people or timelines.

A conventional task tracker shows what is happening. Autopsy shows what is going wrong.

## Operating Context

- **Projects:** each has a name, description, deadline, status (pending / active / completed / archived) and a member list with roles.
- **Tasks:** each has a title, description, priority (Low / Medium / High / Critical), optional due date, assignees and status. Changing a task's status is the main day-to-day action, and every member can do it.
- **Risk Monitor:** shows each project's risk score, its open and resolved signals, a 30-day risk timeline and the top at-risk tasks. Members can resolve (dismiss) a risk.
- **AI insight:** generated on request per project. It is cached for 10 minutes, or until the set of open risks changes.
- **Accounts:** email-and-password sign-up with email verification, password reset by email, and a session that refreshes itself.

## Capabilities and Constraints

- **Stack (binding):** MERN.
  - MongoDB with Mongoose
  - Express on Node.js
  - React (Vite, Tailwind CSS)

  It must stay on this stack.
- **LLM:** GPT-OSS 120B through the Groq API. It needs a Groq key and costs quota, so it is rate-limited.
- **How risks are checked:**
  - when a task changes;
  - when a project's risks are read, at most once every 5 minutes per project. The API runs on serverless hosting, so there are no background jobs.
- **Terminology:**
  - *Risk signal*: one detected problem on one task.
  - *Severity*: a whole number from 1 to 5.
  - *Risk score*: a project-level number from 0 to 100. Higher is worse; it is not a health score and not a percentage.
  - *AI insight*: the LLM explanation of a project's open risks.
- **Not built (must not be claimed):**
  - real-time collaboration or push updates. Pages poll instead: the project page every 15 seconds, the Risk Monitor every 30, the Dashboard and Projects list every 60, and all of them when the tab regains focus. Call it "auto-refresh", not "real-time".
  - notifications outside the app
  - the "fake progress" detection mentioned in early docs
  - a working "Remember me" option

## Brand Commitments

- **Name:** "Autopsy". The forensic metaphor of examining what went wrong is intentional and stays.
- **Mark:** the "A" mark at `client/public/autopsy-mark.svg` (violet-to-indigo gradient) is the product's mark and favicon. It replaced the earlier skull logo in December 2026, at the user's request.

## Evidence on Hand

- **What exists:**
  - a working application with an API test suite (`server/tests/`, run with `npm test`)
  - README documentation of the architecture and features
- **What does not exist:** real users, customer quotes, testimonials, usage numbers or case studies. Future work must not invent any of these. Demo data is synthetic.

## Product Principles

1. **Surface what is missing, not only what happened.** Finding a problem must never depend on someone noticing and reporting it.
2. **Every alert explains itself and points to an action.** A risk without a reason and a next step is noise.
3. **Built for the whole team.** Every member sees the risks. Roles control who manages, not who is informed.
4. **Signal over noise.** Signals are deduplicated and resolve themselves when the problem ends. A dismissed risk stays dismissed until the task changes again.

## Accessibility & Inclusion

The target is WCAG 2.2 AA. It is a goal to work toward, not a blocker for other work. Known gaps from the December 2026 audit are tracked in `.impeccable/audit/`.
