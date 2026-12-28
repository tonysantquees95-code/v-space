import { StrictMode } from "react";
import { aplicarTraducao();
createRoot } from "react-dom/client";
import App from "./App";
import { Socorro } from "./telas/Socorro";
import { aplicarTraducao } from "./idioma";
import "@fontsource-variable/outfit";
import "./fontes.css";
import "./index.css";

createRoot(document.getElementById("raiz")!).render(<StrictMode><Socorro><App /></Socorro></StrictMode>);
