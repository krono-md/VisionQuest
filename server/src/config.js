export const PORT = Number(process.env.PORT ?? 4000);

export const MONGO_URL = process.env.MONGODB_URI ?? "mongodb://127.0.0.1:27017";
export const DB_NAME = process.env.MONGODB_DB ?? "visionquest";

export const SESSION_TTL_DAYS = 30;
