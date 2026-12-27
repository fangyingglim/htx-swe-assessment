import type { developers, skills, tasks } from "./db/schema.js";

// What a row from each table looks like.
// Drizzle works these out from the schema, so they can't get out of date
export type Developer = typeof developers.$inferSelect;
export type Skill = typeof skills.$inferSelect;
export type Task = typeof tasks.$inferSelect;

// What detectSkills needs to know about each task. The tasks aren't saved yet, so these ids are our own numbering
export type SkillDetectionTask = {
  id: number;
  parentId: number | null; // null = top-level task
  title: string;
  skillIds: number[]; // empty = Gemini needs to choose them
};
