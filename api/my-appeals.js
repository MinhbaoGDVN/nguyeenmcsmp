import { kv } from "@vercel/kv";
import { getSession } from "../lib/session.js";

export default async function handler(req, res) {
  const owner = await getSession(req);
  if (!owner) return res.status(401).json({ error: "Vui lòng đăng nhập" });

  const ids = await kv.zrange("user-appeals:" + owner, 0, -1, { rev: true });
  const items = ids.length ? await Promise.all(ids.map((id) => kv.get("appeal:" + id))) : [];
  const appeals = items.filter((a) => a && a.owner === owner).map((a) => ({
    id: a.id,
    name: a.name,
    type: a.type,
    date: a.date,
    status: a.status,
    createdAt: a.createdAt,
    messageCount: (a.messages || []).length,
  }));
  return res.status(200).json({ appeals });
}
