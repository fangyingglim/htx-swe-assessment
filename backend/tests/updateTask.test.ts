import { beforeEach, expect, test, vi } from "vitest";
import { db } from "../src/db/index.js";
import { checkDeveloperHasSkills } from "../src/services/developers/developers.js";
import { getTaskById } from "../src/services/tasks/getTasks.js";
import { updateTask } from "../src/services/tasks/updateTask.js";

// Use fakes for everything updateTask calls. They do nothing until a test sets them up
vi.mock("../src/db/index.js", () => {
  return {
    db: { select: vi.fn(), update: vi.fn(), transaction: vi.fn() },
  };
});
vi.mock("../src/services/developers/developers.js", () => {
  return { checkDeveloperHasSkills: vi.fn() };
});
vi.mock("../src/services/tasks/getTasks.js", () => {
  return { getTaskById: vi.fn() };
});

const backend = 2;
const alice = 1;

// The task we try to change
const task = {
  id: 1,
  title: "Parent",
  status: "to_do" as const,
  parentId: null,
  assigneeId: null,
  assignee: null,
  skills: [{ id: backend, name: "Backend" }],
  subtasks: [],
  createdAt: new Date(),
};

beforeEach(() => {
  vi.resetAllMocks(); // clear what the last test set up
  vi.mocked(getTaskById).mockResolvedValue(task);
});

test("changes nothing if the developer is unsuitable", async () => {
  vi.mocked(checkDeveloperHasSkills).mockRejectedValue(new Error("Unsuitable developer"));

  await expect(updateTask(task.id, { assigneeId: alice })).rejects.toThrow("Unsuitable developer");
  expect(checkDeveloperHasSkills).toHaveBeenCalledWith(alice, [backend]);
  expect(db.transaction).not.toHaveBeenCalled();
});

test("a parent can't be done while a subtask is open", async () => {
  const fakeWhere = vi.fn();
  fakeWhere.mockReturnValueOnce({ for: async () => [task] }); // 1st query: lock the task. It ends with .for("update")
  fakeWhere.mockResolvedValueOnce([{ status: "done" }, { status: "in_progress" }]); // 2nd query: get its subtasks

  const fakeQuery = {
    from: () => {
      return { where: fakeWhere };
    },
  };

  vi.mocked(db.select).mockReturnValue(fakeQuery as any); // any, because it isn't a full Drizzle query

  // updateTask gives db.transaction a function to run: async (tx) => { ... }
  // Run that function, with the fake db as its tx
  vi.mocked(db.transaction).mockImplementation((code) => {
    return code(db as any);
  });

  await expect(updateTask(task.id, { status: "done" })).rejects.toThrow(
    "All subtasks must be done",
  );
  expect(db.update).not.toHaveBeenCalled();
});
