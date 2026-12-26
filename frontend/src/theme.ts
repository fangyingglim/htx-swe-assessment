import { createTheme } from "@mui/material";

// The look of the whole app. Every MUI component uses these settings
export const theme = createTheme({
  palette: {
    primary: { main: "#2563eb" }, // buttons and focused fields
    background: { default: "#f4f6f9" }, // light grey, so the white table and form stand out
  },
  shape: { borderRadius: 8 },
  typography: {
    fontFamily: "system-ui, sans-serif", // the computer's own font, so nothing to download
    h4: { fontSize: "1.75rem", fontWeight: 600 },
    button: { textTransform: "none", fontWeight: 600 }, // "Save", not "SAVE"
  },
});
