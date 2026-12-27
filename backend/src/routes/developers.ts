import { Router } from "express";
import { getDevelopers } from "../services/developers/developers.js";

export const developersRouter = Router();

developersRouter.get("/", async (_req, res) => {
  const allDevelopers = await getDevelopers();
  res.json(allDevelopers);
});
