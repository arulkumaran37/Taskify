# Taskify

A full-stack task manager built with **React**, **Spring Boot**, and **MySQL**. Create, organize, filter, and track tasks with categories, priority flags, due-date countdowns, and browser notifications.

## Features

- Create, edit, duplicate, share, and move tasks to a Trash bin (restore or delete permanently)
- Mark tasks as completed or important
- Assign a category (`Work`, `Personal`, `Study`, `Health`, `Finance`, `Errands`, or custom)
- Filter by status, priority, or category, search by text, and sort by newest or due date
- Due date/time countdown timers and browser reminder notifications
- Dashboard summary with task counts, weekly completion chart, overdue breakdown, and completion progress
- Optional Google Sign-In profile page (Firebase Authentication)
- Automatic sample task seeding when the database is empty

## Tech Stack

- **Frontend:** React 19, Vite, Tailwind CSS v4, React Router, React Icons, React Toastify
- **Backend:** Java 17+, Spring Boot 3.4, Spring Data JPA, Hibernate, Jakarta Validation
- **Database:** MySQL 8+
- **Auth:** Firebase Authentication (Google Sign-In)

## Project Structure

```text
taskify/
├── src/        # React frontend
└── backend/    # Spring Boot + MySQL REST API
```

## Running Locally

### 1. Start the backend

Make sure MySQL is running on `localhost:3306`. On startup, Hibernate creates the `taskify` database and `tasks` table, and `DataSeeder` inserts 6 sample tasks if the table is empty.

Default database settings in `backend/src/main/resources/application.properties` use username `root` and read the password from `DB_PASSWORD` (override with `DB_URL`, `DB_USERNAME`, and `DB_PASSWORD` environment variables).

```powershell
cd backend
$env:DB_PASSWORD="your_mysql_password"
mvn spring-boot:run
```

The API runs at `http://localhost:8080/api/tasks`.

### 2. Start the frontend

Open a new terminal in the project root:

```powershell
npm install
npm run dev
```

Vite serves the app at `http://localhost:5173` and proxies `/api` requests to `http://localhost:8080`.

## API Overview

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/tasks` | List tasks (supports `?status=`, `?important=`, `?category=`, `?search=`) |
| `GET` | `/api/tasks/categories` | List distinct categories |
| `GET` | `/api/tasks/{id}` | Get one task |
| `POST` | `/api/tasks` | Create a task |
| `PUT` | `/api/tasks/{id}` | Update a task |
| `PATCH` | `/api/tasks/{id}/toggle-complete` | Toggle task status |
| `PATCH` | `/api/tasks/{id}/toggle-important` | Toggle important flag |
| `PATCH` | `/api/tasks/{id}/mark-notified` | Mark due notification sent |
| `DELETE` | `/api/tasks/{id}` | Move a task to Trash |
| `DELETE` | `/api/tasks/completed` | Move all completed tasks to Trash |
| `GET` | `/api/tasks/trash` | List tasks in Trash |
| `PATCH` | `/api/tasks/{id}/restore` | Restore a task from Trash |
| `PATCH` | `/api/tasks/trash/restore-all` | Restore all tasks from Trash |
| `DELETE` | `/api/tasks/{id}/permanent` | Permanently delete a task |
| `DELETE` | `/api/tasks/trash` | Empty Trash permanently |

## Notes

- Google Sign-In currently handles the profile page; the `/api/tasks` endpoints are open for local use. Adding token verification and per-user task scoping is a planned next step.
