import { uid } from "../../client/src/lib/id.js";
import { isoDaysAgo, isoDaysFromNow, todayISO } from "../../client/src/lib/date.js";
import { DEFAULT_XP } from "../../client/src/lib/gamification.js";
import { awardForTask } from "../../client/src/lib/journey.js";
import { hashPassword } from "./security.js";

export const DEMO_EMAIL = "demo@visionquest.app";
export const DEMO_PASSWORD = "demo123";
export const DEMO_VERSION = 2;
export const DEMO_TTL_MS = 24 * 60 * 60 * 1000;

export const DEFAULT_PREFERENCES = {
  notificationDot: true,
  badgeAlerts: true,
  reduceMotion: false,
};

export function makeTask(userId, {
  title,
  description = "",
  taskType,
  frequency,
  dueDate = null,
  xpReward,
  completedDates = [],
  eventId = null,
  id = uid(),
}) {
  return {
    _id: id,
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

export function makeEvent(userId, {
  title,
  eventType,
  description = "",
  startDate = null,
  endDate = null,
  items = [],
  id = uid(),
}) {
  return {
    _id: id,
    userId,
    title,
    eventType,
    description,
    startDate,
    endDate,
    items: items.map((item) => ({ id: uid(), text: item.text, done: item.done ?? false })),
    createdAt: new Date().toISOString(),
  };
}

export function starterTasks(userId) {
  return [
    makeTask(userId, { title: "Drink 8 glasses of water", description: "Stay hydrated throughout the day.", taskType: "habit", frequency: "daily" }),
    makeTask(userId, { title: "Morning workout", description: "30 minutes of exercise to start the day right.", taskType: "routine", frequency: "daily" }),
    makeTask(userId, { title: "Read 20 pages", description: "Read any book before going to bed.", taskType: "habit", frequency: "daily" }),
    makeTask(userId, { title: "Weekly grocery run", description: "Plan meals and buy food for the week.", taskType: "routine", frequency: "weekly" }),
    makeTask(userId, { title: "Review lecture notes", description: "Go over this week's notes.", taskType: "routine", frequency: "weekly" }),
    makeTask(userId, { title: "Clean and organize desk", description: "A tidy space keeps you focused.", taskType: "routine", frequency: "one-time", dueDate: isoDaysFromNow(3) }),
  ];
}

export function demoSeed({ asTemplate = false } = {}) {
  // The template is built in memory and never inserted, so every visitor gets
  // a private copy: edits, deletions, and photo uploads stay theirs alone.
  const id = uid();
  const today = todayISO();

  const sprint = makeEvent(id, {
    title: "Design sprint",
    eventType: "Meeting",
    description: "Three days to turn rough flows into a clickable prototype.",
    startDate: isoDaysAgo(1),
    endDate: isoDaysFromNow(1),
    items: [
      { text: "Draft the core flows", done: true },
      { text: "Review with the team", done: false },
      { text: "Ship the clickable prototype", done: false },
    ],
  });
  const coast = makeEvent(id, {
    title: "Coast trip",
    eventType: "Trip",
    description: "A long weekend with no itinerary after breakfast.",
    startDate: isoDaysFromNow(4),
    endDate: isoDaysFromNow(6),
    items: [
      { text: "Book the cottage", done: true },
      { text: "Plan the coastal route", done: true },
      { text: "Pack a bag", done: false },
      { text: "Charge the camera", done: false },
    ],
  });
  const inspection = makeEvent(id, {
    title: "Apartment inspection",
    eventType: "Other",
    description: "Annual walkthrough with the building manager.",
    startDate: isoDaysFromNow(9),
  });
  const defense = makeEvent(id, {
    title: "Thesis defense",
    eventType: "Exam",
    description: "Twenty minutes, one panel, and the work of a whole term.",
    startDate: isoDaysFromNow(11),
    items: [
      { text: "Rehearse the opening", done: true },
      { text: "Print the handout", done: true },
      { text: "Check the projector", done: true },
    ],
  });
  const wedding = makeEvent(id, {
    title: "Cousin's wedding",
    eventType: "Wedding",
    description: "Ceremony at four, dinner and dancing after.",
    startDate: isoDaysFromNow(18),
    items: [
      { text: "RSVP to the venue", done: true },
      { text: "Book the hotel", done: false },
      { text: "Pick up the gift", done: false },
    ],
  });
  const birthday = makeEvent(id, {
    title: "Birthday dinner",
    eventType: "Birthday",
    description: "A quiet dinner for eight at the corner table.",
    startDate: isoDaysAgo(18),
    items: [
      { text: "Reserve the corner table", done: true },
      { text: "Order the cake", done: true },
    ],
  });
  const events = [sprint, coast, inspection, defense, wedding, birthday];

  const oldRun = Array.from({ length: 30 }, (_, index) => isoDaysAgo(47 - index));
  const currentRun = Array.from({ length: 12 }, (_, index) => isoDaysAgo(11 - index));

  const renew = makeTask(id, {
    title: "Renew gym membership",
    description: "The yearly rate goes up at the end of the month.",
    taskType: "routine",
    frequency: "one-time",
    dueDate: isoDaysAgo(3),
    xpReward: 20,
  });
  const send = makeTask(id, {
    title: "Send rent receipt",
    description: "Email the signed receipt to the landlord.",
    taskType: "routine",
    frequency: "one-time",
    dueDate: today,
    xpReward: 15,
  });
  const reading = makeTask(id, {
    title: "Read 20 pages",
    description: "Twenty pages before bed, no phone on the nightstand.",
    taskType: "habit",
    frequency: "daily",
    completedDates: oldRun,
    xpReward: 20,
  });
  const mealPrep = makeTask(id, {
    title: "Meal prep for the week",
    description: "Three lunches and a pot of soup for the freezer.",
    taskType: "routine",
    frequency: "weekly",
    xpReward: 25,
  });
  const morning = makeTask(id, {
    title: "Morning movement",
    description: "A short run or twenty minutes of stretching before work.",
    taskType: "routine",
    frequency: "daily",
    completedDates: currentRun,
    xpReward: 15,
  });
  const water = makeTask(id, {
    title: "Drink 8 glasses of water",
    description: "Keep the bottle on the desk and refill it after lunch.",
    taskType: "habit",
    frequency: "daily",
    completedDates: [today],
    xpReward: 10,
  });
  const weeklyReset = makeTask(id, {
    title: "Weekly reset",
    description: "Clear the inbox, review the calendar, and pick three priorities.",
    taskType: "routine",
    frequency: "weekly",
    completedDates: [21, 14, 7, 0].map((days) => isoDaysAgo(days)),
    xpReward: 30,
  });
  const buyTickets = makeTask(id, {
    title: "Buy train tickets",
    description: "Window seats for the Friday evening train.",
    taskType: "routine",
    frequency: "one-time",
    dueDate: isoDaysFromNow(5),
    xpReward: 20,
  });
  const bookCottage = makeTask(id, {
    title: "Book the coast cottage",
    description: "The one with the small kitchen and the east-facing porch.",
    taskType: "event",
    frequency: "one-time",
    dueDate: isoDaysAgo(6),
    completedDates: [isoDaysAgo(7)],
    xpReward: 30,
    eventId: coast._id,
  });
  const packCoast = makeTask(id, {
    title: "Pack for the coast",
    description: "One bag, one camera, no laptop.",
    taskType: "event",
    frequency: "one-time",
    dueDate: isoDaysFromNow(3),
    xpReward: 30,
    eventId: coast._id,
  });
  const rehearse = makeTask(id, {
    title: "Rehearse the defense",
    description: "Run the opening twice and time the handoff to the slides.",
    taskType: "event",
    frequency: "one-time",
    dueDate: isoDaysFromNow(1),
    xpReward: 25,
    eventId: defense._id,
  });
  const printDraft = makeTask(id, {
    title: "Print thesis draft",
    description: "A clean copy for the panel, double-sided and bound.",
    taskType: "event",
    frequency: "one-time",
    dueDate: isoDaysAgo(8),
    completedDates: [isoDaysAgo(9)],
    xpReward: 20,
    eventId: defense._id,
  });

  const tasks = [renew, send, reading, mealPrep, morning, water, weeklyReset, buyTickets, bookCottage, packCoast, rehearse, printDraft];

  const awards = {};
  tasks.forEach((task) => {
    const dates = [...new Set(task.completedDates ?? [])];
    if (!dates.length) return;
    const multiplier = task._id === reading._id ? 1 : 1.5;
    awards[task._id] = Object.fromEntries(
      dates.map((date) => [date, awardForTask({ ...task, id: task._id }, multiplier, true)])
    );
  });

  const totalXP = tasks.reduce(
    (sum, task) => sum + task.xpReward * (task.completedDates?.length ?? 0),
    0
  );

  const user = {
    _id: id,
    name: "Maya Reyes",
    email: asTemplate ? "demo-template@visionquest.invalid" : DEMO_EMAIL,
    passwordHash: asTemplate ? null : hashPassword(DEMO_PASSWORD),
    totalXP,
    unlockedBadges: [
      "first-task",
      "streak-3",
      "streak-7",
      "streak-30",
      "level-5",
      "level-10",
      "tasks-10",
      "first-event",
      "event-ready",
    ],
    preferences: { ...DEFAULT_PREFERENCES },
    journey: { characterId: "totem", awards, initialized: true },
    createdAt: new Date(Date.now() - 96 * 24 * 60 * 60 * 1000).toISOString(),
    demoVersion: DEMO_VERSION,
  };

  return { user, tasks, events };
}
