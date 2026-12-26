import { AppBar, Button, Container, Toolbar, Typography } from "@mui/material";
import { NavLink, Route, Routes } from "react-router";
import { CreateTaskPage } from "./pages/CreateTaskPage";
import { TaskListPage } from "./pages/TaskListPage";

export function App() {
  return (
    <>
      <AppBar position="static" elevation={0} sx={{ bgcolor: "#1e293b" }}>
        <Toolbar>
          <Typography variant="h6" sx={{ flexGrow: 1 }}>
            Task Assignment
          </Typography>
          {/* NavLink adds the class "active" to the link of the current page */}
          <Button
            color="inherit"
            component={NavLink}
            to="/"
            sx={{ mr: 1, "&.active": { bgcolor: "rgba(255, 255, 255, 0.15)" } }}
          >
            Tasks
          </Button>
          <Button variant="contained" disableElevation component={NavLink} to="/tasks/new">
            Create task
          </Button>
        </Toolbar>
      </AppBar>

      <Container sx={{ py: 4 }}>
        <Routes>
          <Route path="/" element={<TaskListPage />} />
          <Route path="/tasks/new" element={<CreateTaskPage />} />
        </Routes>
      </Container>
    </>
  );
}
