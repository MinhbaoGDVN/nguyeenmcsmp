import { kv } from "@vercel/kv";
import { getSession } from "../lib/session.js";
import { publicView, cleanText } from "../lib/appeals.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const owner = await getSession(req);
  if (!owner) return res.status(401).json({ error: "Vui lòng đăng nhập" });

  const id = String(req.body?.id || "");
  const text = cleanText(req.body?.text);
  if (!id) return res.status(400).json({ error: "Thiếu mã đơn" });
  if (!text) return res.status(400).json({ error: "Tin nhắn trống" });

  const key = "appeal:" + id;
  const appeal = await kv.get(key);
  if (!appeal || appeal.owner !== owner) return res.status(404).json({ error: "Không tìm thấy đơn" });

  appeal.messages = [...(appeal.messages || []), { from: "player", text, at: new Date().toISOString() }];
  await kv.set(key, appeal);
  return res.status(200).json({ appeal: publicView(appeal) });
}
