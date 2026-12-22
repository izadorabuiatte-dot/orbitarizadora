import { createRoot } from "react-dom/client";
import { installPaletteVars } from "@/lib/palette";
import "./index.css";
import "./base.css";
import "./style-pack.css";
import "./tints.css";
import "./motion.css";

// Publish the card palette as CSS variables so the Tailwind color tokens resolve.
installPaletteVars();

const theme = localStorage.getItem("theme") ?? "system";
if (theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches)) {
  document.documentElement.classList.add("dark");
}

async function bootstrap() {
  if (import.meta.env.DEV) {
    const { initWdyr } = await import("./wdyr");
    await initWdyr();
  }
  const { default: App } = await import("./App.tsx");
  createRoot(document.getElementById("root")!).render(<App />);
}

void bootstrap();
