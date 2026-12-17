import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { Socorro } from "./telas/Socorro";
import "@fontsource-variable/outfit";
import "./index.css";

createRoot(document.getElementById("raiz")!).render(<StrictMode><Socorro><App /></Socorro></StrictMode>);
