import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/app.css";
import App from "./App";
import { HostProvider } from "./host/HostProvider";
import { applyLabSettings } from "./lab/settings/store";

// Preferencias propias de React antes del primer render (sin parpadeo de tema o densidad).
applyLabSettings();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <HostProvider>
      <App />
    </HostProvider>
  </StrictMode>,
);
