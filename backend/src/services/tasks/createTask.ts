import { db, type Transaction } from "../../db/index.js";
import { skills, tasks, taskSkills } from "../../db/schema.js";
import { SkillDetectionError, TaskRuleError } from "../../errors.js";
import type { Task } from "../../types.js";
import type { NewTask } from "../../validation/tasks.js";
import { checkDeveloperHasSkills } from "../developers/developers.js";
import { detectSkills } from "../detectSkills.js";

type CreatedTask = Task & {
  skillIds: number[];
  subtasks: CreatedTask[];
};

export async function createTask(newTask: NewTask): Promise<CreatedTask> {
  await validateSkillAndAssignee(newTask);
  await fillMissingSkills(newTask);
  validateSubtaskSkillsAgainstParent(newTask);

  return db.transaction((tx) => insertTask(tx, newTask, null));
}

// Checks the task and all its subtasks before anything is saved
// that they have valid skill and developer assigned
async function validateSkillAndAssignee(newTask: NewTask): Promise<void> {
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

async function fillMissingSkills(newTask: NewTask): Promise<void> {
  const flatTasks = flattenTasks(newTask); // gives all task an id and their parent id and returns a flat list, still keeps a reference to the task
  const tasksWithoutSkills = flatTasks.filter(({ task }) => task.skillIds.length === 0);
  if (tasksWithoutSkills.length === 0) return;

  let detectedSkills: Map<number, number[]>;
  try {
    detectedSkills = await detectSkills(
      flatTasks.map(({ id, parentId, task }) => ({
        id,
        parentId,
        title: task.title,
        skillIds: task.skillIds,
      })),
    );
  } catch (error) {
    console.error("Skill detection failed:", error); // the real reason, for us
    throw new SkillDetectionError(
      "Could not detect the skills. Please try again, or choose them yourself.",
    );
  }
  // using the response from the llm, we assign it to the relevant task by their id
  for (const { id, task } of tasksWithoutSkills) {
    task.skillIds = detectedSkills.get(id) ?? [];
  }

  // throw an error for the first task that still doesnt have a skill
  const unmatched = tasksWithoutSkills.find(({ task }) => task.skillIds.length === 0);
  if (unmatched) {
    throw new TaskRuleError(
      `No matching skills found for "${unmatched.task.title}". Please choose them yourself.`,
      newTask,
    );
  }
}

type FlatTask = { id: number; parentId: number | null; task: NewTask };

// Puts the task and all its subtasks in one flat list, numbered 1, 2, 3...
// Each one keeps its parent's number, so Gemini can see which task it belongs to
function flattenTasks(
  task: NewTask,
  parentId: number | null = null,
  flatTasks: FlatTask[] = [],
): FlatTask[] {
  const id = flatTasks.length + 1;
  flatTasks.push({ id, parentId, task });

  for (const subtask of task.subtasks) flattenTasks(subtask, id, flatTasks);

  return flatTasks;
}

// A subtask can only need skills that its parent also has
function validateSubtaskSkillsAgainstParent(newTask: NewTask): void {
  function check(parent: NewTask) {
    for (const subtask of parent.subtasks) {
      const hasExtraSkill = subtask.skillIds.some((skillId) => !parent.skillIds.includes(skillId));
      if (hasExtraSkill) {
        throw new TaskRuleError(
          `"${subtask.title}" needs a skill that "${parent.title}" doesn't have. ` +
            "Add it to the parent, or choose the subtask's skills yourself.",
          newTask, // the whole task, so the form can show the skills Gemini chose
        );
      }

      check(subtask); // then check its own subtasks
    }
  }

  check(newTask);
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
