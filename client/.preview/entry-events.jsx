import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { AppProvider } from "@/context/app-context";
import Events from "@/pages/events";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <MemoryRouter initialEntries={["/events"]}>
      <AppProvider>
        <Events />
      </AppProvider>
    </MemoryRouter>
  </StrictMode>
);
