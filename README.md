<p align="center">
  <img src="client/public/autopsy-mark.svg" alt="Autopsy logo" width="96" height="96">
</p>

<h1 align="center">Autopsy</h1>

<p align="center">
  <strong>AI-first project management application that detects silent project failure.</strong>
</p>

<p align="center">
  🌐 <strong>Live app:</strong> <a href="https://autopsy-client-xi.vercel.app">autopsy-client-xi.vercel.app</a>
  · <strong>API:</strong> <a href="https://autopsy-three.vercel.app">autopsy-three.vercel.app</a>
</p>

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

When risks are detected, Autopsy uses LLM-powered analysis (GPT-OSS 120B on Groq) to generate actionable insights — not just "Task X is late" but "Here's why this matters and what you should do about it."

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

## 🎬 Demo

A walkthrough of sign-in, the dashboard, project boards, task creation and the risk monitor:

[▶ Watch the demo video](docs/demo/autopsy-demo.mp4)

<video src="docs/demo/autopsy-demo.mp4" controls muted width="100%"></video>

### Screenshots

| | |
|---|---|
| ![Login](docs/demo/01-login.png)<br>**Sign in** | ![Dashboard](docs/demo/02-dashboard.png)<br>**Dashboard** — risk score per project, breakdown and alerts |
| ![Projects](docs/demo/03-projects.png)<br>**Projects** — search and filter | ![Project board](docs/demo/04-project-board.png)<br>**Project board** — tasks by status, live risk score |
| ![Add task](docs/demo/05-add-task.png)<br>**Add task** — priority, due date, assignees | ![Risks](docs/demo/06-risks.png)<br>**Risk monitor** — timeline, signals and top at-risk tasks |
| ![Settings](docs/demo/07-settings.png)<br>**Settings** | |

## 📁 Project Structure

```
autopsy/
├── client/     # React frontend (Vite + Tailwind CSS)
├── server/     # Express.js backend (Node.js + MongoDB)
```

## 🏗️ Architecture

Autopsy is a MERN application: a React single-page app talks to an Express REST API, which stores data in MongoDB and calls an LLM (GPT-OSS 120B on Groq) to explain project risks.

```mermaid
flowchart LR
    subgraph Browser["Browser — React SPA (Vite)"]
        Pages["Pages<br/>Dashboard · Projects · Risks · Settings"]
        Auth["AuthProvider + useAuth()"]
        Api["services/api.js<br/>Axios + token refresh"]
        Pages --> Auth
        Pages --> Api
        Auth --> Api
    end

    subgraph Server["Express API (Node.js)"]
        MW["Middleware<br/>CORS · JSON · cookies · JWT · rate limits · validation"]
        Ctrl["Controllers"]
        Svc["Services<br/>risk evaluator · insights · LLM"]
        Err["Global error handler"]
        MW --> Ctrl --> Svc
        Ctrl -. errors .-> Err
    end

    DB[("MongoDB<br/>Mongoose")]
    LLM["Groq API<br/>openai/gpt-oss-120b"]
    Mail["SMTP (Gmail)<br/>verification & reset emails"]

    Api -- "REST /api/*<br/>Bearer token + refresh cookie" --> MW
    Ctrl --> DB
    Svc --> DB
    Svc --> LLM
    Ctrl --> Mail
```

### Request pipeline

Every API request passes through the same steps, in this order (`server/src/app.js`):

1. **Database connection.** It is reused across requests, which also works on serverless hosts.
2. **CORS** for the frontend URL, with credentials, so cookies are sent.
3. **JSON body parser and cookie parser.**
4. **Router**, then per route:
   1. `verifyJWT` (protected routes)
   2. a rate limiter (auth and insight routes)
   3. `express-validator` rules
   4. `validate`
5. **Controller.** It checks project membership and role, then uses models and services.
6. **404 handler, then the global error handler.** Every error, including validation, auth, invalid IDs and rate limits, returns JSON in the same `ApiResponse` shape:

   ```json
   { "statusCode": 422, "data": null, "message": "...", "success": false, "errors": [] }
   ```

