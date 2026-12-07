import { PORT } from "./config.js";
import { closeDatabase, connectDatabase } from "./db.js";
import { pruneDemoAccounts } from "./demo.js";
import { IGNORED_LOCAL_STORAGE, PHOTO_STORAGE, ensureUploadDir, pruneOrphanUploads } from "./photos.js";
import { createApp } from "./app.js";
import { mailConfigured } from "./mail.js";

const app = createApp();

async function main() {
 await connectDatabase();
 await ensureUploadDir();
 pruneOrphanUploads().catch(() => {});
 pruneDemoAccounts().catch(() => {});
 console.log("Connected to MongoDB.");
 console.log(`Photo storage: ${PHOTO_STORAGE}.`);
 if (mailConfigured() && !process.env.PUBLIC_APP_URL) {
 console.warn(
 "Reset mail is configured but PUBLIC_APP_URL is not, so reset links point at this API host. Set PUBLIC_APP_URL to the site users open, for example https://visionquest.app."
 );
 }
 if (IGNORED_LOCAL_STORAGE) {
 console.warn(
 "PHOTO_STORAGE=local was ignored: this host has an ephemeral disk or runs in production, so photos are stored in MongoDB."
 );
 } else if (PHOTO_STORAGE === "local") {
 console.warn("PHOTO_STORAGE=local writes photos to this machine; use it for development only.");
 }
 app.listen(PORT, () => {
 console.log(`VisionQuest API listening on http://127.0.0.1:${PORT}`);
 });
 setInterval(() => pruneOrphanUploads().catch(() => {}), 6 * 60 * 60 * 1000).unref();
 setInterval(() => pruneDemoAccounts().catch(() => {}), 60 * 60 * 1000).unref();
}

for (const signal of ["SIGINT", "SIGTERM"]) {
 process.on(signal, async () => {
 await closeDatabase();
 process.exit(0);
 });
}

main().catch((error) => {
 console.error("Failed to start VisionQuest API:", error.message);
 process.exit(1);
});
