import { kv } from "@vercel/kv";
import { isAdmin } from "../../lib/auth.js";

export default async function handler(req, res) {
  if (!(await isAdmin(req))) return res.status(401).json({ error: "Bạn không có quyền admin" });
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });

  const ids = await kv.zrange("appeals", 0, -1, { rev: true });
  const items = ids.length ? await Promise.all(ids.map((id) => kv.get("appeal:" + id))) : [];
  return res.status(200).json({ appeals: items.filter(Boolean) });
}
