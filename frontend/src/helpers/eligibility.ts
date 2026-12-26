import type { Developer } from "../types";

// A developer can take a task if they have every skill it requires
export function hasEverySkill(developer: Developer, requiredSkillIds: number[]) {
  const developerSkillIds = developer.skills.map((skill) => skill.id);
  return requiredSkillIds.every((skillId) => developerSkillIds.includes(skillId));
}
