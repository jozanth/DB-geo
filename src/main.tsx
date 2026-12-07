import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@xyflow/react/dist/style.css";
import "./styles/global.css";
import { App } from "./app/App";

const root = document.getElementById("root");

if (!root) {
  throw new Error("Elemento raiz não encontrado");
}

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
