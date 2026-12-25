import { useEffect, useState } from "react";
import {
  Alert,
  Paper,
  Snackbar,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import { getDevelopers, getTasks, updateTask } from "../api";
import { ReopenDialog } from "../components/ReopenDialog";
import { TaskRow } from "../components/TaskRow";
import type { Developer, Task, TaskChanges, TaskStatus } from "../types";

export function TaskListPage() {
  const [tasks, setTasks] = useState<Task[] | null>(null); // null = still loading
  const [developers, setDevelopers] = useState<Developer[]>([]);
  const [error, setError] = useState(""); // the page could not load
  const [updateError, setUpdateError] = useState(""); // a change was rejected
  // The change waiting for the user to confirm. null = the dialog is closed
  const [reopenRequest, setReopenRequest] = useState<{
    taskId: number;
    status: TaskStatus;
  } | null>(null);

  useEffect(() => {
    Promise.all([getTasks(), getDevelopers()])
      .then(([tasks, developers]) => {
        setTasks(tasks);
        setDevelopers(developers);
      })
      .catch((error: Error) => setError(error.message));
  }, []);

  async function handleUpdate(taskId: number, changes: TaskChanges) {
    try {
      await updateTask(taskId, changes);
      // Load every task again, because reopening a subtask also changes its parents
      setTasks(await getTasks());
      setUpdateError("");
    } catch (error) {
      setUpdateError((error as Error).message);
    }
  }

  function handleConfirmReopen() {
    if (reopenRequest) handleUpdate(reopenRequest.taskId, { status: reopenRequest.status });
    setReopenRequest(null);
  }

  return (
    <>
      <Typography variant="h4" component="h1" gutterBottom>
        Tasks
      </Typography>

      {error && <Alert severity="error">{error}</Alert>}
      {!error && !tasks && <Typography>Loading...</Typography>}
      {tasks?.length === 0 && <Typography>No tasks yet.</Typography>}

      {tasks && tasks.length > 0 && (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Task title</TableCell>
                <TableCell>Skills</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Assignee</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {tasks.map((task) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  developers={developers}
                  onUpdate={handleUpdate}
                  onReopen={(taskId, status) => setReopenRequest({ taskId, status })}
                />
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* dialog that opens to warn the user if they want to reopen done parent task */}
      <ReopenDialog
        open={reopenRequest !== null}
        onCancel={() => setReopenRequest(null)}
        onConfirm={handleConfirmReopen}
      />

      <Snackbar open={updateError !== ""} onClose={() => setUpdateError("")}>
        <Alert severity="error" onClose={() => setUpdateError("")}>
          {updateError}
        </Alert>
      </Snackbar>
    </>
  );
}
