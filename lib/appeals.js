import { createHash, randomBytes } from "node:crypto";

export const MAX_MSG = 1000;

export function newToken() {
  return randomBytes(18).toString("base64url");
}

export function hashToken(token) {
  return createHash("sha256").update(String(token)).digest("hex");
}

// Dữ liệu trả về cho người chơi (không lộ tokenHash, contact)
export function publicView(a) {
  return {
    id: a.id,
    type: a.type,
    date: a.date,
    status: a.status,
    note: a.note || "",
    createdAt: a.createdAt,
    messages: a.messages || [],
  };
}

export function cleanText(v) {
  return String(v ?? "").trim().slice(0, MAX_MSG);
}
