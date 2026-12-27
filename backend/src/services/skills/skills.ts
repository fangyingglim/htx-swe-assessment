import { db } from "../../db/index.js";
import { skills } from "../../db/schema.js";

export async function getSkills() {
  return db.select().from(skills).orderBy(skills.id);
}
