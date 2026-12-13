# Autopsy 🔍

**AI-first project management application that detects silent project failure.**

## 🎯 The Problem

Most projects don't fail dramatically — they fail silently. Tasks sit untouched for days. Status updates become theater. Progress reports look great on paper while the project slowly dies. By the time anyone notices, it's too late.

Traditional project management tools show you **what's happening**. Autopsy shows you **what's going wrong**.

## 💡 What is Autopsy?

Autopsy is an intelligent project management tool that uses AI to proactively identify risks in your projects before they become critical issues. Instead of waiting for deadlines to be missed, Autopsy continuously monitors your project's vital signs and alerts you to problems while there's still time to fix them.

## 🔬 How It Works

Autopsy analyzes task patterns and behaviors to detect:

- **🚨 Stagnation** — Tasks that haven't been touched in days, silently blocking progress
- **🎭 Fake Progress** — Status updates that look good but mask underlying problems
- **🔄 Status Flapping** — Tasks bouncing between states, indicating confusion or scope issues
- **⏰ Overdue Creep** — Deadlines slipping without acknowledgment

When risks are detected, Autopsy uses LLM-powered analysis (Llama 3.3) to generate actionable insights — not just "Task X is late" but "Here's why this matters and what you should do about it."

## 🆚 Why Not Just Use Jira/Asana/Trello?

| Traditional Tools | Autopsy |
|-------------------|---------|
| Show task status | Detect hidden problems |
| Reactive (you check for issues) | Proactive (issues find you) |
| Manual progress tracking | AI-powered pattern detection |
| Dashboard overload | Focused risk signals |
| "Everything looks fine" | "Here's what's actually happening" |

Traditional tools are great at organizing work. Autopsy is built to **protect your project from silent failure**.

## ✨ Key Features

- **AI-Powered Risk Detection** — Automatically identifies project risks using pattern analysis
- **LLM Insights** — Get AI-generated explanations and recommendations, not just alerts
- **Risk Timeline** — See how project health evolves over time
- **Priority-Aware Severity** — Critical tasks get appropriately urgent risk scores
- **Team Load Analysis** — Factors in workload when assessing risk severity

## 📁 Project Structure

```
autopsy/
├── client/     # React frontend (Vite + Tailwind CSS)
├── server/     # Express.js backend (Node.js + MongoDB)
```

## 🚀 Getting Started

```bash
git clone https://github.com/priyaaaa70/Autopsy.git
cd Autopsy
```

See individual README files for setup and technical details:
- [Client README](./client/README.md)
- [Server README](./server/README.md)

## 🧪 Testing

The server has an API test suite: 102 tests in 9 files, built with Node's built-in test runner (`node:test`) and [Supertest](https://github.com/ladjs/supertest). The tests send real HTTP requests to the Express app. Each test file starts its own in-memory MongoDB ([mongodb-memory-server](https://github.com/typegoose/mongodb-memory-server)), so you do not need a database, a `.env` file or a Groq key.

```bash
cd server
npm install
npm test
```

> The first run downloads a MongoDB binary (about 100 MB). Later runs use the cached copy.

| File | What it covers |
|------|----------------|
| `tests/errors.test.js` | JSON error responses (400 / 401 / 404 / 422), invalid ObjectIds, the JWT middleware |
| `tests/auth.test.js` | Login, current user, user lookup limited to project co-members |
| `tests/refresh.test.js` | Refresh cookie settings, token refresh, refresh-token rotation, logout |
| `tests/security.test.js` | Same answer for unknown accounts and wrong passwords (login, forgot-password), rate limits on login, registration, password reset and reset emails |
| `tests/projects.test.js` | Project CRUD, validation, member management (including no duplicate members), admin-only delete, cleanup of tasks and risks |
| `tests/tasks.test.js` | Task CRUD, validation, permissions, clearing fields on update, status changes, `OVERDUE` and `STATUS_FLAPPING` risk rules, cross-project delete protection |
| `tests/stagnation.test.js` | Stagnation detection when risks are read, parallel reads, stable severity, automatic resolution, dismissed risks |
| `tests/risks.test.js` | Members-only access to risk and insight endpoints, resolving risks, the risk score |
| `tests/roles.test.js` | Admin / project admin / member permissions for tasks and members, protection of the project owner |

The tests do not send real emails or call the LLM. Registration is tested for validation only, and the insight tests use projects whose result does not need Groq.

## 🤖 AI Development Experience (Code0)

I used **Code0** during development, mainly to review, debug and test the code. For every change, the AI explained the problem first. Then the result was checked with tests, not taken on trust.

1. **Code review of the whole repository.** Code0 checked the code against the assignment requirements and listed the issues.
   - **How it helped:** it found bugs that were not visible in normal use. For example, request validation never ran on the project and task routes, because the `validate` middleware came before the validator arrays. It also found that the task status values were different in the model, the constants file and the validators.
   - **Outcome:** a ranked list of the issues, which became the plan for the fixes below.

2. **Validation and status values.** The fix moved the validators before `validate`. All status, priority, role and risk-type values now come from `utils/constants.js`. The validators now match what the React client sends (`memberEmail`, an empty `dueDate`, assignee IDs).
   - **Verification:** the validators were run against the exact request bodies that the client forms send.
   - **Outcome:**
     - Status updates on overdue tasks no longer return 500. The cause was that `OVERDUE` was missing from the `RiskSignal` model.
     - Completed tasks no longer get risk signals. The cause was a comparison of `"done"` with `"Done"`.

3. **A global error handler.** It added `middlewares/error.middleware.js`. Every error is now sent as JSON in the `ApiResponse` shape:
   - Malformed JSON and invalid ObjectIds give 400.
   - Mongoose validation errors give 400.
   - Duplicate keys give 409.
   - Production does not show the details of 500 errors.

   It also removed the separate `try/catch` blocks in the controllers, which had sent raw error messages.
   - **Verification:** real HTTP requests for each error type, in development mode and in production mode.
   - **Outcome:** the client always receives a readable error message, not an HTML page from Express.

4. **Security fixes.** Before these fixes:
   - Any logged-in user could read or resolve another project's risks.
   - Any logged-in user could start LLM insight generation for any project.
   - Any logged-in user could look up the email of any other user.
   - A project admin could delete tasks in another project.

   The fixes added a shared `getProjectForMember` check, scoped the task delete to the project in the URL, and removed child data when a task or project is deleted.
   - **Verification:** end-to-end requests with two users in separate projects, against a real MongoDB.
   - **Outcome:** users who are not members get 404, and the test suite covers each case.

5. **The test suite.** It wrote the first 55 tests of the suite above.
   - **Verification:** the task tests were also run against the old code, from before the fixes. 6 of 15 tests failed there. So the tests detect the original bugs, and do not only pass on the new code.
   - **Outcome:** `npm test` checks the main workflows in about 7 seconds.

## 👤 Author

**Priya Agrawal**

## 📄 License

ISC License
