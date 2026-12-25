import { eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { developers, skills, tasks, taskSkills } from "../../db/schema.js";

type TaskDetails = typeof tasks.$inferSelect & {
  assignee: typeof developers.$inferSelect | null;
  skills: (typeof skills.$inferSelect)[];
  subtasks: TaskDetails[];
};

// every task once, in one flat list (subtasks are not nested yet)
async function fetchTasks() {
  // get all the tasks first, the assignee name and their skills names
  const rows = await db
    .select({task: tasks, assignee: developers, skill: skills })
    .from(tasks)
    .leftJoin(developers, eq(tasks.assigneeId, developers.id)) // get the name of the developer from their id
    .leftJoin(taskSkills, eq(tasks.id, taskSkills.taskId)) // what skill does the task need? we only get the id
    .leftJoin(skills, eq(taskSkills.skillId, skills.id)) // using the id from above, get the skill name
    .orderBy(tasks.id, skills.id)
  
  // go through each task and add it to the map. if we see the same task again we add the skill
  const tasksById = new Map<number, TaskDetails>();
  for (const row of rows) {
    // have we seen this task already?
    let task = tasksById.get(row.task.id);

    // no: add it, with empty lists for now
    if (!task) {
      task = { ...row.task, assignee: row.assignee, skills: [], subtasks: [] };
      tasksById.set(task.id, task);
    }

    // add this row's skill to the task
    if (row.skill) task.skills.push(row.skill);
  }

  return [...tasksById.values()];
}

export async function getAllTasks() {
  const allTasks = await fetchTasks();
  return buildTaskTree(allTasks, null);
}

export async function getTaskById(id: number) {
  const allTasks = await fetchTasks();
  const task = allTasks.find((task) => task.id === id);
  if (!task) return undefined;

  return { ...task, subtasks: buildTaskTree(allTasks, task.id) };
}

// a recursive call where we pass the parentId as null first to get the top-level tasks.
// then for each of them we filter and get the tasks that have the previous task as their parentId
// until the task is not a parent of another task (base case)
function buildTaskTree(allTasks: TaskDetails[], parentId: number | null): TaskDetails[] {
  return allTasks
    .filter((task) => task.parentId === parentId)
    .map((task) => ({ ...task, subtasks: buildTaskTree(allTasks, task.id) }));
}
