import { useState } from "react";
import { Box, Chip, IconButton, Stack, TableCell, TableRow } from "@mui/material";
import type { Developer, Task, TaskChanges, TaskStatus } from "../types";
import { AssigneeSelect } from "./AssigneeSelect";
import { StatusSelect } from "./StatusSelect";

type Props = {
  task: Task;
  developers: Developer[];
  onUpdate: (taskId: number, changes: TaskChanges) => void;
  onReopen: (taskId: number, status: TaskStatus) => void; // asks the user to confirm first
  level?: number; // how deep the task is nested, 0 = top level
  parentIsDone?: boolean;
};

// Shows one task, then renders itself for each subtask
export function TaskRow({
  task,
  developers,
  onUpdate,
  onReopen,
  level = 0,
  parentIsDone = false,
}: Props) {
  const [isOpen, setIsOpen] = useState(true);
  const hasSubtasks = task.subtasks.length > 0;

  function handleStatusChange(status: TaskStatus) {
    // A done parent can't have an unfinished subtask, so it will be reopened too
    if (parentIsDone && status !== "done") {
      onReopen(task.id, status);
    } else {
      onUpdate(task.id, { status });
    }
  }

  return (
    <>
      <TableRow>
        <TableCell>
          <Box sx={{ display: "flex", alignItems: "center", pl: level * 4 }}>
            <Box sx={{ width: 40, flexShrink: 0 }}>
              {hasSubtasks && (
                <IconButton
                  size="small"
                  aria-label={isOpen ? "Hide subtasks" : "Show subtasks"}
                  aria-expanded={isOpen}
                  onClick={() => setIsOpen(!isOpen)}
                >
                  {isOpen ? "▾" : "▸"}
                </IconButton>
              )}
            </Box>
            {/* Top-level tasks are bold, so they stand out from their subtasks */}
            <Box sx={{ fontWeight: level === 0 ? 600 : 400 }}>{task.title}</Box>
          </Box>
        </TableCell>
        <TableCell>
          <Stack direction="row" spacing={1}>
            {task.skills.map((skill) => (
              <Chip key={skill.id} label={skill.name} size="small" variant="outlined" />
            ))}
          </Stack>
        </TableCell>
        <TableCell>
          <StatusSelect task={task} onChange={handleStatusChange} />
        </TableCell>
        <TableCell>
          <AssigneeSelect
            label={`Assignee of ${task.title}`}
            assigneeId={task.assignee?.id ?? null}
            requiredSkillIds={task.skills.map((skill) => skill.id)}
            developers={developers}
            onChange={(assigneeId) => onUpdate(task.id, { assigneeId })}
          />
        </TableCell>
      </TableRow>

      {isOpen &&
        task.subtasks.map((subtask) => (
          <TaskRow
            key={subtask.id}
            task={subtask}
            developers={developers}
            onUpdate={onUpdate}
            onReopen={onReopen}
            level={level + 1}
            parentIsDone={task.status === "done"}
          />
        ))}
    </>
  );
}
