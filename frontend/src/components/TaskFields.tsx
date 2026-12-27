import { useId } from "react";
import {
  Box,
  Button,
  Checkbox,
  FormControl,
  FormHelperText,
  InputLabel,
  ListItemText,
  MenuItem,
  Select,
  Stack,
  TextField,
} from "@mui/material";
import { blankTask } from "../helpers/blankTask";
import { hasEverySkill } from "../helpers/eligibility";
import type { Developer, NewTask, Skill } from "../types";
import { AssigneeSelect } from "./AssigneeSelect";

type Props = {
  task: NewTask;
  allSkills: Skill[];
  developers: Developer[];
  showTitleErrors: boolean; // true once the user has tried to save with an empty title
  onTaskChange: (task: NewTask) => void; // passes back the whole task with the change in it
  onRemove?: () => void; // left out for the top task, which can't be removed
};

export function TaskFields({
  task,
  allSkills,
  developers,
  showTitleErrors,
  onTaskChange,
  onRemove,
}: Props) {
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

  function handleAddSubtask() {
    onTaskChange({ ...task, subtasks: [...task.subtasks, blankTask] });
  }

  // Swaps the changed subtask into this task's list, and leaves the others as they are
  function handleSubtaskChange(changedIndex: number, changedSubtask: NewTask) {
    onTaskChange({
      ...task,
      subtasks: task.subtasks.map((subtask, index) =>
        index === changedIndex ? changedSubtask : subtask,
      ),
    });
  }

  function handleRemoveSubtask(removedIndex: number) {
    onTaskChange({
      ...task,
      subtasks: task.subtasks.filter((_, index) => index !== removedIndex),
    });
  }

  const titleIsMissing = showTitleErrors && task.title.trim() === "";

  return (
    <>
      {/* xs = phones: the fields go below each other. md = laptops: they go in one row */}
      <Stack
        direction={{ xs: "column", md: "row" }}
        spacing={2}
        sx={{ alignItems: { xs: "stretch", md: "flex-start" }, mb: { xs: 4, md: 2 } }}
      >
        <TextField
          label="Title"
          size="small"
          sx={{ flexGrow: 1 }}
          error={titleIsMissing}
          helperText={titleIsMissing && "Title is required"}
          value={task.title}
          onChange={(event) => onTaskChange({ ...task, title: event.target.value })}
        />

        <FormControl size="small" sx={{ width: { md: 230 } }}>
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
          {task.skillIds.length === 0 && (
            <FormHelperText>Leave empty to auto-detect</FormHelperText>
          )}
        </FormControl>

        <AssigneeSelect
          label="Assignee"
          assigneeId={task.assigneeId ?? null}
          requiredSkillIds={task.skillIds}
          developers={developers}
          disabled={task.skillIds.length === 0}
          onChange={(assigneeId) => onTaskChange({ ...task, assigneeId: assigneeId ?? undefined })}
        />

        <Stack direction="row" spacing={1} sx={{ flexShrink: 0 }}>
          <Button onClick={handleAddSubtask}>Add Subtask</Button>

          {/* Hidden instead of left out on the top task, so the columns still line up */}
          <Button
            color="error"
            onClick={onRemove}
            sx={{ visibility: onRemove ? "visible" : "hidden" }}
          >
            Remove
          </Button>
        </Stack>
      </Stack>

      {/* Each subtask gets the same fields, indented under its parent */}
      <Box sx={{ ml: { xs: 2, md: 4 } }}>
        {task.subtasks.map((subtask, index) => (
          <TaskFields
            key={index} // a new subtask has no id yet, so use its position
            task={subtask}
            allSkills={allSkills}
            developers={developers}
            showTitleErrors={showTitleErrors}
            onTaskChange={(changedSubtask) => handleSubtaskChange(index, changedSubtask)}
            onRemove={() => handleRemoveSubtask(index)}
          />
        ))}
      </Box>
    </>
  );
}
