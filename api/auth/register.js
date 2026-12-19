import { kv } from "@vercel/kv";
import { createSession, hashPassword } from "../../lib/session.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const username = String(req.body?.username || "").trim().toLowerCase();
  const password = String(req.body?.password || "");

  if (!/^[a-z0-9_]{3,16}$/.test(username)) {
    return res.status(400).json({ error: "Tên tài khoản 3–16 ký tự, chỉ gồm chữ không dấu, số và dấu _" });
  }
  if (password.length < 6 || password.length > 100) {
    return res.status(400).json({ error: "Mật khẩu cần từ 6 ký tự trở lên" });
  }

  const { salt, hash } = hashPassword(password);
  // nx: chỉ tạo khi chưa tồn tại, tránh 2 người đăng ký trùng tên cùng lúc
  const created = await kv.set("user:" + username, { username, salt, hash, createdAt: new Date().toISOString() }, { nx: true });
  if (!created) return res.status(409).json({ error: "Tên tài khoản này đã có người dùng" });

  await createSession(res, username);
  return res.status(200).json({ ok: true, user: username });
}
