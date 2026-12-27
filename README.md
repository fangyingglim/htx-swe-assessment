# Task Assignment

An app for creating tasks, breaking them into subtasks, and assigning them to developers who have the right skills.

- **Frontend:** TypeScript, React
- **Backend:** TypeScript, Node.js, Express
- **Database:** PostgreSQL, using Drizzle
- **Skill detection:** Google Gemini

# Getting started

You only need Docker, with Docker Compose 2.24 or newer.

### 1. Add a Gemini API key (optional)

When a task is created without skills, the app asks Gemini which ones it needs. Without a key, everything else still works, but you have to choose the skills yourself.

```bash
cp backend/.env.example backend/.env
```

Then create a free key in [Google AI Studio](https://aistudio.google.com/apikey) and set it as `GEMINI_API_KEY` in `backend/.env`.
In this assessment I provided the API key I use in the email.

### 2. Start the app

```bash
docker compose up --build
```

Open http://localhost:8080 once the backend logs `API listening`. The tables, developers and skills are created automatically.

The API is available at http://localhost:8080/api, for example http://localhost:8080/api/tasks.

If port 8080 or 5433 is already in use, change the number on the left under `ports` in `docker-compose.yml`.

### 3. Stop the app

```bash
docker compose down
```

Your tasks are kept for next time.

To stop the app **and delete all its data**, add -v:

```bash
docker compose down -v
```

# Development

### 1. Start the database

From the project root:

```bash
docker compose up -d --wait db
```

This runs Postgres in the background and waits until it is ready, so the migrations don't start too early.

### 2. Start the backend

If you don't have a `backend/.env` yet, create it with `cp backend/.env.example backend/.env`. Then, from the project root:

```bash
cd backend
npm install
npm run db:migrate
npm run db:seed
npm run dev
```

`db:migrate` creates the tables, and `db:seed` adds the developers and skills from the brief. You only need them the first time.

The API runs on http://localhost:3000. Check it with `GET /health`. To view the tables visually, run `npx drizzle-kit studio`.

### 3. Start the frontend

In a second terminal, from the project root:

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173.

### Running the tests

After `npm install` in both folders, from the project root:

```bash
npm test --prefix backend
npm test --prefix frontend
```

The backend tests use a fake database and a fake Gemini, so neither is needed. `docker compose build` also runs the tests, and stops if one fails.

### Changing the schema

1. Edit `backend/src/db/schema.ts`
2. From `backend`, run `npm run db:generate -- --name describe_the_change` e.g. `npm run db:generate -- --name add_due_date`
3. Read the new SQL file in `backend/drizzle/`
4. Run `npm run db:migrate`

# System design

## Overview

```mermaid
flowchart LR
  Browser -->|localhost:8080| nginx
  subgraph Docker Compose
    nginx["frontend (nginx)"] -->|/api| Backend["backend (Express)"]
    Backend --> Database[("db (PostgreSQL)")]
  end
  Backend -->|tasks with missing skills| Gemini
```

nginx sends the built React files to the browser, and passes every request starting with `/api` to the backend. The browser only talks to one address, so CORS isn't needed. During development, Vite's proxy does the same job.

The containers start in order: the database, then the backend, then the frontend. When the backend starts, it creates any missing tables and adds the developers and skills if they aren't there yet.

## Database

There are three main tables (`developers`, `skills` and `tasks`) and two join tables (`developer_skills` and `task_skills`).

- A developer can have many skills, and a skill can belong to many developers.
- A task can require many skills, and a skill can be required by many tasks.
- A task has at most one assignee, and a developer can be assigned many tasks.
- A task can have many subtasks, and a subtask has one parent.

**developers**

| Column | Type | Notes |
|---|---|---|
| `id` | integer | Primary key |
| `name` | text | Required |

**skills**

| Column | Type | Notes |
|---|---|---|
| `id` | integer | Primary key |
| `name` | text | Required, unique |

**tasks**

| Column | Type | Notes |
|---|---|---|
| `id` | integer | Primary key |
| `title` | text | Required |
| `status` | enum | `to_do` (default), `in_progress`, `in_review` or `done` |
| `assignee_id` | integer | Refers to `developers.id`. Empty if nobody is assigned |
| `parent_id` | integer | Refers to `tasks.id`. Empty for a top-level task |
| `created_at` | timestamp with time zone | Set automatically |

**developer_skills**: the skills each developer has

| Column | Type | Notes |
|---|---|---|
| `developer_id` | integer | Refers to `developers.id` |
| `skill_id` | integer | Refers to `skills.id` |

**task_skills**: the skills each task requires

| Column | Type | Notes |
|---|---|---|
| `task_id` | integer | Refers to `tasks.id` |
| `skill_id` | integer | Refers to `skills.id` |

In both join tables, the two columns together are the primary key, so the same pair can't be saved twice.

## Backend

A request goes through three layers in `backend/src`:

| Layer | Folder | Job |
|---|---|---|
| Routes | `routes/` | Receive the request and send the response |
| Validation | `validation/` | Check that the request has the right shape |
| Services | `services/` | Apply the rules and query the database |

Errors from any layer are turned into a response in `errors.ts`.

## Skill identification (LLM)

When a task is created, the backend:

1. Checks the skills and assignees that were chosen.
2. Checks if the task or any subtask, at any level, has no skills. If they all have skills, Gemini isn't needed.
3. Sends the titles of the task and all its subtasks to Gemini in one request, with the skills already chosen and the list of skills from the database.
4. Checks that the answer has the right format and only uses skill IDs from the database.
5. Checks that every subtask only needs skills that its parent also has.
6. Saves the task and its subtasks in one transaction.

If Gemini fails, takes longer than 10 seconds or finds no matching skill, nothing is saved. The user is asked to choose the skills themselves, and the form keeps what they entered.

If Gemini answers but the task is refused, the response also has the task with the skills Gemini chose. The form shows them, so the user only needs to fix the one that was refused.

The code is in `services/detectSkills.ts` and `services/tasks/createTask.ts`.

## Frontend

There are two pages: the task list (`/`) and the form for creating a task (`/tasks/new`). The code is in `frontend/src`:

| Folder or file | Job |
|---|---|
| `pages/` | Load the data and keep the state of each page |
| `components/` | The parts of a page, such as a task row or the assignee dropdown |
| `helpers/` | Small functions, such as checking if a developer has every skill |
| `api.ts` | All requests to the backend |

**Subtasks use recursion.** `TaskRow` shows a task and then a `TaskRow` for each subtask. `TaskFields` does the same in the form, so both work at any depth.

**The form keeps the whole task in one state,** with its subtasks nested inside. This is the same shape the API expects, so it is sent as it is.

# API

The paths below are the backend's own paths.
- **With Docker:** requests go through nginx, which uses `/api` to tell them apart from pages. For example, `/tasks` is at `http://localhost:8080/api/tasks`.
- **During development:** you can call the backend directly, for example `http://localhost:3000/tasks`.

| Method | Path | What it does |
|---|---|---|
| `GET` | `/skills` | List all skills |
| `GET` | `/developers` | List all developers with their skills |
| `GET` | `/tasks` | List all top-level tasks, with their subtasks nested inside |
| `GET` | `/tasks/:id` | Get one task, with its subtasks |
| `POST` | `/tasks` | Create a task and its subtasks |
| `PATCH` | `/tasks/:id` | Change a task's status, assignee or both |
| `GET` | `/health` | Check that the API can reach the database |

### Create a task

`POST /tasks`

```json
{
  "title": "Build profile page",
  "skillIds": [1, 2],
  "assigneeId": 3,
  "subtasks": [{ "title": "Upload picture", "skillIds": [1] }]
}
```

Only `title` is required. `subtasks` can be nested to any depth. If `skillIds` is left out or empty, Gemini chooses the skills.

### Update a task

`PATCH /tasks/1`

```json
{ "status": "in_progress", "assigneeId": 3 }
```

Send only the fields to change. `"assigneeId": null` removes the assignee.

### Errors

| Status | Meaning | Example |
|---|---|---|
| `400` | The request has the wrong shape | The title is missing |
| `404` | The task does not exist | `GET /tasks/999` |
| `422` | The request breaks a rule | Assigning a Backend task to a developer without that skill |
| `503` | The skills could not be detected | Gemini is too slow, or there is no API key |

```json
{ "error": "Alice does not have all the skills this task requires" }
```

If a new task is refused after Gemini chose its skills, the `422` response also has a `task` with those skills filled in. It has the same shape as the request, and nothing is saved.

# Libraries used

| Library | Why |
|---|---|
| React | Required |
| Vite | Starts quickly, and its proxy avoids CORS during development |
| React Router | Gives the task list and the form their own URLs, so refreshing and the back button work |
| MUI | Ready-made, accessible tables, dropdowns and dialogs, so I could focus on how the app works. It needs Emotion for its styles |
| Express | Small and widely used, and enough for an API with a few endpoints |
| Drizzle | Typed queries and migrations, while staying close to SQL |
| `pg` | The PostgreSQL driver that Drizzle uses to connect |
| Zod | Checks nested requests and gives the TypeScript types from the same schema |
| `@google/genai` | Google's official library for Gemini. It can ask for an answer in a fixed JSON format |
| `tsx` | Runs TypeScript directly during development |
| Vitest | Runs the unit tests. It supports TypeScript without extra setup, and can replace the database and Gemini with fakes |

I also used nginx to serve the built frontend. It is small, and it passes `/api` requests to the backend.

# Decisions and assumptions I made

> SKILLS
- i decided to link skills and developers through a join table. an array would make the skill check simpler, but postgres can't enforce foreign keys inside an array. With join tables, the database rejects skills that don't exist and duplicates.
- one task has one assignee. if a task has more than 1 skill required and the developer doesnt have them, the task can be broken down. task that needs two people can be split into subtasks
- to make validation easier, i decided that you can only assign a task if a skill is specified. if the edit task comes in next time, i think it can be changed


> TASKS
- subtasks are stored in task table. they have the same properties as tasks, so a separate table would repeat every column. There is no limit on nesting for now.
- a task cannot be created if it doesnt have skills defined. this is because skills can't be added after a task is created, so without any, there would be nothing to check a developer against. If the llm fails to fill in the skill in the backend, the user has to choose the skills themselves.
- i assume that a subtask can only require skills that its parent also has, which the assessment details doesnt cover. the limitation is that a parent with both Frontend and Backend subtasks can only be assigned to someone with both skills, such as Carol. It can also be left unassigned, while Alice and Bob are assigned to the subtasks. This rule also applies to the skills the llm chooses, so the user may have to add a skill to the parent.
- all or none of the task are saved, since we do not have an edit page yet. 
- i assume that if a subtask is reopened, the parent task is too. 
- `GET /tasks` loads all tasks and nests them in code. This is simple and uses one query, but a large number of tasks would need pagination.
- `GET /tasks/:id` also loads all tasks, then picks the one it needs. This reuses the same code. With a lot of data, I would use a recursive query to load only that task and its subtasks.
- when filling in skills by the llm, the llm answers with skill ids in our skill bank, and the backend checks them. It can only choose from the skills in the database, and an answer in the wrong format is rejected.


# Next steps

With more time, I would add:

- **Editing a task,**: it doesnt make sense to create and view task, only, there should be a edit function. but this would make things a bit more complicated as according to the requirements, if a task's skill is changed we need to validate if the current assignee fulfils the skill requirements. if the task was edited from done to to-do, we need to make sure the parent is back to undone too etc.
