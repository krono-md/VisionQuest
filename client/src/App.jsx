import { lazy, Suspense, useEffect } from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";

import AppLayout from "@/components/app-layout";
import { AppProvider } from "@/context/app-context";
import ScrollToTop from "@/components/scroll-to-top";

import Landing from "@/pages/landing";
import Login from "@/pages/login";
import Register from "@/pages/register";
import ForgotPassword from "@/pages/forgot-password";
import ResetPassword from "@/pages/reset-password";

const Dashboard = lazy(() => import("@/pages/dashboard"));
const Quests = lazy(() => import("@/pages/quests"));
const Events = lazy(() => import("@/pages/events"));
const EventAlbum = lazy(() => import("@/pages/event-album"));
const Profile = lazy(() => import("@/pages/profile"));
const NotFound = lazy(() => import("@/pages/not-found"));

function DocumentTitle() {
  const { pathname } = useLocation();

  useEffect(() => {
    document.title =
      pathname === "/login" || pathname === "/register"
        ? "VisionQuest - log in or sign up"
        : pathname === "/forgot-password" || pathname === "/reset-password"
          ? "Find your account | VisionQuest"
          : "VisionQuest";
  }, [pathname]);

  return null;
}

function RouteFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="grid min-h-[60vh] place-items-center"
    >
      <div
        aria-hidden
        className="size-8 animate-spin rounded-full border-2 border-border border-t-primary"
      />
      <span className="sr-only">Loading…</span>
    </div>
  );
}

function AppRoutes() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/quests" element={<Quests />} />
          <Route path="/events" element={<Events />} />
          <Route path="/events/:eventId/album" element={<EventAlbum />} />
          <Route path="/profile" element={<Profile />} />
        </Route>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}

export default function App() {
  return (
    <AppProvider>
      <DocumentTitle />
      <ScrollToTop />
      <AppRoutes />
      <Toaster />
    </AppProvider>
  );
}