import { beforeEach, expect, test, vi } from "vitest";
import { db } from "../src/db/index.js";
import { checkDeveloperHasSkills } from "../src/services/developers/developers.js";

vi.mock("../src/db/index.js", () => {
  return {
    db: { select: vi.fn() },
  };
});

const frontend = 1;
const backend = 2;
const alice = 1;

beforeEach(() => {
  const fakeWhere = vi.fn();
  fakeWhere.mockResolvedValueOnce([{ id: alice, name: "Alice" }]); // 1st query: who is the developer?
  fakeWhere.mockResolvedValueOnce([{ skillId: frontend }]); // 2nd query: which skills do they have?

  const fakeQuery = {
    from: () => {
      return { where: fakeWhere };
    },
  };

  vi.mocked(db.select).mockReturnValue(fakeQuery as any); // any, because it isn't a full Drizzle query
});

test("accepts a developer who has every skill", async () => {
  await expect(checkDeveloperHasSkills(alice, [frontend])).resolves.toBeUndefined();
});

test("refuses a developer who is missing one of the skills", async () => {
  await expect(checkDeveloperHasSkills(alice, [frontend, backend])).rejects.toThrow(
    "Alice does not have all the skills",
  );
});
