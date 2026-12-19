import { kv } from "@vercel/kv";
import { createSession, destroySession, getSession, hashPassword, verifyPassword } from "../lib/session.js";
import { ADMIN_COOKIE } from "../lib/auth.js";

async function register(req, res) {
  const username = String(req.body?.username || "").trim().toLowerCase();
  const password = String(req.body?.password || "");
  if (!/^[a-z0-9_]{3,16}$/.test(username)) {
    return res.status(400).json({ error: "Tên tài khoản 3–16 ký tự, chỉ gồm chữ không dấu, số và dấu _" });
  }
  if (password.length < 6 || password.length > 100) {
    return res.status(400).json({ error: "Mật khẩu cần từ 6 ký tự trở lên" });
  }
  const { salt, hash } = hashPassword(password);
  const created = await kv.set("user:" + username, { username, salt, hash, createdAt: new Date().toISOString() }, { nx: true });
  if (!created) return res.status(409).json({ error: "Tên tài khoản này đã có người dùng" });
  await createSession(res, username);
  return res.status(200).json({ ok: true, user: username });
}

async function login(req, res) {
  const username = String(req.body?.username || "").trim().toLowerCase();
  const password = String(req.body?.password || "");
  const user = username ? await kv.get("user:" + username) : null;
  if (!user || !verifyPassword(password, user.salt, user.hash)) {
    return res.status(401).json({ error: "Sai tên tài khoản hoặc mật khẩu" });
  }
  await createSession(res, user.username);
  return res.status(200).json({ ok: true, user: user.username });
}

export default async function handler(req, res) {
  const action = req.query.action;

  if (action === "me") {
    if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
    const user = await getSession(req);
    return res.status(200).json({ user: user || null });
  }

  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  if (action === "register") return register(req, res);
  if (action === "login") return login(req, res);
  if (action === "logout") {
    await destroySession(req, res);
    await destroySession(req, res, ADMIN_COOKIE);
    return res.status(200).json({ ok: true });
  }
  return res.status(404).json({ error: "Không tìm thấy" });
}
