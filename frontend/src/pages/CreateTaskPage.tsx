import { useEffect, useState } from "react";
import {
  Alert,
  Button,
  Checkbox,
  FormControl,
  InputLabel,
  ListItemText,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { useNavigate } from "react-router";
import { createTask, getDevelopers, getSkills } from "../api";
import { AssigneeSelect } from "../components/AssigneeSelect";
import { hasEverySkill } from "../helpers/eligibility";
import type { Developer, Skill } from "../types";

export function CreateTaskPage() {
  // What the user filled in
  const [title, setTitle] = useState("");
  const [requiredSkillIds, setRequiredSkillIds] = useState<number[]>([]);
  const [assigneeId, setAssigneeId] = useState<number | null>(null);

  // What they can choose from
  const [allSkills, setAllSkills] = useState<Skill[]>([]);
  const [developers, setDevelopers] = useState<Developer[]>([]);

  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([getSkills(), getDevelopers()])
      .then(([skills, developers]) => {
        setAllSkills(skills);
        setDevelopers(developers);
      })
      .catch((error: Error) => setError(error.message));
  }, []);

  function handleSkillsChange(newRequiredSkillIds: number[]) {
    setRequiredSkillIds(newRequiredSkillIds);

    // Clear the assignee if they no longer fit, or if there are no skills to check them against
    const assignee = developers.find((developer) => developer.id === assigneeId);
    if (assignee && (newRequiredSkillIds.length === 0 || !hasEverySkill(assignee, newRequiredSkillIds))) {
      setAssigneeId(null);
    }
  }

  async function handleSave() {
    try {
      await createTask({
        title,
        skillIds: requiredSkillIds,
        assigneeId: assigneeId ?? undefined,
      });
      navigate("/"); // go to the task list
    } catch (error) {
      setError((error as Error).message);
    }
  }

  return (
    <>
      <Typography variant="h4" component="h1" gutterBottom>
        Create task
      </Typography>

      {error && <Alert severity="error">{error}</Alert>}

      <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
        <TextField
          label="Title"
          size="small"
          sx={{ flexGrow: 1 }}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />

        <FormControl size="small" sx={{ width: 230 }}>
          <InputLabel id="skills-label">Select one or more skills</InputLabel>
          <Select
            labelId="skills-label"
            label="Select one or more skills"
            multiple
            value={requiredSkillIds}
            onChange={(event) => handleSkillsChange(event.target.value as number[])}
            // Show only the names in the closed dropdown, without the checkboxes
            renderValue={() =>
              allSkills
                .filter((skill) => requiredSkillIds.includes(skill.id))
                .map((skill) => skill.name)
                .join(", ")
            }
          >
            {allSkills.map((skill) => (
              <MenuItem key={skill.id} value={skill.id}>
                <Checkbox checked={requiredSkillIds.includes(skill.id)} />
                <ListItemText primary={skill.name} />
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <AssigneeSelect
          label="Assignee"
          assigneeId={assigneeId}
          requiredSkillIds={requiredSkillIds}
          developers={developers}
          disabled={requiredSkillIds.length === 0}
          onChange={setAssigneeId}
        />

        <Button onClick={handleSave}>Save</Button>
      </Stack>
    </>
  );
}
