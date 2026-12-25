import express from "express";
import { sql } from "drizzle-orm";
import { db } from "./db/index.js";
import { developersRouter } from "./routes/developers.js";
import { skillsRouter } from "./routes/skills.js";
import { tasksRouter } from "./routes/tasks.js";
import { errorHandler } from "./errors.js";

export const app = express();

app.use(express.json());

app.get("/health", async (_req, res) => {
  await db.execute(sql`select 1`);
  res.json({ status: "ok" });
});

app.use("/skills", skillsRouter);
app.use("/developers", developersRouter);
app.use("/tasks", tasksRouter);

// Must come last, so it catches errors from every route above
app.use(errorHandler);
