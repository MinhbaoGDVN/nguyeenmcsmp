import { kv } from "@vercel/kv";
import { isAdmin } from "../../lib/auth.js";
import { cleanText } from "../../lib/appeals.js";

export default async function handler(req, res) {
  if (!(await isAdmin(req))) return res.status(401).json({ error: "Bạn không có quyền admin" });
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const { id } = req.body || {};
  const text = cleanText(req.body?.text);
  if (!id || !text) return res.status(400).json({ error: "Thiếu nội dung" });

  const key = "appeal:" + String(id);
  const appeal = await kv.get(key);
  if (!appeal) return res.status(404).json({ error: "Không tìm thấy đơn" });

  appeal.messages = [...(appeal.messages || []), { from: "admin", text, at: new Date().toISOString() }];
  await kv.set(key, appeal);
  return res.status(200).json({ ok: true });
}
