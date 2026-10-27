import "./wdyr";
import { createRoot } from "react-dom/client";
import { applyGlassSettings, loadGlassSettings } from "@/lib/glass-settings";
import App from "./App.tsx";
import { installPaletteVars } from "@/lib/palette";
import "./index.css";
import "./base.css";
import "./style-pack.css";
import "./tints.css";
import "./motion.css";

// Publish the card palette as CSS variables so the Tailwind color tokens resolve.
installPaletteVars();
applyGlassSettings(loadGlassSettings());

const theme = localStorage.getItem("theme") ?? "system";
if (theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches)) {
  document.documentElement.classList.add("dark");
}

createRoot(document.getElementById("root")!).render(<App />);
