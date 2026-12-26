import { beforeEach, expect, test, vi } from "vitest";
import { db } from "../src/db/index.js";
import { detectSkills } from "../src/services/detectSkills.js";
import { checkDeveloperHasSkills } from "../src/services/developers.js";
import { createTask } from "../src/services/tasks/createTask.js";
import type { NewTask } from "../src/validation/tasks.js";

// Replace everything createTask uses with fakes
vi.mock("../src/db/index.js", () => ({ db: { select: vi.fn(), transaction: vi.fn() } }));
vi.mock("../src/services/developers.js", () => ({ checkDeveloperHasSkills: vi.fn() }));
vi.mock("../src/services/detectSkills.js", () => ({ detectSkills: vi.fn() }));

const frontend = 1;
const backend = 2;
const alice = 1;
const bob = 2;

beforeEach(() => {
  vi.resetAllMocks();
  // The only query before saving gets all the skills
  const from = async () => [{ id: frontend }, { id: backend }];
  vi.mocked(db.select).mockReturnValue({ from } as any);
});

// A Frontend task, unless the test says otherwise
function newTask(title: string, changes: Partial<NewTask> = {}): NewTask {
  return { title, skillIds: [frontend], subtasks: [], ...changes };
}

test("checks each developer against the skills of their own task only", async () => {
  await createTask(
    newTask("Parent", {
      assigneeId: alice,
      subtasks: [newTask("Child", { skillIds: [backend], assigneeId: bob })],
    }),
  );

  expect(vi.mocked(checkDeveloperHasSkills).mock.calls).toEqual([
    [alice, [frontend]],
    [bob, [backend]],
  ]);
  expect(db.transaction).toHaveBeenCalledOnce(); // it went on to save
});

test("saves nothing if a subtask has an unsuitable developer", async () => {
  vi.mocked(checkDeveloperHasSkills).mockRejectedValue(new Error("Unsuitable developer"));

  const task = newTask("Parent", { subtasks: [newTask("Child", { assigneeId: bob })] });

  await expect(createTask(task)).rejects.toThrow("Unsuitable developer");
  expect(db.transaction).not.toHaveBeenCalled();
});

test("only asks Gemini about the tasks that have no skills", async () => {
  vi.mocked(detectSkills).mockResolvedValue([[backend]]); // Gemini's answer

  await createTask(
    newTask("Parent", {
      subtasks: [newTask("Child", { subtasks: [newTask("Grandchild", { skillIds: [] })] })],
    }),
  );

  expect(detectSkills).toHaveBeenCalledExactlyOnceWith(["Grandchild"]);
});

test("saves nothing if Gemini fails", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {}); // hide the expected error
  vi.mocked(detectSkills).mockRejectedValue(new Error("Gemini is down"));

  const task = newTask("Parent", { subtasks: [newTask("Child", { skillIds: [] })] });

  await expect(createTask(task)).rejects.toThrow("Could not detect the skills");
  expect(db.transaction).not.toHaveBeenCalled();
});
