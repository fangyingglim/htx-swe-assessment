import { describe, expect, test } from "vitest";
import { hasEverySkill } from "./eligibility";

const frontend = { id: 1, name: "Frontend" };
const backend = { id: 2, name: "Backend" };

const alice = { id: 1, name: "Alice", skills: [frontend] };
const carol = { id: 3, name: "Carol", skills: [frontend, backend] };

describe("hasEverySkill", () => {
  test("is true when the developer has the skill", () => {
    expect(hasEverySkill(alice, [frontend.id])).toBe(true);
  });

  test("is false when the developer has a different skill", () => {
    expect(hasEverySkill(alice, [backend.id])).toBe(false);
  });

  test("is false when the developer has only one of the two skills", () => {
    expect(hasEverySkill(alice, [frontend.id, backend.id])).toBe(false);
  });

  test("is true when the developer has more skills than the task needs", () => {
    expect(hasEverySkill(carol, [backend.id])).toBe(true);
  });
});
