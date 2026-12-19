import { kv } from "@vercel/kv";
import { hashToken, publicView } from "../lib/appeals.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const { id, token } = req.body || {};
  if (!id || !token) return res.status(400).json({ error: "Thiếu mã kháng cáo hoặc mã tra cứu" });

  const appeal = await kv.get("appeal:" + String(id));
  if (!appeal || appeal.tokenHash !== hashToken(token)) {
    return res.status(404).json({ error: "Mã kháng cáo hoặc mã tra cứu không đúng" });
  }
  return res.status(200).json({ appeal: publicView(appeal) });
}
