import { z } from "zod";
import { taskStatus } from "../db/schema.js";

export type NewTask = {
  title: string;
  skillIds: number[];
  assigneeId?: number | undefined;
  subtasks: NewTask[];
};

// strictObject rejects unknown fields, so sending "status" is an error
// instead of being silently ignored
export const newTaskSchema: z.ZodType<NewTask> = z.strictObject({
  title: z.string().trim().min(1, "Title is required"),
  skillIds: z.array(z.int32().positive()).default([]),
  assigneeId: z.int32().positive().optional(),
  // A getter, because a subtask has the same shape as the task it is in
  get subtasks() {
    return z.array(newTaskSchema).default([]);
  },
});

// Values in the URL are always text, so "1" is turned into a number first
export const taskParamsSchema = z.object({
  id: z.coerce.number().pipe(z.int32().positive()),
});

export const taskChangesSchema = z
  .strictObject({
    status: z.enum(taskStatus.enumValues).optional(),
    assigneeId: z.int32().positive().nullable().optional(),
  })
  .refine((changes) => Object.keys(changes).length > 0, "Send a status or an assigneeId to change");

export type TaskChanges = z.infer<typeof taskChangesSchema>;
