import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@openmodmail/ui/styles.css";
import "./styles/app.css";
import { App } from "./App";
import { createQueryClient } from "./queryClient";

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root element");
createRoot(root).render(
  <StrictMode>
    <App queryClient={createQueryClient()} />
  </StrictMode>,
);
