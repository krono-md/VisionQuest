import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { AppProvider } from "@/context/app-context";
import Profile from "@/pages/profile";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <MemoryRouter initialEntries={["/profile"]}>
      <AppProvider>
        <Profile />
      </AppProvider>
    </MemoryRouter>
  </StrictMode>
);
