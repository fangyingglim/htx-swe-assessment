import { MenuItem, Select } from "@mui/material";
import { statusLabels, type Task, type TaskStatus } from "../types";

type Props = {
  task: Task;
  onChange: (status: TaskStatus) => void;
};

const statuses = Object.keys(statusLabels) as TaskStatus[];

// Text and background colour. The label still says the status, so colour is never the only clue
const statusColors: Record<TaskStatus, { color: string; bgcolor: string }> = {
  to_do: { color: "#475569", bgcolor: "#f1f5f9" }, // grey
  in_progress: { color: "#1d4ed8", bgcolor: "#dbeafe" }, // blue
  in_review: { color: "#92400e", bgcolor: "#fef3c7" }, // amber
  done: { color: "#166534", bgcolor: "#dcfce7" }, // green
};

export function StatusSelect({ task, onChange }: Props) {
  return (
    <Select
      size="small"
      sx={{ width: 150, fontWeight: 600, ...statusColors[task.status] }}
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
