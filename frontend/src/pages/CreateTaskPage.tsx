import { useEffect, useState } from "react";
import { Alert, Button, Paper, Typography } from "@mui/material";
import { useNavigate } from "react-router";
import { createTask, getDevelopers, getSkills } from "../api";
import { TaskFields } from "../components/TaskFields";
import { blankTask } from "../helpers/blankTask";
import type { Developer, NewTask, Skill } from "../types";

// Checks the task, then calls itself for each subtask
function hasEmptyTitle(task: NewTask): boolean {
  return task.title.trim() === "" || task.subtasks.some(hasEmptyTitle);
}

export function CreateTaskPage() {
  // What the user filled in
  const [newTask, setNewTask] = useState<NewTask>(blankTask);

  // What they can choose from
  const [allSkills, setAllSkills] = useState<Skill[]>([]);
  const [developers, setDevelopers] = useState<Developer[]>([]);

  const [showTitleErrors, setShowTitleErrors] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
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
    if (hasEmptyTitle(newTask)) {
      setShowTitleErrors(true);
      return; // don't send it to the backend
    }

    setIsSaving(true);
    setError(""); // clear the message from the last try
    try {
      await createTask(newTask);
      navigate("/"); // go to the task list
    } catch (error) {
      setError((error as Error).message);
      setIsSaving(false); // let them try again
    }
  }

  return (
    <>
      <Typography variant="h4" component="h1" gutterBottom>
        Create task
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Paper sx={{ p: 3, pb: 1 }}>
        <TaskFields
          task={newTask}
          allSkills={allSkills}
          developers={developers}
          showTitleErrors={showTitleErrors}
          onTaskChange={setNewTask}
        />
      </Paper>

      {/* Detecting skills can take seconds, and a second click would create the task twice */}
      <Button variant="contained" sx={{ mt: 2 }} disabled={isSaving} onClick={handleSave}>
        {isSaving ? "Saving…" : "Save"}
      </Button>
    </>
  );
}
