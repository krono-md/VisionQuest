import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { AppProvider } from "@/context/app-context";
import EventDialog from "@/components/event-dialog";

const previewEvent = {
  id: "preview",
  title: "Mt. Fuji Hiking",
  eventType: "Trip",
  description: "",
  startDate: "2027-01-01",
  endDate: "2027-01-31",
  items: [
    { id: "one", text: "Plan the hike", done: true },
    { id: "two", text: "Pack things", done: false },
    { id: "three", text: "Prepare mentally", done: false },
  ],
};

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <MemoryRouter>
      <AppProvider>
        <div className="min-h-svh bg-[#0A0703]">
          <EventDialog open event={previewEvent} onOpenChange={() => {}} />
        </div>
      </AppProvider>
    </MemoryRouter>
  </StrictMode>
);
