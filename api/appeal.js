import { kv } from "@vercel/kv";
import { newToken, hashToken, cleanText } from "../lib/appeals.js";

const FIELDS = ["name", "uid", "type", "date", "reason", "proof", "contact"];

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const body = req.body || {};
  const data = {};
  for (const f of FIELDS) data[f] = cleanText(body[f]).slice(0, 1500);

  if (!data.name || !data.type || !data.date || !data.reason || !data.contact) {
    return res.status(400).json({ error: "Thiếu thông tin bắt buộc" });
  }

  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const token = newToken();
  const appeal = {
    id,
    ...data,
    status: "pending",
    note: "",
    messages: [],
    tokenHash: hashToken(token),
    createdAt: new Date().toISOString(),
  };

  await kv.set("appeal:" + id, appeal);
  await kv.zadd("appeals", { score: Date.now(), member: id });

  return res.status(200).json({ ok: true, id, token });
}
