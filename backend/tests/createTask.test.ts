import { beforeEach, expect, test, vi } from "vitest";
import { db } from "../src/db/index.js";
import { detectSkills } from "../src/services/detectSkills.js";
import { checkDeveloperHasSkills } from "../src/services/developers/developers.js";
import { createTask } from "../src/services/tasks/createTask.js";
import type { NewTask } from "../src/validation/tasks.js";

// Use fakes for everything createTask calls. They do nothing until a test sets them up
vi.mock("../src/db/index.js", () => {
  return {
    db: { select: vi.fn(), transaction: vi.fn() },
  };
});
vi.mock("../src/services/developers/developers.js", () => {
  return { checkDeveloperHasSkills: vi.fn() };
});
vi.mock("../src/services/detectSkills.js", () => {
  return { detectSkills: vi.fn() };
});

const frontend = 1;
const backend = 2;
const carol = 3; // has both skills
const bob = 2;

beforeEach(() => {
  vi.resetAllMocks(); // clear what the last test set up

  // Before saving, createTask makes one query: db.select().from(skills), to get all the skills
  const fakeQuery = {
    from: async () => {
      return [{ id: frontend }, { id: backend }];
    },
  };
  vi.mocked(db.select).mockReturnValue(fakeQuery as any); // any, because it isn't a full Drizzle query
});

// A Frontend task, unless the test says otherwise
function newTask(title: string, changes: Partial<NewTask> = {}): NewTask {
  return { title, skillIds: [frontend], subtasks: [], ...changes };
}

test("checks each developer against the skills of their own task only", async () => {
  await createTask(
    newTask("Parent", {
      skillIds: [frontend, backend],
      assigneeId: carol,
      subtasks: [newTask("Child", { skillIds: [backend], assigneeId: bob })],
    }),
  );

  expect(vi.mocked(checkDeveloperHasSkills).mock.calls).toEqual([
    [carol, [frontend, backend]],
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

test("saves nothing if a subtask needs a skill that its parent doesn't have", async () => {
  const task = newTask("Parent", {
    subtasks: [newTask("Child", { subtasks: [newTask("Grandchild", { skillIds: [backend] })] })],
  });

  await expect(createTask(task)).rejects.toThrow(
    '"Grandchild" needs a skill that "Child" doesn\'t have',
  );
  expect(db.transaction).not.toHaveBeenCalled();
});

test("returns the skills Gemini chose if one doesn't fit its parent", async () => {
  vi.mocked(detectSkills).mockResolvedValue(new Map([[2, [frontend]], [3, [backend]]]));

  const task = newTask("Parent", {
    subtasks: [
      newTask("Child", { skillIds: [], subtasks: [newTask("Grandchild", { skillIds: [] })] }),
    ],
  });

  await expect(createTask(task)).rejects.toMatchObject({
    message: expect.stringContaining('"Grandchild" needs a skill that "Child" doesn\'t have'),
    // The whole task, including the skill that was refused
    task: newTask("Parent", {
      subtasks: [
        newTask("Child", { subtasks: [newTask("Grandchild", { skillIds: [backend] })] }),
      ],
    }),
  });
  expect(db.transaction).not.toHaveBeenCalled();
});

test("returns the skills Gemini chose if it finds none for another task", async () => {
  vi.mocked(detectSkills).mockResolvedValue(new Map([[2, []], [3, [frontend]]]));

  const task = newTask("Parent", {
    subtasks: [newTask("Order lunch", { skillIds: [] }), newTask("Homepage", { skillIds: [] })],
  });

  await expect(createTask(task)).rejects.toMatchObject({
    message: expect.stringContaining('No matching skills found for "Order lunch"'),
    task: newTask("Parent", {
      subtasks: [newTask("Order lunch", { skillIds: [] }), newTask("Homepage")],
    }),
  });
  expect(db.transaction).not.toHaveBeenCalled();
});

test("shows Gemini the whole task, but only fills in the missing skills", async () => {
  // Gemini also answers for the parent (1), which already has its skills
  vi.mocked(detectSkills).mockResolvedValue(new Map([[1, [backend]], [2, [frontend]]]));

  const task = newTask("Parent", { subtasks: [newTask("Child", { skillIds: [] })] });
  await createTask(task);

  expect(detectSkills).toHaveBeenCalledExactlyOnceWith([
    { id: 1, parentId: null, title: "Parent", skillIds: [frontend] },
    { id: 2, parentId: 1, title: "Child", skillIds: [] },
  ]);
  expect(task.skillIds).toEqual([frontend]);
  expect(task.subtasks[0]!.skillIds).toEqual([frontend]);
});

test("doesn't ask Gemini if every task has skills", async () => {
  await createTask(newTask("Parent", { subtasks: [newTask("Child")] }));

  expect(detectSkills).not.toHaveBeenCalled();
});

test("saves nothing if Gemini fails", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {}); // hide the expected error
  vi.mocked(detectSkills).mockRejectedValue(new Error("Gemini is down"));

  const task = newTask("Parent", { subtasks: [newTask("Child", { skillIds: [] })] });

  await expect(createTask(task)).rejects.toThrow("Could not detect the skills");
  expect(db.transaction).not.toHaveBeenCalled();
});
