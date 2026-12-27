import { MenuItem, Select } from "@mui/material";
import { hasEverySkill } from "../helpers/eligibility";
import type { Developer } from "../types";

type Props = {
  label: string; // read out by screen readers
  assigneeId: number | null;
  requiredSkillIds: number[];
  developers: Developer[];
  disabled?: boolean;
  onChange: (assigneeId: number | null) => void;
};

export function AssigneeSelect({
  label,
  assigneeId,
  requiredSkillIds,
  developers,
  disabled = false,
  onChange,
}: Props) {
  const eligibleDevelopers = developers.filter((developer) =>
    hasEverySkill(developer, requiredSkillIds),
  );

  return (
    <Select
      size="small"
      sx={{ minWidth: 190 }}
      displayEmpty
      disabled={disabled}
      // A dropdown can't hold null, so an empty string stands for "no assignee".
      // Number("") is 0, which is never a real id, so it becomes null again
      value={assigneeId ?? ""}
      onChange={(event) => onChange(Number(event.target.value) || null)}
      SelectDisplayProps={{ "aria-label": label }}
    >
      <MenuItem value="">{disabled ? "Choose skills first" : "Unassigned"}</MenuItem>
      {eligibleDevelopers.map((developer) => (
        <MenuItem key={developer.id} value={developer.id}>
          {developer.name}
        </MenuItem>
      ))}
    </Select>
  );
}
