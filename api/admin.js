import { kv } from "@vercel/kv";
import { currentAdmin, findAdminByCode, sessionValue, loadAdmins, ADMIN_COOKIE } from "../lib/auth.js";
import { createSession } from "../lib/session.js";
import { cleanText } from "../lib/appeals.js";

const STATUSES = ["pending", "approved", "rejected"];

async function login(req, res) {
  if (loadAdmins().length === 0) return res.status(500).json({ error: "Chưa cấu hình ADMIN_CODES trên Vercel" });
  const code = String(req.body?.code || "").trim();
  const name = code ? findAdminByCode(code) : null;
  if (!name) return res.status(401).json({ error: "Mã admin không đúng" });
  await createSession(res, sessionValue(name), ADMIN_COOKIE);
  return res.status(200).json({ ok: true, name });
}

async function list(res) {
  const ids = await kv.zrange("appeals", 0, -1, { rev: true });
  const items = ids.length ? await Promise.all(ids.map((id) => kv.get("appeal:" + id))) : [];
  return res.status(200).json({ appeals: items.filter(Boolean) });
}

async function update(req, res) {
  const { id, status, note } = req.body || {};
  if (!id || !STATUSES.includes(status)) return res.status(400).json({ error: "Dữ liệu không hợp lệ" });
  const appeal = await kv.get("appeal:" + id);
  if (!appeal) return res.status(404).json({ error: "Không tìm thấy đơn" });
  const updated = { ...appeal, status, note: String(note || "").slice(0, 1000), updatedAt: new Date().toISOString() };
  await kv.set("appeal:" + id, updated);
  return res.status(200).json({ ok: true, appeal: updated });
}

async function message(req, res) {
  const id = req.body?.id;
  const text = cleanText(req.body?.text);
  if (!id || !text) return res.status(400).json({ error: "Thiếu nội dung" });
  const by = await currentAdmin(req);
  if (!by) return res.status(401).json({ error: "Bạn không có quyền admin" });
  const key = "appeal:" + String(id);
  const appeal = await kv.get(key);
  if (!appeal) return res.status(404).json({ error: "Không tìm thấy đơn" });
  appeal.messages = [...(appeal.messages || []), { from: "admin", by, text, at: new Date().toISOString() }];
  await kv.set(key, appeal);
  return res.status(200).json({ ok: true });
}

async function remove(req, res) {
  const id = String(req.body?.id || "");
  if (!id) return res.status(400).json({ error: "Thiếu id" });
  await kv.del("appeal:" + id);
  await kv.zrem("appeals", id);
  return res.status(200).json({ ok: true });
}

export default async function handler(req, res) {
  const action = req.query.action;

  if (action === "login") {
    if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
    return login(req, res);
  }
  if (action === "me") {
    const name = await currentAdmin(req);
    return res.status(200).json({ admin: name !== null, name });
  }

  // Mọi thao tác còn lại yêu cầu đăng nhập admin
  if (!(await currentAdmin(req))) return res.status(401).json({ error: "Bạn không có quyền admin" });

  if (action === "appeals") {
    if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
    return list(res);
  }
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  if (action === "update") return update(req, res);
  if (action === "message") return message(req, res);
  if (action === "delete") return remove(req, res);
  return res.status(404).json({ error: "Không tìm thấy" });
}
