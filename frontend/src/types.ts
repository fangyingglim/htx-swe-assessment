export type Skill = {
  id: number;
  name: string;
};

export type Developer = {
  id: number;
  name: string;
  skills: Skill[];
};

export type TaskStatus = "to_do" | "in_progress" | "in_review" | "done";

export type Task = {
  id: number;
  title: string;
  status: TaskStatus;
  assignee: { id: number; name: string } | null;
  skills: Skill[];
  subtasks: Task[];
};

// What the create form sends to the backend
export type NewTask = {
  title: string;
  skillIds: number[];
  assigneeId?: number;
  subtasks: NewTask[];
};

// The fields a user can change on an existing task
export type TaskChanges = {
  status?: TaskStatus;
  assigneeId?: number | null; // null removes the assignee
};

// What the user sees for each status
export const statusLabels: Record<TaskStatus, string> = {
  to_do: "To-do",
  in_progress: "In progress",
  in_review: "In review",
  done: "Done",
};
