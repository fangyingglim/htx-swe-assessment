import { Router } from "express";
import { getSkills } from "../services/skills/skills.js";

export const skillsRouter = Router();

skillsRouter.get("/", async (_req, res) => {
  const allSkills = await getSkills();
  res.json(allSkills);
});
