import { Award } from "lucide-react";

import { badgeById } from "@/lib/gamification";
import { notify } from "@/lib/notify";

export const DEFAULT_PREFERENCES = {
 notificationDot: true,
 badgeAlerts: true,
 reduceMotion: false,
};

export function preferencesOf(user) {
 return { ...DEFAULT_PREFERENCES, ...(user?.preferences ?? {}) };
}

export function showError(error) {
 notify({
 title: "Something went wrong",
 description: error?.message ?? "Please try again.",
 tone: "neutral",
 });
}

export function notifyBadges(ids = [], user) {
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