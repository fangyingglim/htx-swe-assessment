import { beforeEach, expect, test, vi } from "vitest";
import { db } from "../src/db/index.js";
import { checkDeveloperHasSkills } from "../src/services/developers.js";
import { getTaskById } from "../src/services/tasks/getTasks.js";
import { updateTask } from "../src/services/tasks/updateTask.js";

// Replace everything updateTask uses with fakes
vi.mock("../src/db/index.js", () => ({
  db: { select: vi.fn(), update: vi.fn(), transaction: vi.fn() },
}));
vi.mock("../src/services/developers.js", () => ({ checkDeveloperHasSkills: vi.fn() }));
vi.mock("../src/services/tasks/getTasks.js", () => ({ getTaskById: vi.fn() }));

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
  vi.resetAllMocks();
  vi.mocked(getTaskById).mockResolvedValue(task);
});

test("changes nothing if the developer is unsuitable", async () => {
  vi.mocked(checkDeveloperHasSkills).mockRejectedValue(new Error("Unsuitable developer"));

  await expect(updateTask(task.id, { assigneeId: alice })).rejects.toThrow("Unsuitable developer");
  expect(checkDeveloperHasSkills).toHaveBeenCalledWith(alice, [backend]);
  expect(db.transaction).not.toHaveBeenCalled();
});

test("a parent can't be done while a subtask is open", async () => {
  // Run the code inside the transaction, using the fake database
  vi.mocked(db.transaction).mockImplementation((callback) => callback(db as any));

  // Two queries: the first locks the task, the second gets its subtasks
  const where = vi
    .fn()
    .mockReturnValueOnce({ for: async () => [task] })
    .mockResolvedValueOnce([{ status: "done" }, { status: "in_progress" }]);
  vi.mocked(db.select).mockReturnValue({ from: () => ({ where }) } as any);

  await expect(updateTask(task.id, { status: "done" })).rejects.toThrow(
    "All subtasks must be done",
  );
  expect(db.update).not.toHaveBeenCalled();
});
