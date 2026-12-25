import { Router } from "express";
import { createTask } from "../services/tasks/createTask.js";
import { getAllTasks, getTaskById } from "../services/tasks/getTasks.js";
import { updateTask } from "../services/tasks/updateTask.js";
import { newTaskSchema, taskChangesSchema, taskParamsSchema } from "../validation/tasks.js";

export const tasksRouter = Router();

tasksRouter.post("/", async (req, res) => {
  const newTask = newTaskSchema.parse(req.body);
  const created = await createTask(newTask);
  res.status(201).json(created);
});

tasksRouter.get("/", async (_req, res) => {
  const allTasks = await getAllTasks();
  res.json(allTasks);
})

tasksRouter.get("/:id", async (req, res) => {
  const { id } = taskParamsSchema.parse(req.params);

  const task = await getTaskById(id);
  if (!task) {
    res.status(404).json({ error: `Task ${id} does not exist` });
    return;
  }

  res.json(task);
});

tasksRouter.patch("/:id", async (req, res) => {
  const { id } = taskParamsSchema.parse(req.params);
  const changes = taskChangesSchema.parse(req.body);

  const task = await updateTask(id, changes);
  if (!task) {
    res.status(404).json({ error: `Task ${id} does not exist` });
    return;
  }

  res.json(task);
});
