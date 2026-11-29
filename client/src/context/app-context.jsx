import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { Award, CalendarDays, ListPlus, RotateCcw, Trash2, Zap } from "lucide-react";

import { todayISO, isoDaysAgo, isoDaysFromNow, weekKey } from "@/lib/date";
import { notify } from "@/lib/notify";
import {
  DEFAULT_XP,
  computeActivityStreak,
  computeStreak,
  earnedBadgeIds,
  badgeById,
} from "@/lib/gamification";
import { uid } from "@/lib/id";
import { isTaskDone } from "@/lib/tasks";

const STORAGE_KEY = "visionquest-data";

const AppContext = createContext(null);

const DEFAULT_PREFERENCES = {
  notificationDot: true,
  badgeAlerts: true,
  reduceMotion: false,
};

function preferencesOf(user) {
  return { ...DEFAULT_PREFERENCES, ...(user?.preferences ?? {}) };
}

export const DEMO_EMAIL = "demo@visionquest.app";
export const DEMO_PASSWORD = "demo123";

function makeTask(userId, { title, description = "", taskType, frequency, dueDate = null, xpReward, completedDates = [], eventId = null }) {
  return {
    id: uid(),
    userId,
    title,
    description,
    taskType,
    frequency,
    dueDate,
    xpReward: xpReward ?? DEFAULT_XP[frequency] ?? 10,
    completedDates,
    eventId,
    createdAt: new Date().toISOString(),
  };
}

function makeEvent(userId, { title, eventType, description = "", startDate = null, endDate = null, items = [] }) {
  return {
    id: uid(),
    userId,
    title,
    eventType,
    description,
    startDate,
    endDate,
    items: items.map((i) => ({ id: uid(), text: i.text, done: i.done ?? false })),
    createdAt: new Date().toISOString(),
  };
}

function starterTasks(userId) {
  return [
    makeTask(userId, { title: "Drink 8 glasses of water", description: "Stay hydrated throughout the day.", taskType: "habit", frequency: "daily" }),
    makeTask(userId, { title: "Morning workout", description: "30 minutes of exercise to start the day right.", taskType: "routine", frequency: "daily" }),
    makeTask(userId, { title: "Read 20 pages", description: "Read any book before going to bed.", taskType: "habit", frequency: "daily" }),
    makeTask(userId, { title: "Weekly grocery run", description: "Plan meals and buy food for the week.", taskType: "routine", frequency: "weekly" }),
    makeTask(userId, { title: "Review lecture notes", description: "Go over this week's notes.", taskType: "routine", frequency: "weekly" }),
    makeTask(userId, { title: "Clean and organize desk", description: "A tidy space keeps you focused.", taskType: "routine", frequency: "one-time", dueDate: isoDaysFromNow(3) }),
  ];
}