### Backend layers

| Layer | Folder | Responsibility |
|-------|--------|----------------|
| Routes | `routes/` | URL → middleware chain → controller |
| Middleware | `middlewares/` | JWT auth, rate limits, validation result, 404 and error handling |
| Validators | `validators/` | Request body rules (`express-validator`) |
| Controllers | `controllers/` | HTTP handling, membership and role checks, responses |
| Services | `services/` | Risk detection, insight caching, LLM calls |
| Models | `models/` | Mongoose schemas and indexes |
| Utils | `utils/` | Shared constants (statuses, roles, risk types), errors, cookies, mail, project access |

### Data model

```mermaid
erDiagram
    USER ||--o{ PROJECT : "owns"
    USER }o--o{ PROJECT : "is a member (role)"
    PROJECT ||--o{ TASK : "has"
    USER ||--o{ TASK : "owns / is assigned"
    PROJECT ||--o{ RISK_SIGNAL : "has"
    TASK ||--o{ RISK_SIGNAL : "raises"
    PROJECT ||--o| INSIGHT : "cached AI insight"

    USER {
        string username
        string email
        string password "bcrypt hash"
        string refreshToken "current token, rotated on refresh"
    }
    PROJECT {
        string name
        date deadline
        string status "pending | active | completed | archived"
        array members "user + role: admin | project_admin | member"
        date risksEvaluatedAt
    }
    TASK {
        string title
        string status "Todo | In Progress | Done"
        string priority "Low | Medium | High | Critical"
        date dueDate
        number statusChanges
        date lastActivityAt
    }
    RISK_SIGNAL {
        string type "STAGNATION | STATUS_FLAPPING | OVERDUE"
        number severity "1-5"
        string status "open | acknowledged | resolved"
        boolean autoResolved
    }
    INSIGHT {
        string insight "LLM text"
        number lastRiskCount
        date generatedAt
    }
```

All allowed values (statuses, priorities, roles, risk types) are defined once, in `server/src/utils/constants.js`.

### Roles

| Action | Admin | Project admin | Member |
|--------|:-----:|:-------------:|:------:|
| View the project, its tasks and risks; change task status | ✓ | ✓ | ✓ |
| Create, edit and delete tasks; add members | ✓ | ✓ | |
| Remove members | ✓ | plain members only | |
| Change roles; edit or delete the project | ✓ | | |

The project owner cannot be removed, and the owner's role cannot be changed. The client hides controls that the user's role does not allow. The server enforces the same rules.

### Risk detection and AI insights

The rule-based risk engine is in `services/taskRiskEvaluator.js`. It checks each task against three rules:

| Signal | Raised when |
|--------|-------------|
| `STAGNATION` | an open task has had no activity for more than 3 days |
| `STATUS_FLAPPING` | the task's status has changed 3 or more times |
| `OVERDUE` | an open task is past its due date |

- **Severity** is a whole number from 1 to 5. It is based on:
  - task priority
  - how long the problem has lasted
  - how many open tasks the owner has
  - how many rules the same task triggers
- **Re-running:** the evaluator can run any number of times. It recomputes severity from the task each time, so repeated runs do not raise it.
- **Auto-resolution:** when a stagnation or overdue condition ends, its signal is resolved automatically.
- **Dismissals:** a risk that a user resolves is not raised again until the task has new activity.

```mermaid
sequenceDiagram
    participant UI as React client
    participant API as Express API
    participant Eval as Risk evaluator
    participant DB as MongoDB
    participant LLM as Groq (GPT-OSS 120B)

    UI->>API: PATCH task status / PUT task
    API->>DB: save task
    API->>Eval: evaluateTaskRisk(task)
    Eval->>DB: create / update / resolve risk signals

    UI->>API: GET project risks (Risks page)
    API->>Eval: refresh project (at most every 5 min)
    Note over Eval,DB: atomic claim on risksEvaluatedAt,<br/>so parallel requests check only once
    Eval->>DB: re-check every task (this is how stagnation is found)
    API-->>UI: risks, risk score, timeline

    UI->>API: GET /api/insights/:projectId
    API->>DB: open risk signals + cached insight
    alt cache valid (same risks, under 10 min old)
        API-->>UI: cached insight
    else
        API->>LLM: prompt with the open risk signals
        LLM-->>API: summary, patterns, 3 actions
        API->>DB: store insight
        API-->>UI: new insight
    end
```

