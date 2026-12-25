import { pgTable, pgEnum, integer, text, timestamp, primaryKey, type AnyPgColumn } from "drizzle-orm/pg-core";
// since we dont have many tables, we dont have to create individual files for them for now

export const developers = pgTable('developers', {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    name: text().notNull(),
})

export const skills = pgTable('skills', {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    name: text().notNull().unique(),
})

// a developer can have many skills and a skill can belong to many developers, so w can keep track of what skills a developer has
// a join table (instead of an array of ids) lets postgres enforce the foreign keys
export const developerSkills = pgTable('developer_skills', {
    developerId: integer('developer_id').notNull().references(() => developers.id),
    skillId: integer('skill_id').notNull().references(() => skills.id),
}, (table) => [
    primaryKey({ columns: [table.developerId, table.skillId] }), // makes the pair unique, which is what stops a developer from having Backend twice.
])

export const taskStatus = pgEnum('task_status', ['to_do', 'in_progress', 'in_review', 'done'])

export const tasks = pgTable('tasks', {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    title: text().notNull(),
    status: taskStatus().notNull().default('to_do'),
    assigneeId: integer('assignee_id').references(() => developers.id),
    // null = top-level task, otherwise the id of the task this is a subtask of
    // AnyPgColumn: the table references itself, so typescript can't infer the type
    parentId: integer('parent_id').references((): AnyPgColumn => tasks.id),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

// a task may require one or more skills, and one skill can be required by many other tasks
// this helps us keep track of what skills a task requires
// another many-many r/s
export const taskSkills = pgTable('task_skills', {
    taskId: integer('task_id').notNull().references(() => tasks.id),
    skillId: integer('skill_id').notNull().references(() => skills.id),
}, (table) => [
    primaryKey({ columns: [table.taskId, table.skillId] }),
])
