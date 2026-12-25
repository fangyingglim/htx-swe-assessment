# Task Assignment

An app for creating tasks, breaking them into subtasks, and assigning them to developers who have the right skills.

- **Backend:** TypeScript, Node.js, Express
- **Database:** PostgreSQL, using Drizzle

# Getting started

## First time set up

### 1. database 

Make sure you have Docker and Node.js installed.

From the project root, start Postgres in Docker:

```bash
docker compose up -d --wait
```

This runs Postgres in the background and waits until it is ready, so the migrations don't start too early.

Then install the packages and create the tables:
```bash
cd backend
npm install
cp .env.example .env
npm run db:migrate
```
### 2. seed the data

add the developers and skills from the brief:

```bash
cd backend
npm run db:seed
```
to view the tables visually, run `npx drizzle-kit studio`

### 3. start backend

```bash
cd backend
npm run dev
```
The API runs on http://localhost:3000. Check it with `GET /health`.


### 4. others - changing the schema
1. Edit `backend/src/db/schema.ts`
2. From `backend`, run `npm run db:generate -- --name describe_the_change` e.g. `npm run db:generate -- --name add_due_date`
3. Read the new SQL file in `backend/drizzle/`
4. Run `npm run db:migrate`

# System design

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

# API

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

Only `title` is required. `subtasks` can be nested to any depth.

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

```json
{ "error": "Alice does not have all the skills this task requires" }
```

# Libraries used

| Library | Why |
|---|---|
| Express | Small and widely used, and enough for an API with a few endpoints |
| Drizzle | Typed queries and migrations, while staying close to SQL |
| `pg` | The PostgreSQL driver that Drizzle uses to connect |
| Zod | Checks nested requests and gives the TypeScript types from the same schema |
| `tsx` | Runs TypeScript directly during development |

# Decisions and assumptions I made

**Skills are linked through join tables, not stored as an array of IDs.** An array would make the skill check simpler, but PostgreSQL can't enforce foreign keys inside an array. With join tables, the database rejects skills that don't exist and duplicates.

**A task has one assignee, who must have every skill it requires.** The brief says "a Developer with the Skill(s) required". Work that needs two people can be split into subtasks.

**A task can only be assigned during creation if its skills are chosen.** Otherwise there is nothing to check the developer against. It can be assigned later instead.

**Subtasks are stored in the `tasks` table.** They have the same properties as tasks, so a separate table would repeat every column. There is no limit on nesting.

**A task and its subtasks are saved in one transaction.** If one fails, none of them are saved.

**Reopening a subtask also reopens its parents if they are done.** The brief only says when a task can become done. I wanted a done task to always mean that its subtasks are done too. Reopening never goes down to the subtasks, because finished work is still finished.

**Subtasks can only be added when the task is created,** as the brief describes. The schema would support adding them later.

**`GET /tasks` loads all tasks and nests them in code.** This is simple and uses one query, but a large number of tasks would need paging.