**Why risks are checked when they are read:** stagnation means that *nothing happened* to a task, so no task update can trigger the check. Instead, the project is re-checked when its risks are read, at most once per 5 minutes. This works on serverless hosting, where no background job runs.

### Authentication

| Token | Lifetime | Stored in | Sent as |
|-------|----------|-----------|---------|
| Access token (JWT) | `ACCESS_TOKEN_EXPIRY` (15 minutes in `.env.example`) | the client's `localStorage` | `Authorization: Bearer` header |
| Refresh token (JWT) | `REFRESH_TOKEN_EXPIRY` (7 days in `.env.example`) | an `httpOnly` cookie, which JavaScript cannot read | cookie on `POST /api/auth/refresh-token` |

- **Rotation:** each refresh issues a new refresh token, and the old one stops working.
- **Expired access token:** the Axios interceptor gets a 401, refreshes the token *once* (requests that fail at the same moment share that one refresh), then retries the request.
- **Logout:** clears both cookies and invalidates the refresh token on the server.
- **Email verification:** login requires a verified email. Registration sends the link, and if that email cannot be sent the account is removed so the user can register again. Resending the link does not need a login.
- **Protection:**
  - Login, forgot-password and resend-verification give the same answer whether or not an account exists. Login reports an unverified email only after the password is correct.
  - The auth routes are rate limited.
  - Passwords are hashed with bcrypt.

### Deployment

- **API:** deployed as a Vercel serverless function (`server/vercel.json`). In production, Express trusts the proxy, so rate limits apply per real client IP. The auth cookies use `SameSite=None; Secure`, because the frontend runs on a different domain.
- **Client:** a static Vite build (`npm run build` → `client/dist`). Any static host can serve it. Set `VITE_API_URL` to the API URL.
- **Fresh data without WebSockets:** serverless functions cannot keep a connection open, so the client polls while the tab is visible (`client/src/hooks/usePolling.js`): the project page every 15 s, the Risk Monitor every 30 s, the Dashboard and Projects list every 60 s, and once more when the tab regains focus.

## 🚀 Getting Started

```bash
git clone https://github.com/priyaaaa70/Autopsy.git
cd Autopsy
```

See individual README files for setup and technical details:
- [Client README](./client/README.md)
- [Server README](./server/README.md)

## 🧪 Testing

The server has an API test suite: 111 tests in 10 files, built with Node's built-in test runner (`node:test`) and [Supertest](https://github.com/ladjs/supertest). The tests send real HTTP requests to the Express app. Each test file starts its own in-memory MongoDB ([mongodb-memory-server](https://github.com/typegoose/mongodb-memory-server)), so you do not need a database, a `.env` file or a Groq key.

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
| `tests/verification.test.js` | Login blocked until the email is verified, the verification link, no leftover account when the email fails, resending without a login, no refresh for unverified users |
| `tests/refresh.test.js` | Refresh cookie settings, token refresh, refresh-token rotation, logout |
| `tests/security.test.js` | Same answer for unknown accounts and wrong passwords (login, forgot-password), rate limits on login, registration, password reset and reset emails |
| `tests/projects.test.js` | Project CRUD, validation, member management (including no duplicate members), admin-only delete, cleanup of tasks and risks |
| `tests/tasks.test.js` | Task CRUD, validation, permissions, clearing fields on update, status changes, `OVERDUE` and `STATUS_FLAPPING` risk rules, cross-project delete protection |
| `tests/stagnation.test.js` | Stagnation detection when risks are read, parallel reads, stable severity, automatic resolution, dismissed risks |
| `tests/risks.test.js` | Members-only access to risk and insight endpoints, resolving risks, the risk score |
| `tests/roles.test.js` | Admin / project admin / member permissions for tasks and members, protection of the project owner |

