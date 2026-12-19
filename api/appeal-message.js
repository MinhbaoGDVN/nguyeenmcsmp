import { kv } from "@vercel/kv";
import { hashToken, publicView, cleanText } from "../lib/appeals.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const { id, token } = req.body || {};
  const text = cleanText(req.body?.text);
  if (!id || !token) return res.status(400).json({ error: "Thiếu mã kháng cáo hoặc mã tra cứu" });
  if (!text) return res.status(400).json({ error: "Tin nhắn trống" });

  const key = "appeal:" + String(id);
  const appeal = await kv.get(key);
  if (!appeal || appeal.tokenHash !== hashToken(token)) {
    return res.status(404).json({ error: "Mã kháng cáo hoặc mã tra cứu không đúng" });
  }

  appeal.messages = [...(appeal.messages || []), { from: "player", text, at: new Date().toISOString() }];
  await kv.set(key, appeal);
  return res.status(200).json({ appeal: publicView(appeal) });
}
