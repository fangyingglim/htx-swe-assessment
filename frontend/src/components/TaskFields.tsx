import { useId } from "react";
import {
  Checkbox,
  FormControl,
  InputLabel,
  ListItemText,
  MenuItem,
  Select,
  Stack,
  TextField,
} from "@mui/material";
import { hasEverySkill } from "../helpers/eligibility";
import type { Developer, NewTask, Skill } from "../types";
import { AssigneeSelect } from "./AssigneeSelect";

type Props = {
  task: NewTask;
  allSkills: Skill[];
  developers: Developer[];
  onTaskChange: (task: NewTask) => void; // passes back the whole task with the change in it
};

export function TaskFields({ task, allSkills, developers, onTaskChange }: Props) {
  const skillsLabelId = `skills-label-${useId()}`; // useId makes it different for each task

  function handleSkillsChange(skillIds: number[]) {
    // Clear the assignee if they no longer fit, or if there are no skills to check them against
    const assignee = developers.find((developer) => developer.id === task.assigneeId);
    const canKeepAssignee = assignee && skillIds.length > 0 && hasEverySkill(assignee, skillIds);

    onTaskChange({
      ...task,
      skillIds,
      assigneeId: canKeepAssignee ? task.assigneeId : undefined,
    });
  }

  return (
    <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
      <TextField
        label="Title"
        size="small"
        sx={{ flexGrow: 1 }}
        value={task.title}
        onChange={(event) => onTaskChange({ ...task, title: event.target.value })}
      />

      <FormControl size="small" sx={{ width: 230 }}>
        <InputLabel id={skillsLabelId}>Select one or more skills</InputLabel>
        <Select
          labelId={skillsLabelId}
          label="Select one or more skills"
          multiple
          value={task.skillIds}
          onChange={(event) => handleSkillsChange(event.target.value as number[])}
          // Show only the names in the closed dropdown, without the checkboxes
          renderValue={() =>
            allSkills
              .filter((skill) => task.skillIds.includes(skill.id))
              .map((skill) => skill.name)
              .join(", ")
          }
        >
          {allSkills.map((skill) => (
            <MenuItem key={skill.id} value={skill.id}>
              <Checkbox checked={task.skillIds.includes(skill.id)} />
              <ListItemText primary={skill.name} />
            </MenuItem>
          ))}
        </Select>
      </FormControl>

      <AssigneeSelect
        label="Assignee"
        assigneeId={task.assigneeId ?? null}
        requiredSkillIds={task.skillIds}
        developers={developers}
        disabled={task.skillIds.length === 0}
        onChange={(assigneeId) => onTaskChange({ ...task, assigneeId: assigneeId ?? undefined })}
      />
    </Stack>
  );
}
