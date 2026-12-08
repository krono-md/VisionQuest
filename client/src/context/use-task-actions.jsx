import { ListPlus, RotateCcw, Trash2, Zap } from "lucide-react";

import { api } from "@/lib/api";
import { formatDistance, formatDistanceGain, userActivityStreak } from "@/lib/journey";
import { computeStreak } from "@/lib/gamification";
import { notify } from "@/lib/notify";

import { notifyBadges, showError } from "./app-helpers";

export function useTaskActions({
 state,
 setState,
 currentUser,
 pendingTaskIds,
 setPendingTaskIds,
 setLastAward,
}) {
 async function addTask(input) {
 if (!currentUser) return null;
 try {
 const { task } = await api.createTask(input);
 setState((prev) => ({ ...prev, tasks: [...prev.tasks, task] }));
 notify({
 title: "Quest created",
 description: `+${task.xpReward} XP when completed`,
 icon: ListPlus,
 });
 return task;
 } catch (error) {
 showError(error);
 return null;
 }
 }

 async function updateTask(taskId, input) {
 try {
 const { task } = await api.updateTask(taskId, input);
 setState((prev) => ({
 ...prev,
 tasks: prev.tasks.map((item) => (item.id === taskId ? task : item)),
 }));
 return task;
 } catch (error) {
 showError(error);
 return null;
 }
 }

 async function deleteTask(taskId) {
 const task = state.tasks.find((item) => item.id === taskId);
 const taskIndex = state.tasks.findIndex((item) => item.id === taskId);
 if (!task) return;

 let undoToken = null;

 try {
 const deleted = await api.deleteTask(taskId);
 undoToken = deleted?.undoToken ?? null;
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
 const { task: restored } = await api.createTask({ ...task, undoToken });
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
 if (!task || pendingTaskIds.has(taskId)) return;

 const activityBefore = userActivityStreak(state.user, state.tasks, state.user?.today).current;
 let result;
 setPendingTaskIds((prev) => new Set(prev).add(taskId));

 try {
 result = await api.toggleTask(taskId);
 } catch (error) {
 showError(error);
 return;
 } finally {
 setPendingTaskIds((prev) => {
 const next = new Set(prev);
 next.delete(taskId);
 return next;
 });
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

 setLastAward(result.lastAward ? { ...result.lastAward, receivedAt: Date.now() } : null);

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
    ? " · daily XP cap reached, distance still counts"
    : result.lastAward?.softCapped
    ? ` · daily XP soft cap, +${awardedXP} of +${result.lastAward.xpRequested} XP`
    : "";
  const dropNote = result.lastAward?.collectibleCapped
    ? " · daily collectible cap reached"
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
 description: `“${result.task.title}” completed${distanceNote}${capNote}${dropNote}${
 streakLabel ? ` · ${streakLabel}` : ""
 }`,
 icon: Zap,
 });
 }

 return { addTask, updateTask, deleteTask, toggleTaskComplete };
}