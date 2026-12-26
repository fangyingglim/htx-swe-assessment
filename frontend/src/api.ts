import type { Developer, NewTask, Skill, Task, TaskChanges } from "./types";

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, options);

  // fetch only throws when the network fails, so a 404 or 500 must be checked here
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.error ?? "Could not reach the server");
  }

  return response.json();
}

export function getSkills() {
  return request<Skill[]>("/skills");
}

export function getTasks() {
  return request<Task[]>("/tasks");
}

export function getDevelopers() {
  return request<Developer[]>("/developers");
}

export function updateTask(id: number, changes: TaskChanges) {
  return request<Task>(`/tasks/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(changes),
  });
}

export function createTask(newTask: NewTask) {
  return request("/tasks", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(newTask),
  });
}
