import { createContext, useContext, useEffect, useMemo, useState } from "react";

import { AppErrorScreen } from "@/components/app-status";
import { api, ApiError, clearToken, hasCsrfToken } from "@/lib/api";

import { preferencesOf } from "./app-helpers";
import { useAuthActions } from "./use-auth-actions";
import { useEventActions } from "./use-event-actions";
import { useTaskActions } from "./use-task-actions.jsx";

const AppContext = createContext(null);

export const DEMO_EMAIL = "demo@visionquest.app";
export const DEMO_PASSWORD = "demo123";

export function AppProvider({ children }) {
 const [state, setState] = useState({ user: null, tasks: [], events: [] });
 // The session cookie is httpOnly, so its CSRF twin is the only visible hint
 // that a browser could already be signed in.
 const [ready, setReady] = useState(() => !hasCsrfToken());
 const [bootstrapError, setBootstrapError] = useState(null);
 const [bootstrapAttempt, setBootstrapAttempt] = useState(0);
 const [lastAward, setLastAward] = useState(null);
 // Quest ids whose toggle is in flight, so one quest can never toggle twice.
 const [pendingTaskIds, setPendingTaskIds] = useState(() => new Set());

 useEffect(() => {
 if (!hasCsrfToken()) {
 // Drop a token left behind by the pre-cookie build.
 clearToken();
 setReady(true);
 return undefined;
 }

 let cancelled = false;
 setBootstrapError(null);

 api
 .session()
 .then((payload) => {
 if (cancelled) return;
 setState({ user: payload.user, tasks: payload.tasks, events: payload.events });
 setBootstrapError(null);
 setReady(true);
 })
 .catch((error) => {
 if (cancelled) return;

 if (error instanceof ApiError && error.status === 401) {
 clearToken();
 setBootstrapError(null);
 setReady(true);
 return;
 }

 console.error("Could not load the VisionQuest session", error);
 setBootstrapError(error);
 });

 return () => {
 cancelled = true;
 };
 }, [bootstrapAttempt]);

 const retryBootstrap = () => {
 setBootstrapError(null);
 setReady(false);
 setBootstrapAttempt((attempt) => attempt + 1);
 };

 const currentUser = state.user;
 const preferences = useMemo(() => preferencesOf(currentUser), [currentUser]);

 useEffect(() => {
 document.documentElement.dataset.reduceMotion = preferences.reduceMotion
 ? "true"
 : "false";
 }, [preferences.reduceMotion]);

 const userTasks = useMemo(
 () => (currentUser ? state.tasks.filter((task) => task.userId === currentUser.id) : []),
 [state.tasks, currentUser]
 );

 const userEvents = useMemo(
 () => (currentUser ? state.events.filter((event) => event.userId === currentUser.id) : []),
 [state.events, currentUser]
 );

 const auth = useAuthActions({ state, setState, setLastAward });
 const taskActions = useTaskActions({
 state,
 setState,
 currentUser,
 pendingTaskIds,
 setPendingTaskIds,
 setLastAward,
 });
 const eventActions = useEventActions({ state, setState });

 const value = {
 currentUser,
 preferences,
 userTasks,
 userEvents,
 ...auth,
 lastAward,
 clearLastAward: () => setLastAward(null),
 ...taskActions,
 ...eventActions,
 };

 if (bootstrapError) {
 const offline = bootstrapError instanceof ApiError && bootstrapError.status === 0;

 return (
 <AppErrorScreen
 title={offline ? "Can't reach VisionQuest" : "We couldn't load your quests"}
 description={
 offline
 ? "The server didn't respond. Check your connection, then try again."
 : "Something interrupted your session. Your data is safe—try again."
 }
 onRetry={retryBootstrap}
 />
 );
 }

 if (!ready) {
 return (
 <div
 role="status"
 aria-live="polite"
 className="grid min-h-screen place-items-center"
 style={{ background: "#0b0804", color: "#c9bfa9" }}
 >
 <span className="text-sm tracking-wide">Loading your quests…</span>
 </div>
 );
 }

 return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
 const ctx = useContext(AppContext);
 if (!ctx) throw new Error("useApp must be used within AppProvider");
 return ctx;
}