function demoUser() {
  const id = uid();
  const water = makeTask(id, {
    title: "Drink 8 glasses of water",
    description: "Stay hydrated throughout the day.",
    taskType: "habit",
    frequency: "daily",
    completedDates: [5, 4, 3, 2, 1].map((n) => isoDaysAgo(n)),
  });
  const workout = makeTask(id, {
    title: "Morning workout",
    description: "30 minutes of exercise to start the day right.",
    taskType: "routine",
    frequency: "daily",
    completedDates: [4, 3, 2, 1].map((n) => isoDaysAgo(n)),
  });
  const reading = makeTask(id, {
    title: "Read 20 pages",
    description: "Read any book before going to bed.",
    taskType: "habit",
    frequency: "daily",
    completedDates: [3, 1].map((n) => isoDaysAgo(n)),
  });
  const grocery = makeTask(id, {
    title: "Weekly grocery run",
    description: "Plan meals and buy food for the week.",
    taskType: "routine",
    frequency: "weekly",
    completedDates: [isoDaysAgo(6)],
  });

  const user = {
    id,
    name: "Demo Adventurer",
    email: DEMO_EMAIL,
    password: DEMO_PASSWORD,
    totalXP: 50 + 40 + 20 + 25,
    unlockedBadges: ["first-task", "streak-3", "first-event"],
    preferences: { ...DEFAULT_PREFERENCES },
    createdAt: new Date().toISOString(),
  };

  const events = [
    makeEvent(id, {
      title: "Weekend trip to Tagaytay",
      eventType: "Trip",
      description: "A short getaway — pack light and enjoy the view!",
      startDate: isoDaysFromNow(7),
      endDate: isoDaysFromNow(8),
      items: [
        { text: "Book a place to stay", done: true },
        { text: "Plan the itinerary", done: true },
        { text: "Pack clothes and toiletries", done: false },
        { text: "Charge camera and power bank", done: false },
      ],
    }),
    makeEvent(id, {
      title: "Final project defense",
      eventType: "Exam",
      description: "Present VisionQuest to the panel.",
      startDate: isoDaysFromNow(14),
      items: [
        { text: "Rehearse the demo script", done: false },
        { text: "Prepare slide deck", done: true },
        { text: "Test the live deployment", done: false },
      ],
    }),
  ];

  return {
    user,
    tasks: [
      ...[water, workout, reading, grocery],
      makeTask(id, { title: "Submit project proposal", description: "Final check and email to the instructor.", taskType: "event", frequency: "one-time", dueDate: isoDaysFromNow(2), eventId: events[1].id }),
    ],
    events,
  };
}

function loadInitialData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
  }
  return { users: [], sessionId: null, tasks: [], events: [] };
}

