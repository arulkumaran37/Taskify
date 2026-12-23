# Taskify

A full-stack task manager built with **React**, **Spring Boot**, **MySQL**, and optional local AI via **Ollama**. Organize tasks with categories, priority flags, subtasks, due-date countdowns, Trash recovery, and local AI helpers that never auto-modify your data.

## Screenshots

Save 4 screenshots in `docs/screenshots/` and uncomment the image tags below:

<!--
### Dashboard
![Taskify Dashboard](docs/screenshots/dashboard.png)

### Natural Language Quick Add
![AI Quick Add](docs/screenshots/quick-add.png)

### AI Task Breakdown & Subtasks
![AI Task Breakdown](docs/screenshots/breakdown.png)

### Plan My Day
![Plan My Day](docs/screenshots/plan-my-day.png)
-->

## Features

- Create, edit, duplicate (copies subtasks as not done), share, and move tasks to **Trash** (restore or delete permanently)
- Subtask checklists with inline add, rename, tick, delete, and progress counts (e.g. `2/5`); ticking all subtasks never auto-completes the parent task
- Single category per task (`Work`, `Personal`, `Study`, `Health`, `Finance`, `Errands`, or custom) with sidebar counts and filter pills
- Search, status/priority/category filters, and sort by newest or due date
- **Today & overdue** dashboard section, slim status strip, due-date countdowns, and browser reminder notifications
- Dashboard **Overview** charts: completed per week (rolling 4 weeks) and overdue status breakdown
- Unsaved-changes protection on the task modal plus confirmation dialogs and Undo toasts for Trash actions
- Optional Google Sign-In profile page (Firebase Authentication)

### Local AI features (Ollama)

All AI endpoints are behind provider interfaces so you can swap providers later. They validate model output strictly and never save changes automatically.

- **Natural language quick add** (`POST /api/ai/parse-task`): Type a sentence like `"submit report Friday 5pm, important, work"` to open the create form pre-filled with title, short grounded description (max 150 chars), category, priority, date, and time. Uses a 14-day calendar lookup table and handles time-without-date in Java.
- **AI task breakdown** (`POST /api/ai/tasks/{id}/breakdown`): Suggests 4–6 editable subtasks. Nothing is saved until you confirm, and existing subtasks are never overwritten without asking (**Add to existing** vs **Replace existing**).
- **Plan my day** (`POST /api/ai/plan-day`): Read-only ordering of overdue, today, and next 3 days' incomplete tasks with a one-line reason per task.

## Tech Stack

- **Frontend:** React 19, Vite, Tailwind CSS v4, React Router, React Icons, React Toastify
- **Backend:** Java 17+, Spring Boot 3.4, Spring Data JPA, Hibernate, Jakarta Validation
- **Database:** MySQL 8+ (H2 in-memory for integration tests)
- **Local AI:** Ollama (`/api/chat` with structured JSON schema, `think: false`, `temperature: 0`, 60s timeout)
- **Auth:** Firebase Authentication (Google Sign-In)

## Project Structure

```text
taskify/
├── src/        # React frontend
├── backend/    # Spring Boot + MySQL REST API & tests
└── docs/       # Optional README screenshots
```

## Running Locally

### 1. Environment variables

Copy `.env.example` to `.env` in the project root and fill in your Firebase web config if you want Google Sign-In on the Profile page:

```powershell
Copy-Item .env.example .env
```

`.env` is gitignored. Never commit real credentials.

### 2. Ollama (optional, for AI features)

Install Ollama and pull the default model (or set `OLLAMA_MODEL` to another installed model):

```powershell
ollama pull qwen3.5:4b
```

Core task features work normally even if Ollama is stopped.

### 3. Start the backend

Make sure MySQL is running on `localhost:3306`. On startup, Hibernate creates the `taskify` database and tables (`tasks`, `subtasks`), and `DataSeeder` inserts 6 sample tasks if `tasks` is empty.

Default settings in `backend/src/main/resources/application.properties` use username `root` and read the password from `DB_PASSWORD`:

```powershell
cd backend
$env:DB_PASSWORD="your_mysql_password"
mvn spring-boot:run
```

Optional overrides: `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `PORT`, `CORS_ORIGINS`, `OLLAMA_BASE_URL`, `OLLAMA_MODEL`, `OLLAMA_TIMEOUT_SECONDS`.

### 4. Start the frontend

Open a second terminal at the project root:

```powershell
npm install
npm run dev
```

Vite serves the app at `http://localhost:5173` and proxies `/api` requests to `http://localhost:8080`.

## Running Tests

Backend tests include unit tests, mocked `@WebMvcTest` controller tests, and a non-transactional H2 JPA integration test (`TaskSubtaskIntegrationTest`) — no MySQL or Ollama required:

```powershell
cd backend
mvn test
```

## API Overview

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/tasks` | List active tasks (`?status=`, `?important=`, `?category=`, `?search=`) |
| `GET` | `/api/tasks/categories` | List distinct categories |
| `GET` | `/api/tasks/{id}` | Get one task with subtasks |
| `POST` | `/api/tasks` | Create a task |
| `PUT` | `/api/tasks/{id}` | Update a task |
| `POST` | `/api/tasks/{id}/duplicate` | Duplicate a task and copy subtasks as not done |
| `PATCH` | `/api/tasks/{id}/toggle-complete` | Toggle task status |
| `PATCH` | `/api/tasks/{id}/toggle-important` | Toggle important flag |
| `PATCH` | `/api/tasks/{id}/mark-notified` | Mark due notification sent |
| `DELETE` | `/api/tasks/{id}` | Move a task to Trash |
| `DELETE` | `/api/tasks/completed` | Move all completed tasks to Trash |
| `GET` | `/api/tasks/trash` | List tasks in Trash |
| `PATCH` | `/api/tasks/{id}/restore` | Restore a task from Trash |
| `PATCH` | `/api/tasks/trash/restore-all` | Restore all tasks from Trash |
| `DELETE` | `/api/tasks/{id}/permanent` | Permanently delete a task (and its subtasks) |
| `DELETE` | `/api/tasks/trash` | Empty Trash permanently |
| `POST` | `/api/tasks/{taskId}/subtasks` | Add a subtask |
| `PUT` | `/api/tasks/{taskId}/subtasks?mode=replace\|append` | Save edited subtasks |
| `PATCH` | `/api/tasks/{taskId}/subtasks/{subtaskId}` | Rename or tick a subtask |
| `DELETE` | `/api/tasks/{taskId}/subtasks/{subtaskId}` | Delete a subtask |
| `POST` | `/api/ai/parse-task` | Parse natural language task text (saves nothing) |
| `POST` | `/api/ai/tasks/{id}/breakdown` | Suggest 4–6 subtasks (saves nothing) |
| `POST` | `/api/ai/plan-day` | Suggest day order with reasons (read-only) |

## Notes

- Google Sign-In currently handles the Profile page; the `/api/tasks` and `/api/ai` endpoints are open for local use. Adding token verification and per-user task scoping is a planned next step.
