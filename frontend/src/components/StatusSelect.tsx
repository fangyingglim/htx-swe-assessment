import { MenuItem, Select } from "@mui/material";
import { statusLabels, type Task, type TaskStatus } from "../types";

type Props = {
  task: Task;
  onChange: (status: TaskStatus) => void;
};

const statuses = Object.keys(statusLabels) as TaskStatus[];

export function StatusSelect({ task, onChange }: Props) {
  return (
    <Select
      size="small"
      sx={{ width: 150 }}
      value={task.status}
      onChange={(event) => onChange(event.target.value)}
      SelectDisplayProps={{ "aria-label": `Status of ${task.title}` }}
    >
      {statuses.map((status) => (
        <MenuItem key={status} value={status}>
          {statusLabels[status]}
        </MenuItem>
      ))}
    </Select>
  );
}
