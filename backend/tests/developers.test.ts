import { beforeEach, expect, test, vi } from "vitest";
import { db } from "../src/db/index.js";
import { checkDeveloperHasSkills } from "../src/services/developers.js";

vi.mock("../src/db/index.js", () => ({ db: { select: vi.fn() } }));

const frontend = 1;
const backend = 2;
const alice = 1;

// The function makes two queries: first the developer, then their skills
beforeEach(() => {
  const where = vi
    .fn()
    .mockResolvedValueOnce([{ id: alice, name: "Alice" }])
    .mockResolvedValueOnce([{ skillId: frontend }]);
  vi.mocked(db.select).mockReturnValue({ from: () => ({ where }) } as any);
});

test("accepts a developer who has every skill", async () => {
  await expect(checkDeveloperHasSkills(alice, [frontend])).resolves.toBeUndefined();
});

test("refuses a developer who is missing one of the skills", async () => {
  await expect(checkDeveloperHasSkills(alice, [frontend, backend])).rejects.toThrow(
    "Alice does not have all the skills",
  );
});