The tests do not send real emails or call the LLM. Registration is tested for validation only, and the insight tests use projects whose result does not need Groq.

## 🤖 AI Development Experience (Code0)

I used **Code0** for most of the build. It is listed as co-author in the git history. I used it in three ways:

- **Generate code** from my requirements.
- **Review the code and find bugs.**
- **Explain a problem and plan a design** before I wrote the code.

| What I decided and did myself | What Code0 did |
|---|---|
| **The product idea:** a tool that finds projects that fail silently, not a tool that only shows task status. | Wrote the first version of the models, controllers, routes and React pages from my requirements. |
| **The risk rules:** stagnation, fake progress, status flapping and overdue creep, and the re-check when risks are read. | Reviewed the whole repository and listed the bugs, ranked by how serious they are. |
| **The deployment:** I set up MongoDB Atlas and the two Vercel projects, set the environment variables, and fixed the `bad auth` and CORS errors by reading the runtime logs. | Explained errors and compared designs before any code was written. |

For every change, Code0 explained the problem first. A fix was accepted only after a test or a real request showed that it worked. It was not taken on trust.

1. **The first version of the app.** I gave the requirements and the four risk types. Code0 generated the Express API (auth, projects, tasks, risk signals, AI insights) and the React client (login, dashboard, projects, project board, risks, settings).
   - **How it helped:** I got a full working version quickly, and I could spend my time on the rules and the review.
   - **Outcome:** a first version that task 2 then checked.

2. **Code review and security fixes.** Code0 checked the whole repository against the assignment requirements and listed the issues.
   - **How it helped:** it found problems that are not visible in normal use:
     - Any logged-in user could read or resolve another project's risks.
     - Any logged-in user could start LLM insight generation for any project.
     - Any logged-in user could look up the email of any other user.
     - A project admin could delete tasks in another project.
   - **The fix:** a shared `getProjectForMember` check, task delete scoped to the project in the URL, and removal of child data when a task or project is deleted.
   - **Verification:** end-to-end requests with two users in separate projects, against a real MongoDB.
   - **Outcome:** users who are not members get 404, and the test suite covers each case.

3. **Validation, status values and a global error handler.**
   - **The bugs found:**
     - Request validation never ran on the project and task routes, because the `validate` middleware came before the validator arrays.
     - The status values were different in the model, the constants file and the validators.
     - `OVERDUE` was missing from the `RiskSignal` model, so status updates on overdue tasks returned 500.
     - Completed tasks got risk signals, because `"done"` was compared with `"Done"`.
   - **The fix:** validators now run first. All status, priority, role and risk-type values come from `utils/constants.js`. A new `middlewares/error.middleware.js` sends every error as JSON in the `ApiResponse` shape: 400 for bad JSON, invalid ObjectIds and Mongoose validation errors, 409 for duplicate keys, and no details for 500 errors in production.
   - **Verification:** the validators were run against the exact request bodies that the client forms send, and real HTTP requests were made for each error type.
   - **Outcome:** the client always receives a readable error message, not an HTML page from Express.

4. **Planning stagnation detection for serverless hosting.** Stagnation means that *nothing happened* to a task, so no task update can start the check. A background job does not work on Vercel. Code0 helped me compare the options. The design we chose re-checks a project when its risks are read, at most once per 5 minutes.
   - **How it helped:** it explained the limits of serverless hosting, and it wrote the evaluator so that it is idempotent. A repeated check does not create duplicate risks. It also resolves risks automatically when the cause is gone.
   - **Verification:** `tests/stagnation.test.js` covers parallel reads, stable severity, automatic resolution and dismissed risks.
   - **Outcome:** stagnation is detected without a background job.

5. **The test suite.** Code0 wrote the first 55 tests of the suite above.
   - **Verification:** the task tests were also run against the old code, from before the fixes. 6 of 15 tests failed there. So the tests detect the original bugs, and do not only pass on the new code.
   - **Outcome:** `npm test` checks the main workflows in about 7 seconds.

## 👤 Author

**Priya Agrawal**

## 📄 License

ISC License
