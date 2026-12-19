import { kv } from "@vercel/kv";
import { isAdmin } from "../../lib/auth.js";

const STATUSES = ["pending", "approved", "rejected"];

export default async function handler(req, res) {
  if (!(await isAdmin(req))) return res.status(401).json({ error: "Bạn không có quyền admin" });
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const { id, status, note } = req.body || {};
  if (!id || !STATUSES.includes(status)) return res.status(400).json({ error: "Dữ liệu không hợp lệ" });

  const appeal = await kv.get("appeal:" + id);
  if (!appeal) return res.status(404).json({ error: "Không tìm thấy đơn" });

  const updated = { ...appeal, status, note: String(note || "").slice(0, 1000), updatedAt: new Date().toISOString() };
  await kv.set("appeal:" + id, updated);
  return res.status(200).json({ ok: true, appeal: updated });
}