export function AppProvider({ children }) {
  const [data, setData] = useState(loadInitialData);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }, [data]);

  function syncBadges(next) {
    const user = next.users.find((u) => u.id === next.sessionId);
    if (!user) return next;

    const tasks = next.tasks.filter((t) => t.userId === user.id);
    const events = next.events.filter((e) => e.userId === user.id);
    const earned = earnedBadgeIds({ user, tasks, events });
    const fresh = earned.filter((id) => !user.unlockedBadges.includes(id));

    if (!fresh.length) return next;

    if (preferencesOf(user).badgeAlerts) {
      setTimeout(() => {
        fresh.forEach((id) => {
          const b = badgeById(id);
          notify({
            title: "Badge unlocked",
            description: `${b.name} — ${b.description}`,
            icon: Award,
            duration: 5000,
          });
        });
      }, 100);
    }

    return {
      ...next,
      users: next.users.map((u) =>
        u.id === user.id ? { ...u, unlockedBadges: [...u.unlockedBadges, ...fresh] } : u
      ),
    };
  }

  function addXP(userId, amount, base) {
    return {
      ...base,
      users: base.users.map((u) =>
        u.id === userId ? { ...u, totalXP: Math.max(0, u.totalXP + amount) } : u
      ),
    };
  }

  function register({ name, email, password }) {
    const emailNorm = email.trim().toLowerCase();
    if (data.users.some((u) => u.email.toLowerCase() === emailNorm)) {
      return { ok: false, error: "An account with that email already exists." };
    }
    const user = {
      id: uid(),
      name: name.trim(),
      email: emailNorm,
      password,
      totalXP: 0,
      unlockedBadges: [],
      preferences: { ...DEFAULT_PREFERENCES },
      createdAt: new Date().toISOString(),
    };

    let next = {
      ...data,
      users: [...data.users, user],
      sessionId: user.id,
      tasks: [...data.tasks, ...starterTasks(user.id)],
    };
    setData(next);
    return { ok: true };
  }

  function login({ email, password }) {
    const emailNorm = email.trim().toLowerCase();
    const user = data.users.find(
      (u) => u.email.toLowerCase() === emailNorm && u.password === password
    );
    if (!user) {
      return { ok: false, error: "Incorrect email or password." };
    }
    setData({ ...data, sessionId: user.id });
    return { ok: true };
  }

  function loginDemo() {
    const existing = data.users.find((u) => u.email === DEMO_EMAIL);
    if (existing) {
      setData({ ...data, sessionId: existing.id });
      return { ok: true };
    }
    const seeded = demoUser();
    setData({
      ...data,
      users: [...data.users, seeded.user],
      sessionId: seeded.user.id,
      tasks: [...data.tasks, ...seeded.tasks],
      events: [...data.events, ...seeded.events],
    });
    return { ok: true };
  }

  function logout() {
    setData({ ...data, sessionId: null });
  }

  function resetAllData() {
    localStorage.removeItem(STORAGE_KEY);
    setData({ users: [], sessionId: null, tasks: [], events: [] });
  }

  function addTask(input) {
    const user = currentUser;
    if (!user) return;
    const task = makeTask(user.id, {
      ...input,
      xpReward: input.xpReward || DEFAULT_XP[input.frequency] || 10,
    });
    const next = { ...data, tasks: [...data.tasks, task] };
    setData(next);
    notify({
      title: "Quest created",
      description: `+${task.xpReward} XP when completed`,
      icon: ListPlus,
    });
  }

  function updateTask(taskId, input) {
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? { ...t, ...input, xpReward: input.xpReward || t.xpReward }
          : t
      ),
    }));
  }

  function deleteTask(taskId) {
    const task = data.tasks.find((t) => t.id === taskId);
    const taskIndex = data.tasks.findIndex((t) => t.id === taskId);

    setData((prev) => ({ ...prev, tasks: prev.tasks.filter((t) => t.id !== taskId) }));

    if (!task) return;

    notify({
      title: "Quest deleted",
      description: task.title,
      icon: Trash2,
      tone: "neutral",
      duration: 8000,
      action: {
        label: "Undo",
        onClick: () => {
          setData((prev) => {
            if (prev.tasks.some((t) => t.id === task.id)) return prev;
            const tasks = [...prev.tasks];
            tasks.splice(Math.min(taskIndex, tasks.length), 0, task);
            return { ...prev, tasks };
          });
        },
      },
    });
  }

  function toggleTaskComplete(taskId) {
    const task = data.tasks.find((t) => t.id === taskId);
    if (!task) return;

    const activityBefore = computeActivityStreak(
      data.tasks.filter((t) => t.userId === task.userId)
    ).current;
    const today = todayISO();
    const alreadyDone = isTaskDone(task, today);
    let completedDates;
    let removedCount = 0;

    if (!alreadyDone) {
      completedDates = [...task.completedDates, today];
    } else if (task.frequency === "weekly") {
      const currentWeek = weekKey(today);
      completedDates = task.completedDates.filter(
        (date) => weekKey(date) !== currentWeek
      );
      removedCount = task.completedDates.length - completedDates.length;
    } else if (task.frequency === "daily") {
      completedDates = task.completedDates.filter((date) => date !== today);
      removedCount = task.completedDates.length - completedDates.length;
    } else {
      completedDates = [];
      removedCount = task.completedDates.length;
    }

    const xpDelta = alreadyDone
      ? -task.xpReward * Math.max(removedCount, 1)
      : task.xpReward;

    let next = { ...data, tasks: data.tasks.map((t) => (t.id === taskId ? { ...t, completedDates } : t)) };
    next = addXP(task.userId, xpDelta, next);
    next = syncBadges(next);
    setData(next);

    if (alreadyDone) {
      notify({
        title: "Quest reopened",
        description: `−${task.xpReward} XP`,
        icon: RotateCcw,
        tone: "neutral",
      });
    } else {
      const { current } = computeStreak(completedDates, task.frequency);
      const activityAfter = computeActivityStreak(
        next.tasks.filter((t) => t.userId === task.userId)
      ).current;
      const extended = activityAfter > activityBefore;

      const streakLabel =
        extended && activityAfter > 1
          ? `${activityAfter}-day streak`
          : current > 1
            ? `${current}-${task.frequency === "weekly" ? "week" : "day"} streak`
            : null;

      notify({
        title: (
          <>
            <span className="text-[#E9C46A]">+{task.xpReward} XP</span> earned
          </>
        ),
        description: `“${task.title}” completed${streakLabel ? ` · ${streakLabel}` : ""}`,
        icon: Zap,
      });
    }
  }

  function updateAvatar(avatar) {
    const user = currentUser;
    if (!user) return;
    setData((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === user.id ? { ...u, avatar } : u)),
    }));
  }

  function updateProfile({ name, email }) {
    const user = currentUser;
    if (!user) return { ok: false, error: "You need to be signed in." };

    const cleanName = name.trim();
    const emailNorm = email.trim().toLowerCase();

    if (!cleanName) return { ok: false, error: "Enter your name." };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailNorm)) {
      return { ok: false, error: "Enter a valid email address." };
    }
    if (
      data.users.some(
        (u) => u.id !== user.id && u.email.toLowerCase() === emailNorm
      )
    ) {
      return { ok: false, error: "That email is already in use." };
    }

    setData((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === user.id ? { ...u, name: cleanName, email: emailNorm } : u
      ),
    }));
    return { ok: true };
  }

  function updatePreferences(patch) {
    const user = currentUser;
    if (!user) return;
    setData((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === user.id
          ? { ...u, preferences: { ...preferencesOf(u), ...patch } }
          : u
      ),
    }));
  }

  function addEvent(input) {
    const user = currentUser;
    if (!user) return;
    const event = makeEvent(user.id, input);
    const next = syncBadges({ ...data, events: [...data.events, event] });
    setData(next);
    notify({
      title: "Event created",
      description: event.title,
      icon: CalendarDays,
    });
  }

  function updateEvent(eventId, input) {
    setData((prev) => ({
      ...prev,
      events: prev.events.map((e) => (e.id === eventId ? { ...e, ...input } : e)),
    }));
  }

  function deleteEvent(eventId) {
    const event = data.events.find((e) => e.id === eventId);
    const eventIndex = data.events.findIndex((e) => e.id === eventId);

    setData((prev) => ({ ...prev, events: prev.events.filter((e) => e.id !== eventId) }));

    if (!event) return;

    notify({
      title: "Event deleted",
      description: event.title,
      icon: Trash2,
      tone: "neutral",
      duration: 8000,
      action: {
        label: "Undo",
        onClick: () => {
          setData((prev) => {
            if (prev.events.some((e) => e.id === event.id)) return prev;
            const events = [...prev.events];
            events.splice(Math.min(eventIndex, events.length), 0, event);
            return { ...prev, events };
          });
        },
      },
    });
  }

  function addEventItem(eventId, text) {
    setData((prev) => ({
      ...prev,
      events: prev.events.map((e) =>
        e.id === eventId
          ? { ...e, items: [...e.items, { id: uid(), text, done: false }] }
          : e
      ),
    }));
  }

  function toggleEventItem(eventId, itemId) {
    const next = {
      ...data,
      events: data.events.map((e) =>
        e.id === eventId
          ? {
              ...e,
              items: e.items.map((i) =>
                i.id === itemId ? { ...i, done: !i.done } : i
              ),
            }
          : e
      ),
    };
    setData(syncBadges(next));
  }

  function removeEventItem(eventId, itemId) {
    setData((prev) => ({
      ...prev,
      events: prev.events.map((e) =>
        e.id === eventId ? { ...e, items: e.items.filter((i) => i.id !== itemId) } : e
      ),
    }));
  }

  const currentUser = useMemo(
    () => data.users.find((u) => u.id === data.sessionId) ?? null,
    [data]
  );

  const preferences = useMemo(() => preferencesOf(currentUser), [currentUser]);

  useEffect(() => {
    document.documentElement.dataset.reduceMotion = preferences.reduceMotion
      ? "true"
      : "false";
  }, [preferences.reduceMotion]);

  const userTasks = useMemo(
    () => (currentUser ? data.tasks.filter((t) => t.userId === currentUser.id) : []),
    [data, currentUser]
  );

  const userEvents = useMemo(
    () => (currentUser ? data.events.filter((e) => e.userId === currentUser.id) : []),
    [data, currentUser]
  );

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
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
