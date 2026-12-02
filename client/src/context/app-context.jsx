import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { Award, CalendarDays, ListPlus, RotateCcw, Trash2, Zap } from "lucide-react";

import { api, ApiError, clearToken, getToken, saveToken } from "@/lib/api";
import { formatDistance, formatDistanceGain, userActivityStreak } from "@/lib/journey";
import { badgeById, computeStreak } from "@/lib/gamification";
import { uid } from "@/lib/id";
import { notify } from "@/lib/notify";

const AppContext = createContext(null);

export const DEMO_EMAIL = "demo@visionquest.app";
export const DEMO_PASSWORD = "demo123";

const DEFAULT_PREFERENCES = {
  notificationDot: true,
  badgeAlerts: true,
  reduceMotion: false,
};

function preferencesOf(user) {
  return { ...DEFAULT_PREFERENCES, ...(user?.preferences ?? {}) };
}

function showError(error) {
  notify({
    title: "Something went wrong",
    description: error?.message ?? "Please try again.",
    tone: "neutral",
  });
}

export function AppProvider({ children }) {
  const [state, setState] = useState({ user: null, tasks: [], events: [] });
  const [ready, setReady] = useState(() => !getToken());
  const [lastAward, setLastAward] = useState(null);

  useEffect(() => {
    if (!getToken()) {
      setReady(true);
      return undefined;
    }

    let cancelled = false;
    api
      .session()
      .then((payload) => {
        if (cancelled) return;
        setState({ user: payload.user, tasks: payload.tasks, events: payload.events });
        setReady(true);
      })
      .catch((error) => {
        if (cancelled) return;
        if (error instanceof ApiError && error.status === 401) clearToken();
        setReady(true);
      });

    return () => {
      cancelled = true;
    };
  }, []);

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

  function setUser(user) {
    setState((prev) => ({ ...prev, user }));
  }

  function applyAuthPayload(payload) {
    saveToken(payload.token);
    setState({ user: payload.user, tasks: payload.tasks, events: payload.events });
    setLastAward(null);
  }

  function notifyBadges(ids = [], user) {
    if (!ids.length || !preferencesOf(user).badgeAlerts) return;

    setTimeout(() => {
      ids.forEach((id) => {
        const badge = badgeById(id);
        if (!badge) return;
        notify({
          title: "Badge unlocked",
          description: `${badge.name} — ${badge.description}`,
          icon: Award,
          duration: 5000,
        });
      });
    }, 100);
  }

  async function register({ name, email, password }) {
    try {
      applyAuthPayload(await api.register({ name, email, password }));
      return { ok: true };
    } catch (error) {
      return { ok: false, error: error.message };
    }
  }

  async function login({ email, password }) {
    try {
      applyAuthPayload(await api.login({ email, password }));
      return { ok: true };
    } catch (error) {
      return { ok: false, error: error.message };
    }
  }

  async function loginDemo() {
    try {
      applyAuthPayload(await api.loginDemo());
      return { ok: true };
    } catch (error) {
      return { ok: false, error: error.message };
    }
  }

  function logout() {
    api.logout().catch(() => {});
    clearToken();
    setState({ user: null, tasks: [], events: [] });
    setLastAward(null);
  }

  function resetAllData() {
    api
      .deleteAccount()
      .catch(() => {})
      .finally(() => {
        clearToken();
        setState({ user: null, tasks: [], events: [] });
        setLastAward(null);
      });
  }

  async function addTask(input) {
    if (!currentUser) return;
    try {
      const { task } = await api.createTask(input);
      setState((prev) => ({ ...prev, tasks: [...prev.tasks, task] }));
      notify({
        title: "Quest created",
        description: `+${task.xpReward} XP when completed`,
        icon: ListPlus,
      });
    } catch (error) {
      showError(error);
    }
  }

  async function updateTask(taskId, input) {
    try {
      const { task } = await api.updateTask(taskId, input);
      setState((prev) => ({
        ...prev,
        tasks: prev.tasks.map((item) => (item.id === taskId ? task : item)),
      }));
    } catch (error) {
      showError(error);
    }
  }

  async function deleteTask(taskId) {
    const task = state.tasks.find((item) => item.id === taskId);
    const taskIndex = state.tasks.findIndex((item) => item.id === taskId);
    if (!task) return;

    try {
      await api.deleteTask(taskId);
    } catch (error) {
      showError(error);
      return;
    }

    setState((prev) => ({ ...prev, tasks: prev.tasks.filter((item) => item.id !== taskId) }));

    notify({
      title: "Quest deleted",
      description: task.title,
      icon: Trash2,
      tone: "neutral",
      duration: 8000,
      action: {
        label: "Undo",
        onClick: async () => {
          try {
            const { task: restored } = await api.createTask(task);
            setState((prev) => {
              if (prev.tasks.some((item) => item.id === restored.id)) return prev;
              const tasks = [...prev.tasks];
              tasks.splice(Math.min(taskIndex, tasks.length), 0, restored);
              return { ...prev, tasks };
            });
          } catch (error) {
            showError(error);
          }
        },
      },
    });
  }

  async function toggleTaskComplete(taskId) {
    const task = state.tasks.find((item) => item.id === taskId);
    if (!task) return;

    const activityBefore = userActivityStreak(state.user, state.tasks).current;
    let result;

    try {
      result = await api.toggleTask(taskId);
    } catch (error) {
      showError(error);
      return;
    }

    setState((prev) => ({
      ...prev,
      user: result.user,
      tasks: prev.tasks.map((item) => (item.id === taskId ? result.task : item)),
    }));
    notifyBadges(result.newBadges, result.user);

    if (result.reopened) {
      setLastAward(null);
      notify({
        title: "Quest reopened",
        description: `−${Math.abs(result.reopened.xpDelta)} XP${
          result.reopened.removedMeters
            ? ` · −${formatDistance(result.reopened.removedMeters)}`
            : ""
        }`,
        icon: RotateCcw,
        tone: "neutral",
      });
      return;
    }

    setLastAward(result.lastAward);

    const { current } = computeStreak(result.task.completedDates, result.task.frequency);
    const extended = result.activityAfter > activityBefore;
    const streakLabel =
      extended && result.activityAfter > 1
        ? `${result.activityAfter}-day streak`
        : current > 1
          ? `${current}-${result.task.frequency === "weekly" ? "week" : "day"} streak`
          : null;

    const awardedXP = result.lastAward?.xpAwarded ?? result.task.xpReward;
    const capNote = result.lastAward?.hardCapped
      ? " · daily XP cap reached, still counts"
      : result.lastAward?.softCapped
        ? " · daily soft cap applied"
        : "";
    const distanceNote = result.lastAward?.meters
      ? ` · ${formatDistanceGain(result.lastAward.meters)}`
      : "";

    notify({
      title: awardedXP > 0 ? (
        <>
          <span className="text-[#E9C46A]">+{awardedXP} XP</span> earned
        </>
      ) : (
        "Quest complete"
      ),
      description: `“${result.task.title}” completed${distanceNote}${capNote}${
        streakLabel ? ` · ${streakLabel}` : ""
      }`,
      icon: Zap,
    });
  }

  async function selectJourneyCharacter(characterId) {
    try {
      const { user } = await api.updateJourney(characterId);
      setUser(user);
      return true;
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) return false;
      showError(error);
      return false;
    }
  }

  function updateAvatar(avatar) {
    if (!currentUser) return;
    const previousUser = state.user;
    setUser({ ...currentUser, avatar });

    api
      .updateAvatar(avatar)
      .then(({ user }) => setUser(user))
      .catch((error) => {
        setUser(previousUser);
        showError(error);
      });
  }

  async function updateProfile({ name, email }) {
    if (!currentUser) return { ok: false, error: "You need to be signed in." };

    const cleanName = name.trim();
    const emailNorm = email.trim().toLowerCase();

    if (!cleanName) return { ok: false, error: "Enter your name." };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailNorm)) {
      return { ok: false, error: "Enter a valid email address." };
    }

    try {
      const { user } = await api.updateProfile({ name: cleanName, email: emailNorm });
      setUser(user);
      return { ok: true };
    } catch (error) {
      return { ok: false, error: error.message };
    }
  }

  function updatePreferences(patch) {
    if (!currentUser) return;
    const previousUser = state.user;

    setUser({
      ...currentUser,
      preferences: { ...preferencesOf(currentUser), ...patch },
    });

    api
      .updatePreferences(patch)
      .then(({ user }) => setUser(user))
      .catch((error) => {
        setUser(previousUser);
        showError(error);
      });
  }

  async function addEvent(input) {
    if (!currentUser) return;
    try {
      const { event, user, newBadges } = await api.createEvent(input);
      setState((prev) => ({ ...prev, user, events: [...prev.events, event] }));
      notifyBadges(newBadges, user);
      notify({
        title: "Event created",
        description: event.title,
        icon: CalendarDays,
      });
    } catch (error) {
      showError(error);
    }
  }

  async function updateEvent(eventId, input) {
    try {
      const { event, user, newBadges } = await api.updateEvent(eventId, input);
      setState((prev) => ({
        ...prev,
        user,
        events: prev.events.map((item) => (item.id === eventId ? event : item)),
      }));
      notifyBadges(newBadges, user);
    } catch (error) {
      showError(error);
    }
  }

  async function deleteEvent(eventId) {
    const event = state.events.find((item) => item.id === eventId);
    const eventIndex = state.events.findIndex((item) => item.id === eventId);
    if (!event) return;

    try {
      const { user, newBadges } = await api.deleteEvent(eventId);
      setState((prev) => ({
        ...prev,
        user,
        events: prev.events.filter((item) => item.id !== eventId),
      }));
      notifyBadges(newBadges, user);
    } catch (error) {
      showError(error);
      return;
    }

    notify({
      title: "Event deleted",
      description: event.title,
      icon: Trash2,
      tone: "neutral",
      duration: event.photos?.length ? 15000 : 8000,
      action: {
        label: "Undo",
        onClick: async () => {
          try {
            const { event: restored, user, newBadges } = await api.createEvent(event);
            setState((prev) => {
              if (prev.events.some((item) => item.id === restored.id)) return prev;
              const events = [...prev.events];
              events.splice(Math.min(eventIndex, events.length), 0, restored);
              return { ...prev, user, events };
            });
            notifyBadges(newBadges, user);
          } catch (error) {
            showError(error);
          }
        },
      },
    });
  }

  async function addEventPhoto(eventId, payload) {
    try {
      const { event, user, newBadges } = await api.addEventPhoto(eventId, payload);
      setState((prev) => ({
        ...prev,
        user,
        events: prev.events.map((item) => (item.id === eventId ? event : item)),
      }));
      notifyBadges(newBadges, user);
      return event;
    } catch (error) {
      showError(error);
      return null;
    }
  }

  async function deleteEventPhoto(eventId, photoId) {
    try {
      const { event, user, newBadges } = await api.deleteEventPhoto(eventId, photoId);
      setState((prev) => ({
        ...prev,
        user,
        events: prev.events.map((item) => (item.id === eventId ? event : item)),
      }));
      notifyBadges(newBadges, user);
      return event;
    } catch (error) {
      showError(error);
      return null;
    }
  }

  async function setEventCover(eventId, photoId) {
    try {
      const { event, user, newBadges } = await api.setEventCover(eventId, photoId);
      setState((prev) => ({
        ...prev,
        user,
        events: prev.events.map((item) => (item.id === eventId ? event : item)),
      }));
      notifyBadges(newBadges, user);
      return event;
    } catch (error) {
      showError(error);
      return null;
    }
  }

  function addEventItem(eventId, text) {
    const event = state.events.find((item) => item.id === eventId);
    if (!event) return;
    const items = [...event.items, { id: uid(), text, done: false }];
    updateEvent(eventId, { items });
  }

  function toggleEventItem(eventId, itemId) {
    const event = state.events.find((item) => item.id === eventId);
    if (!event) return;
    const items = event.items.map((item) =>
      item.id === itemId ? { ...item, done: !item.done } : item
    );
    updateEvent(eventId, { items });
  }

  function removeEventItem(eventId, itemId) {
    const event = state.events.find((item) => item.id === eventId);
    if (!event) return;
    const items = event.items.filter((item) => item.id !== itemId);
    updateEvent(eventId, { items });
  }

  const value = {
    currentUser,
    preferences,
    userTasks,
    userEvents,
    register,
    login,
    loginDemo,
    logout,
    resetAllData,
    updateAvatar,
    updateProfile,
    updatePreferences,
    selectJourneyCharacter,
    lastAward,
    clearLastAward: () => setLastAward(null),
    addTask,
    updateTask,
    deleteTask,
    toggleTaskComplete,
    addEvent,
    updateEvent,
    deleteEvent,
    addEventItem,
    toggleEventItem,
    removeEventItem,
    addEventPhoto,
    deleteEventPhoto,
    setEventCover,
  };

  if (!ready) {
    return (
      <div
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
