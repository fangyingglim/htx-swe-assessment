import { db, pool } from "./index.js";
import { developers, developerSkills, skills } from "./schema.js";

const seedSkills = ["Frontend", "Backend"];

const seedDevelopers = [
  { name: "Alice", skills: ["Frontend"] },
  { name: "Bob", skills: ["Backend"] },
  { name: "Carol", skills: ["Frontend", "Backend"] },
  { name: "Dave", skills: ["Backend"] },
];

async function seed() {
  await db.transaction(async (tx) => {
    // Safe to run more than once: stop if the data is already there
    const existing = await tx.select().from(developers).limit(1);
    if (existing.length > 0) {
      console.log("Already seeded, nothing to do");
      return;
    }

    const insertedSkills = await tx
      .insert(skills)
      .values(seedSkills.map((name) => ({ name })))
      .returning();

    // Look up a skill's id by its name, e.g. "Frontend" -> 1
    const skillIds = new Map(insertedSkills.map((skill) => [skill.name, skill.id]));

    for (const seedDeveloper of seedDevelopers) {
      // insert developer to developers table
      const [developer] = await tx
        .insert(developers)
        .values({ name: seedDeveloper.name })
        .returning();
      if (!developer) throw new Error(`Could not insert ${seedDeveloper.name}`);

      for (const skillName of seedDeveloper.skills) {
        const skillId = skillIds.get(skillName);
        if (!skillId) throw new Error(`Unknown skill: ${skillName}`);
        // insert the skill a developer has 
        await tx.insert(developerSkills).values({ developerId: developer.id, skillId });
      }
    }

    console.log(`Seeded ${seedSkills.length} skills and ${seedDevelopers.length} developers`);
  });
}

try {
  await seed();
} finally {
  // Close the connection, otherwise the script never exits
  await pool.end();
}
