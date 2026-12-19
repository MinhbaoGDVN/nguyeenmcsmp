import { kv } from "@vercel/kv";
import { isAdmin } from "../../lib/auth.js";

export default async function handler(req, res) {
  if (!(await isAdmin(req))) return res.status(401).json({ error: "Bạn không có quyền admin" });
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const id = String(req.body?.id || "");
  if (!id) return res.status(400).json({ error: "Thiếu id" });

  await kv.del("appeal:" + id);
  await kv.zrem("appeals", id);
  return res.status(200).json({ ok: true });
}
