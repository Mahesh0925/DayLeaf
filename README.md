# Dayleaf

A personal to-do app built with React, Node.js, Express and MongoDB for the GetFly Technologies React internship assignment. Each account has a private list. The Express API authenticates the user and restricts every task query and write to that account.

![Dayleaf dashboard with task counts, due dates, priorities and search](docs/dashboard.jpg)

## Run locally

Install Node.js 22.13+ or Node.js 24 LTS with npm. From the folder containing `package.json`, run the following commands.

```sh
npm ci
npm run dev
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000) and choose **Create an account**. Enter a name, email and password of 8–128 characters. New accounts start with an empty task list. The screenshots use fictional example data.

This starts the React frontend and Express API together. With no `.env` file, development mode downloads a MongoDB server binary on the first run, starts a local MongoDB instance and persists records in `.data/`. Allow time for the first download. Stop the app with Ctrl+C. Launching it again from the same folder reuses that database. Only run one instance against that folder at a time.

If the binary download is blocked or unsupported on your machine, use an existing MongoDB server as described below. No secret keys or hard-coded login credentials are required.

## Configuration

To use a local MongoDB service or Atlas, copy `.env.example` to `.env` in the project root and set `MONGODB_URI`. On Windows PowerShell use `Copy-Item .env.example .env`. On macOS or Linux use `cp .env.example .env`. Restart after changes. Keep credentials and local data out of Git.

| Variable | Purpose |
| --- | --- |
| `MONGODB_URI` | Optional for combined development. Example for a running MongoDB service is `mongodb://127.0.0.1:27017/dayleaf`. For Atlas, include the database name, allow the app's IP and grant the database user read/write access to that database. |
| `PORT` | Express port. Defaults to 3000. |
| `COOKIE_SECURE` | Defaults to false for local HTTP. Set to true when serving the app over HTTPS. |
| `TEST_MONGODB_URI` | Optional test server URI. Tests use a new, uniquely named database and drop only that database. This setting requires permission to create and drop it. |

### Separate development servers

For live frontend updates, use an existing MongoDB instance and start these commands in two terminals from the repository root.

| Command | Result |
| --- | --- |
| `npm run dev:server` | Starts the Express API with Node's file watcher on port 3000. |
| `npm run dev:client` | Starts React with Vite, usually on port 5173. Open the URL Vite prints. Requests to `/api` are proxied to Express. |

If the API port changes, update the proxy target in `vite.config.js`. The separate API and production commands default to the local MongoDB service at port 27017 when `MONGODB_URI` is unset. That database is independent of the one managed by `npm run dev`.

### Production build

With an existing MongoDB service configured, run these commands after `npm ci`.

```sh
npm run build
npm start
```

Vite builds the frontend into `dist/`. Express serves that build and the API on the same origin. Use HTTPS and secure cookies for a public deployment.

## Using Dayleaf

- **Tasks** — Choose **New task** to enter a title, optional description, priority and due date with time. Select a title or pencil to view and edit the full task. Select the circle to complete or reopen it. Deletion requires confirmation.
- **Overview** — Pending includes every unfinished task. Upcoming includes unfinished tasks with a future deadline. Overdue includes unfinished tasks at or past the deadline. Completed tasks stay out of both deadline views. The progress bar covers the full list.
- **Search and filters** — Search the title and description, choose a status and select a priority. Select the same priority again to clear it. Sort by due date, priority or creation time. Completed tasks appear last.
- **Profile** — Select the account name or settings icon in the sidebar. Edit the name and email or use the Password tab to change the password. On mobile, open the menu first. Sign out from the bottom of the sidebar.

![Dayleaf sign-in screen](docs/sign-in.jpg)

## Implementation

| Location | Responsibility |
| --- | --- |
| `src/main.jsx`, `src/api.js` | Restore the current session and make same-origin API requests. |
| `src/components/` | Account forms, dashboard, task editor, confirmation dialogs and landscape illustration. |
| `src/tasks.js`, `src/styles.css` | Search, sorting, status and local date helpers, plus responsive layouts. |
| `server/index.js`, `server/app.js` | Start MongoDB and Express connections, configure middleware and indexes, handle API errors and serve React. |
| `server/accounts.js` | Registration, login, session checks, account updates, password changes and logout. |
| `server/tasks.js` | Validate task fields and enforce owner-scoped reads and writes with the MongoDB Node driver. |
| `tests/` | API integration tests using Supertest and MongoDB, plus unit tests for task views. |

### Private accounts and tasks

1. The API normalizes email addresses and enforces a unique database index. Node's scrypt hashes each password with an independent random salt. Authentication endpoints have rate limits.
2. After registration or login the browser receives a random session ID in an HttpOnly, SameSite cookie. MongoDB stores the token digest, user ID, account version and expiry. The server verifies expiry on every authenticated request. A TTL index cleans up old sessions. Signing out revokes the session. A password change invalidates older sessions.
3. The API derives `ownerId` from the authenticated user. Zod rejects extra input fields, including a client-supplied owner. List queries include the owner ID. Single-task reads, edits, completion changes and deletion match both the task ID and the owner ID in one database operation. A missing task and a task belonging to someone else both return HTTP 404.
4. React receives only the signed-in account's tasks and applies search and filters in memory. Dates travel as ISO timestamps and MongoDB stores UTC instants. The UI uses the browser's local time zone. There is no admin, sharing or assignment route.

### API reference

Send JSON for requests that have a body. Keep the session cookie returned by login or registration. The UI uses the same origin for all requests.

| Method and path | Input or result |
| --- | --- |
| POST `/api/auth/register` | name, email, password. Creates a signed-in account. |
| POST `/api/auth/login` | email, password. Returns the public account fields. |
| POST `/api/auth/logout` | Clears the active session. |
| GET / PATCH `/api/me` | Read profile or update name and email together. |
| PATCH `/api/me/password` | currentPassword, newPassword. Rotates the session. |
| GET / POST `/api/tasks` | List own tasks or create with title, description, priority and dueAt. Use an empty string for no description. |
| GET / PATCH / DELETE `/api/tasks/:id` | Read, change or delete one owned task. PATCH accepts one or more task fields, including the boolean completed. |

## Verification

```sh
npm test
```

The default test suite launches a temporary MongoDB process. It does not use the application's database. The first run needs network access for the MongoDB binary unless it is cached or a test server URI is configured.

The tests cover unauthenticated requests, two-account isolation, forged owner fields, create/read/update/delete, completion and reopening, input validation, duplicate email, profile changes, password changes, session revocation, search, sorting and local due dates.

For a manual privacy check, register one account in a normal browser window and another in a private window. Create a task in the first account, then refresh the second account. Its list stays empty. In the second window, visiting the first account's task API URL returns 404. The automated test also checks cross-account edits, completion and deletion.
