import { db, type Transaction } from "../../db/index.js";
import { skills, tasks, taskSkills } from "../../db/schema.js";
import { SkillDetectionError, TaskRuleError } from "../../errors.js";
import type { Task } from "../../types.js";
import type { NewTask } from "../../validation/tasks.js";
import { detectSkills } from "../detectSkills.js";
import { checkDeveloperHasSkills } from "../developers.js";

type CreatedTask = Task & {
  skillIds: number[];
  subtasks: CreatedTask[];
};

export async function createTask(newTask: NewTask) {
  await checkNewTask(newTask);
  await fillMissingSkills(newTask); // before the transaction, because it can take seconds

  // One transaction, so either the whole tree is saved or none of it
  return db.transaction((tx) => insertTask(tx, newTask, null));
}

// Checks the task and all its subtasks before anything is saved
async function checkNewTask(newTask: NewTask) {
  const allSkills = await db.select().from(skills);
  const skillsIdList = allSkills.map((skill) => skill.id);

  async function check(task: NewTask) {
    const unknownSkillId = task.skillIds.find((skillId) => !skillsIdList.includes(skillId));
    if (unknownSkillId) throw new TaskRuleError(`Skill ${unknownSkillId} does not exist`);

    // if the task/subtask has an assignee, the skill for the task has to be defined
    if (task.assigneeId) {
      if (task.skillIds.length === 0) {
        throw new TaskRuleError("Choose the required skills before assigning a developer");
      }
      // then, the developer needs to possess the skill for the task
      await checkDeveloperHasSkills(task.assigneeId, task.skillIds);
    }

    for (const subtask of task.subtasks) await check(subtask);
  }

  await check(newTask);
}

// Asks Gemini for the skills of every task that has none, in one request.
// Skills can't be added later, so nothing is saved if a task still has none
async function fillMissingSkills(newTask: NewTask) {
  const tasksWithoutSkills = findTasksWithoutSkills(newTask);
  if (tasksWithoutSkills.length === 0) return;

  let detectedSkillIds: number[][];
  try {
    detectedSkillIds = await detectSkills(tasksWithoutSkills.map((task) => task.title));
  } catch (error) {
    console.error("Skill detection failed:", error); // the real reason, for us
    throw new SkillDetectionError(
      "Could not detect the skills. Please try again, or choose them yourself.",
    );
  }

  tasksWithoutSkills.forEach((task, index) => {
    const skillIds = detectedSkillIds[index] ?? [];
    if (skillIds.length === 0) {
      throw new TaskRuleError(`No matching skills found for "${task.title}". Please choose them yourself.`);
    }
    task.skillIds = skillIds;
  });
}

// Returns the task and any subtasks, at every level, that have no skills
function findTasksWithoutSkills(task: NewTask): NewTask[] {
  const found: NewTask[] = [];

  if (task.skillIds.length === 0) found.push(task);

  for (const subtask of task.subtasks) {
    found.push(...findTasksWithoutSkills(subtask));
  }

  return found;
}

// Saves a task, then calls itself for each subtask.
// The parent goes first because its subtasks need its id.
async function insertTask(
  tx: Transaction,
  newTask: NewTask,
  parentId: number | null,
): Promise<CreatedTask> {
  const [task] = await tx
    .insert(tasks)
    .values({ title: newTask.title, assigneeId: newTask.assigneeId, parentId })
    .returning();
  if (!task) throw new Error("Could not insert task");

  const skillIds = [...new Set(newTask.skillIds)]; // remove duplicates, e.g. [1, 2, 2] -> [1, 2], because each pair can only be saved once
  if (skillIds.length > 0) {
    await tx.insert(taskSkills).values(skillIds.map((skillId) => ({ taskId: task.id, skillId })));
  }

  const subtasks: CreatedTask[] = [];
  for (const subtask of newTask.subtasks) {
    subtasks.push(await insertTask(tx, subtask, task.id));
  }

  return { ...task, skillIds, subtasks };
}
