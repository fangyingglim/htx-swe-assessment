import { eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { developers, developerSkills, skills } from "../../db/schema.js";
import { TaskRuleError } from "../../errors.js";

type DeveloperWithSkills = {
  id: number;
  name: string;
  skills: { id: number; name: string }[];
};

export async function getDevelopers() {
  // One row per developer and skill, so Carol appears twice
  const rows = await db
    .select({ id: developers.id, name: developers.name, skill: skills })
    .from(developers)
    .leftJoin(developerSkills, eq(developerSkills.developerId, developers.id))
    .leftJoin(skills, eq(skills.id, developerSkills.skillId))
    .orderBy(developers.id, skills.id);

  // Group the rows so each developer appears once, with a list of skills
  const developersById = new Map<number, DeveloperWithSkills>();
  for (const row of rows) {
    let developer = developersById.get(row.id);
    if (!developer) {
      developer = { id: row.id, name: row.name, skills: [] };
      developersById.set(row.id, developer);
    }
    // skill is null when the developer has no skills
    if (row.skill) developer.skills.push(row.skill);
  }

  return [...developersById.values()];
}

// A developer can only take a task if they have every skill it requires
export async function checkDeveloperHasSkills(developerId: number, requiredSkillIds: number[]) {
  const [developer] = await db.select().from(developers).where(eq(developers.id, developerId));
  if (!developer) throw new TaskRuleError(`Developer ${developerId} does not exist`);

  const rows = await db
    .select({ skillId: developerSkills.skillId })
    .from(developerSkills)
    .where(eq(developerSkills.developerId, developerId));

  const developerSkillIds = rows.map((row) => row.skillId);

  const hasEverySkill = requiredSkillIds.every((skillId) => developerSkillIds.includes(skillId));
  if (!hasEverySkill) {
    throw new TaskRuleError(`${developer.name} does not have all the skills this task requires`);
  }
}
