import { MenuItem, Select } from "@mui/material";
import type { Developer, Task } from "../types";

type Props = {
  task: Task;
  developers: Developer[];
  onChange: (assigneeId: number | null) => void;
};

export function AssigneeSelect({ task, developers, onChange }: Props) {
  // Only offer developers who have every skill the task requires
  const eligibleDevelopers = developers.filter((developer) =>
    task.skills.every((required) => developer.skills.some((skill) => skill.id === required.id)),
  );

  return (
    <Select
      size="small"
      sx={{ width: 150 }}
      displayEmpty
      // A dropdown can't hold null, so an empty string stands for "no assignee".
      // Number("") is 0, which is never a real id, so it becomes null again
      value={task.assignee?.id ?? ""}
      onChange={(event) => onChange(Number(event.target.value) || null)}
      SelectDisplayProps={{ "aria-label": `Assignee of ${task.title}` }}
    >
      <MenuItem value="">Unassigned</MenuItem>
      {eligibleDevelopers.map((developer) => (
        <MenuItem key={developer.id} value={developer.id}>
          {developer.name}
        </MenuItem>
      ))}
    </Select>
  );
}
