import { api, ApiError, clearToken } from "@/lib/api";

import { preferencesOf, showError } from "./app-helpers";

// Sign-in, session, profile, and journey identity. Everything here owns the
// user half of the store; the task and event hooks own their own collections.
export function useAuthActions({ state, setState, setLastAward }) {
 const currentUser = state.user;

 function setUser(user) {
 setState((prev) => ({ ...prev, user }));
 }

 function applySession(payload) {
 setState({ user: payload.user, tasks: payload.tasks, events: payload.events });
 }

 function applyAuthPayload(payload) {
 clearToken();
 applySession(payload);
 setLastAward(null);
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

 // Resolves with the saved user, or null when the upload failed, so callers
 // only report success once the server actually stored the picture.
 async function updateAvatar(avatar) {
 if (!currentUser) return null;
 try {
 const { user } = await api.updateAvatar(avatar);
 setUser(user);
 return user;
 } catch (error) {
 showError(error);
 return null;
 }
 }

 async function updateProfile({ name, email }) {
 if (!currentUser) return { ok: false, error: "You need to be signed in.", field: "form" };

 const cleanName = name.trim();
 const emailNorm = email.trim().toLowerCase();

 if (!cleanName) return { ok: false, error: "Enter your name.", field: "name" };
 if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailNorm)) {
 return { ok: false, error: "Enter a valid email address.", field: "email" };
 }

 try {
 const { user } = await api.updateProfile({ name: cleanName, email: emailNorm });
 setUser(user);
 return { ok: true };
 } catch (error) {
 const field = /email/i.test(error.message)
 ? "email"
 : /name/i.test(error.message)
 ? "name"
 : "form";
 return { ok: false, error: error.message, field };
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

 return {
 register,
 login,
 loginDemo,
 logout,
 resetAllData,
 updateAvatar,
 updateProfile,
 updatePreferences,
 selectJourneyCharacter,
 };
}
