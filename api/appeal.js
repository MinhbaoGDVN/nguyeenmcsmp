import { kv } from "@vercel/kv";
import { getSession } from "../lib/session.js";
import { cleanText, publicView } from "../lib/appeals.js";

const FIELDS = ["name", "uid", "type", "date", "reason", "proof", "contact"];

async function create(req, res, owner) {
  const body = req.body || {};
  const data = {};
  for (const f of FIELDS) data[f] = cleanText(body[f]).slice(0, 1500);
  if (!data.name || !data.type || !data.date || !data.reason || !data.contact) {
    return res.status(400).json({ error: "Thiếu thông tin bắt buộc" });
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data.date)) {
    return res.status(400).json({ error: "Ngày xử phạt không hợp lệ" });
  }
  if (data.proof && !/^https?:\/\//i.test(data.proof)) {
    return res.status(400).json({ error: "Link bằng chứng phải bắt đầu bằng http:// hoặc https://" });
  }
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const appeal = { id, owner, ...data, status: "pending", note: "", messages: [], createdAt: new Date().toISOString() };
  await kv.set("appeal:" + id, appeal);
  await kv.zadd("appeals", { score: Date.now(), member: id });
  await kv.zadd("user-appeals:" + owner, { score: Date.now(), member: id });
  return res.status(200).json({ ok: true, id });
}

async function myAppeals(req, res, owner) {
  const ids = await kv.zrange("user-appeals:" + owner, 0, -1, { rev: true });
  const items = ids.length ? await Promise.all(ids.map((id) => kv.get("appeal:" + id))) : [];
  const appeals = items.filter((a) => a && a.owner === owner).map((a) => ({
    id: a.id, name: a.name, type: a.type, date: a.date, status: a.status,
    createdAt: a.createdAt, messageCount: (a.messages || []).length,
  }));
  return res.status(200).json({ appeals });
}

async function status(req, res, owner) {
  const appeal = await kv.get("appeal:" + String(req.body?.id || ""));
  if (!appeal || appeal.owner !== owner) return res.status(404).json({ error: "Không tìm thấy đơn" });
  return res.status(200).json({ appeal: publicView(appeal) });
}

async function message(req, res, owner) {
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

export default async function handler(req, res) {
  const action = req.query.action || "create";

  const owner = await getSession(req);
  if (!owner) return res.status(401).json({ error: "Vui lòng đăng nhập" });

  if (action === "my-appeals") {
    if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
    return myAppeals(req, res, owner);
  }

  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  if (action === "create") return create(req, res, owner);
  if (action === "status") return status(req, res, owner);
  if (action === "message") return message(req, res, owner);
  return res.status(404).json({ error: "Không tìm thấy" });
}
