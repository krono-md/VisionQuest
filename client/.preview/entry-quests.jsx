import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { AppProvider } from "@/context/app-context";
import Quests from "@/pages/quests";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <MemoryRouter initialEntries={["/quests"]}>
      <AppProvider>
        <Quests />
      </AppProvider>
    </MemoryRouter>
  </StrictMode>
);
