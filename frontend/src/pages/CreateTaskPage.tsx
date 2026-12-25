import { useEffect, useState } from "react";
import { Alert, Button, Typography } from "@mui/material";
import { useNavigate } from "react-router";
import { createTask, getDevelopers, getSkills } from "../api";
import { TaskFields } from "../components/TaskFields";
import type { Developer, NewTask, Skill } from "../types";

export function CreateTaskPage() {
  // What the user filled in
  const [newTask, setNewTask] = useState<NewTask>({ title: "", skillIds: [], subtasks: [] });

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

  async function handleSave() {
    try {
      await createTask(newTask);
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

      <TaskFields
        task={newTask}
        allSkills={allSkills}
        developers={developers}
        onTaskChange={setNewTask}
      />

      <Button variant="contained" sx={{ mt: 2 }} onClick={handleSave}>
        Save
      </Button>
    </>
  );
}
