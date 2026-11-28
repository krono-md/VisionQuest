import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import { Toaster } from "@/components/ui/sonner";

import { AppProvider } from "@/context/app-context";
import ScrollToTop from "@/components/scroll-to-top";

import Landing from "@/pages/landing";
import Login from "@/pages/login";
import Register from "@/pages/register";
import Dashboard from "@/pages/dashboard";
import Quests from "@/pages/quests";
import Events from "@/pages/events";
import Profile from "@/pages/profile";

/**
 * Remount each route inside a soft fade so navigation never snaps.
 * Inner pages handle their own staggered entrance.
 */
function AppRoutes() {
  const location = useLocation();

  return (
    <div key={location.pathname} className="vq-page">
      <Routes location={location}>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/quests" element={<Quests />} />
        <Route path="/events" element={<Events />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem disableTransitionOnChange>
      <AppProvider>
        <ScrollToTop />
        <AppRoutes />
        <Toaster position="top-right" richColors />
      </AppProvider>
    </ThemeProvider>
  );
}
