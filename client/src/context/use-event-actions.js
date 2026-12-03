import { useRef } from "react";
import { CalendarDays, Trash2 } from "lucide-react";

import { api } from "@/lib/api";
import { uid } from "@/lib/id";
import { notify } from "@/lib/notify";

import { notifyBadges, showError } from "./app-helpers";

export function useEventActions({ state, setState }) {
 // Checklist writes are queued per event so this tab's changes land in order.
 // The server writes per item too, so another device racing us is safe.
 const checklistQueueRef = useRef(new Map());

 function queueChecklistWrite(eventId, request) {
 const queue = checklistQueueRef.current.get(eventId) ?? { chain: Promise.resolve(), send: null };
 const previous = queue.send;

 const send = async () => {
 if (previous) {
 try {
 await previous;
 } catch {
 // The failed write already surfaced its own error.
 }
 }

 let result;
 try {
 result = await request();
 } catch (error) {
 showError(error);
 // Re-sync so the list shows what the server actually stored.
 api
 .session()
 .then((payload) => setState({ user: payload.user, tasks: payload.tasks, events: payload.events }))
 .catch(() => {});
 throw error;
 }

 if (!result) return;

 const { event: saved, user, newBadges } = result;
 setState((prev) => ({
 ...prev,
 user,
 events: prev.events.map((item) => (item.id === eventId ? saved : item)),
 }));
 notifyBadges(newBadges, user);
 };

 queue.send = send;
 queue.chain = queue.chain.then(send, send).catch(() => {});
 checklistQueueRef.current.set(eventId, queue);
 return queue.chain;
 }

 async function addEvent(input) {
 if (!state.user) return;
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

 async function updateEvent(eventId, input, itemsBefore = null) {
 const { items, ...metadata } = input;
 try {
 const { event, user, newBadges } = await api.updateEvent(eventId, metadata);
 setState((prev) => ({
 ...prev,
 user,
 events: prev.events.map((item) => (item.id === eventId ? event : item)),
 }));
 notifyBadges(newBadges, user);
 } catch (error) {
 showError(error);
 return;
 }

 // The editor's list is a snapshot. Apply only what actually changed, one
 // item at a time, so concurrent ticks or additions are never overwritten.
 if (Array.isArray(items) && Array.isArray(itemsBefore)) {
 await syncEventItems(eventId, itemsBefore, items);
 }
 }

 function syncEventItems(eventId, beforeItems, nextItems) {
 const before = new Map((beforeItems ?? []).map((item) => [item.id, item]));
 const after = new Map((nextItems ?? []).map((item) => [item.id, item]));
 const writes = [];

 for (const item of before.values()) {
 if (!after.has(item.id)) {
 writes.push(queueChecklistWrite(eventId, () => api.removeEventItem(eventId, item.id)));
 }
 }

 for (const item of nextItems) {
 const previous = before.get(item.id);
 if (!previous) {
 writes.push(queueChecklistWrite(eventId, () => api.addEventItem(eventId, { ...item })));
 continue;
 }
 if (previous.text.trim() !== item.text.trim()) {
 writes.push(queueChecklistWrite(eventId, () => api.updateEventItem(eventId, item.id, { text: item.text })));
 }
 if (Boolean(previous.done) !== Boolean(item.done)) {
 writes.push(queueChecklistWrite(eventId, () => api.toggleEventItem(eventId, item.id)));
 }
 }

 return Promise.all(writes);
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
 queueChecklistWrite(eventId, () => api.addEventItem(eventId, { id: uid(), text }));
 }

 function toggleEventItem(eventId, itemId) {
 queueChecklistWrite(eventId, () => api.toggleEventItem(eventId, itemId));
 }

 function removeEventItem(eventId, itemId) {
 queueChecklistWrite(eventId, () => api.removeEventItem(eventId, itemId));
 }

 return {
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
}