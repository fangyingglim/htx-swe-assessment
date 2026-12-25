import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from "@mui/material";

type Props = {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export function ReopenDialog({ open, onCancel, onConfirm }: Props) {
  return (
    <Dialog open={open} onClose={onCancel}>
      <DialogTitle>Reopen this task?</DialogTitle>
      <DialogContent>
        <DialogContentText>
          Its parent task is done. Reopening this subtask will also move its parent tasks back to In
          progress.
        </DialogContentText>
      </DialogContent>
      <DialogActions>
        <Button onClick={onCancel}>Cancel</Button>
        <Button onClick={onConfirm}>Reopen</Button>
      </DialogActions>
    </Dialog>
  );
}
