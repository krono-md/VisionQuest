import { createHash, randomBytes } from "node:crypto";

export function newToken(bytes = 32) {
  return randomBytes(bytes).toString("hex");
}

export function hashToken(token) {
  return createHash("sha256").update(String(token)).digest("hex");
}

export function createUndoToken(userId, taskId) {
  const token = newToken(24);
  return { token, hash: hashToken(`${userId}:${taskId}:${token}`) };
}

export function undoTokenMatches(userId, taskId, token, hash) {
  if (!token || !hash) return false;
  const candidate = Buffer.from(hashToken(`${userId}:${taskId}:${token}`), "hex");
  const known = Buffer.from(String(hash), "hex");
  if (candidate.length !== known.length) return false;
  let diff = 0;
  for (let index = 0; index < candidate.length; index++) diff |= candidate[index] ^ known[index];
  return diff === 0;
}
