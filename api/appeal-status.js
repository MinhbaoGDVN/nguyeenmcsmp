import { kv } from "@vercel/kv";
import { getSession } from "../lib/session.js";
import { publicView } from "../lib/appeals.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const owner = await getSession(req);
  if (!owner) return res.status(401).json({ error: "Vui lòng đăng nhập" });

  const appeal = await kv.get("appeal:" + String(req.body?.id || ""));
  if (!appeal || appeal.owner !== owner) return res.status(404).json({ error: "Không tìm thấy đơn" });
  return res.status(200).json({ appeal: publicView(appeal) });
}
