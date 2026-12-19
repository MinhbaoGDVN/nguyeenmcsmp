import { kv } from "@vercel/kv";
import { createSession, verifyPassword } from "../../lib/session.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const username = String(req.body?.username || "").trim().toLowerCase();
  const password = String(req.body?.password || "");
  const user = username ? await kv.get("user:" + username) : null;

  if (!user || !verifyPassword(password, user.salt, user.hash)) {
    return res.status(401).json({ error: "Sai tên tài khoản hoặc mật khẩu" });
  }
  await createSession(res, user.username);
  return res.status(200).json({ ok: true, user: user.username });
}
