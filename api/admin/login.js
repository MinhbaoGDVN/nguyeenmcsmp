import { createSession } from "../../lib/session.js";
import { findAdminByCode, sessionValue, loadAdmins } from "../../lib/auth.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  if (loadAdmins().length === 0) {
    return res.status(500).json({ error: "Chưa cấu hình ADMIN_CODES trên Vercel" });
  }

  const code = String(req.body?.code || "").trim();
  const name = code ? findAdminByCode(code) : null;
  if (!name) return res.status(401).json({ error: "Mã admin không đúng" });

  await createSession(res, sessionValue(name));
  return res.status(200).json({ ok: true, name });
}
