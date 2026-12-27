import { eq } from "drizzle-orm";
import { db, type Transaction } from "../../db/index.js";
import { tasks } from "../../db/schema.js";
import { TaskRuleError } from "../../errors.js";
import type { TaskChanges } from "../../validation/tasks.js";
import { checkDeveloperHasSkills } from "../developers/developers.js";
import { getTaskById } from "./getTasks.js";

export async function updateTask(id: number, changes: TaskChanges) {
  const task = await getTaskById(id);
  if (!task) return undefined;

  if (changes.assigneeId) {
    await checkDeveloperHasSkills(changes.assigneeId, task.skills.map((skill) => skill.id));
  }

  await db.transaction(async (tx) => {
    // Lock this task, so nobody else can change it until we finish
    await tx.select().from(tasks).where(eq(tasks.id, id)).for("update");

    if (changes.status === "done") await checkSubtasksAreDone(tx, id);

    await tx.update(tasks).set(changes).where(eq(tasks.id, id));

    if (changes.status && changes.status !== "done") await reopenParents(tx, task.parentId);
  });

  return getTaskById(id);
}

// Only the direct subtasks need checking, because each of them
// could only be marked as done if its own subtasks were done
async function checkSubtasksAreDone(tx: Transaction, taskId: number) {
  const subtasks = await tx.select().from(tasks).where(eq(tasks.parentId, taskId));

  const allDone = subtasks.every((subtask) => subtask.status === "done");
  if (!allDone) throw new TaskRuleError("All subtasks must be done before this task can be done");
}

// if a task status is updated (and doesnt include done), we need to check its parent
// to check if we need to reopen the parent, because a parent task cannot be done if its substasks are not completed
async function reopenParents(tx: Transaction, parentId: number | null) {
  if (!parentId) return;

  const [parent] = await tx.select().from(tasks).where(eq(tasks.id, parentId)).for("update");
  if (!parent || parent.status !== "done") return;

  await tx.update(tasks).set({ status: "in_progress" }).where(eq(tasks.id, parentId));
  await reopenParents(tx, parent.parentId);
}
