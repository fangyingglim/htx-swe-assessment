import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";
import type { NewTask } from "./validation/tasks.js";

// The request is well formed, but it breaks a rule of the app
export class TaskRuleError extends Error {
  // The new task with the skills Gemini chose, so the form can show them
  task?: NewTask;

  constructor(message: string, task?: NewTask) {
    super(message);
    this.task = task;
  }
}

// Gemini failed or was too slow. The request was fine, so trying again may work
export class SkillDetectionError extends Error {}

// Express sends every error thrown in a route here
export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof ZodError) {
    const details = error.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    }));
    res.status(400).json({ error: "Invalid request", details });
    return;
  }

  if (error instanceof TaskRuleError) {
    res.status(422).json({ error: error.message, task: error.task }); // task is left out if undefined
    return;
  }

  if (error instanceof SkillDetectionError) {
    res.status(503).json({ error: error.message });
    return;
  }

  // express.json() could not parse the body
  if (error instanceof SyntaxError && "body" in error) {
    res.status(400).json({ error: "Request body is not valid JSON" });
    return;
  }

  console.error(error);
  res.status(500).json({ error: "Something went wrong" });
};
