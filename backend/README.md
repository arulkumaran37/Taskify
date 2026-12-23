# Taskify Backend (Spring Boot + MySQL)

REST API backend for **Taskify** built with Spring Boot 3.4, Spring Data JPA, Jakarta Validation, and MySQL.

## Requirements

- Java 17 or newer (configured in `pom.xml` as `<java.version>17</java.version>`)
- Maven 3.8+
- MySQL 8+ running locally (default `localhost:3306`)

> If you want to target Java 21 specifically, update `<java.version>17</java.version>` to `21` in `pom.xml`.

## Database Setup

Hibernate (`spring.jpa.hibernate.ddl-auto=update`) automatically creates the `taskify` database (via `createDatabaseIfNotExist=true`) and the `tasks` table on first startup. When the `tasks` table is empty, `DataSeeder` automatically populates 6 sample tasks (one per category).

If you prefer creating the table manually, run `src/main/resources/schema.sql` in MySQL.

## Configuration

Set your MySQL credentials via environment variables (or edit `src/main/resources/application.properties`):

| Variable | Default |
| --- | --- |
| `DB_URL` | `jdbc:mysql://localhost:3306/taskify?createDatabaseIfNotExist=true&useSSL=false&serverTimezone=UTC&allowPublicKeyRetrieval=true` |
| `DB_USERNAME` | `root` |
| `DB_PASSWORD` | *(empty — set via env var)* |
| `PORT` | `8080` |
| `CORS_ORIGINS` | `http://localhost:5173,http://localhost:3000` |

### PowerShell example

```powershell
cd backend
$env:DB_USERNAME="root"
$env:DB_PASSWORD="your_mysql_password"
mvn spring-boot:run
```

Then in a second terminal (project root):

```powershell
npm run dev
```

Vite automatically proxies `/api` requests to `http://localhost:8080`. For production builds or a different backend URL, copy `.env.example` to `.env` and set `VITE_API_URL`.

## REST API Endpoints

Base path: `/api/tasks`

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/tasks` | List all tasks (optional `?status=`, `?important=`, `?category=`, `?search=`) |
| `GET` | `/api/tasks/categories` | List distinct task categories |
| `GET` | `/api/tasks/{id}` | Get a single task by ID |
| `POST` | `/api/tasks` | Create a new task |
| `PUT` | `/api/tasks/{id}` | Update an existing task |
| `PATCH` | `/api/tasks/{id}/toggle-complete` | Toggle `Completed` / `Inprogress` |
| `PATCH` | `/api/tasks/{id}/toggle-important` | Toggle `important` flag |
| `PATCH` | `/api/tasks/{id}/mark-notified` | Mark task due notification as sent |
| `DELETE` | `/api/tasks/{id}` | Move a task to Trash |
| `DELETE` | `/api/tasks/completed` | Move all completed tasks to Trash |
| `GET` | `/api/tasks/trash` | List tasks in Trash |
| `PATCH` | `/api/tasks/{id}/restore` | Restore a task from Trash |
| `PATCH` | `/api/tasks/trash/restore-all` | Restore all tasks from Trash |
| `DELETE` | `/api/tasks/{id}/permanent` | Permanently delete a task |
| `DELETE` | `/api/tasks/trash` | Empty Trash permanently |

### Sample Request Body (`POST /api/tasks`)

```json
{
  "title": "Finalize project proposal",
  "description": "Review slides and send to the team",
  "status": "Inprogress",
  "important": true,
  "category": "Work",
  "dueDate": "2026-12-25",
  "dueTime": "14:30"
}
```
