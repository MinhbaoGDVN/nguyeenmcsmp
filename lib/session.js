import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { kv } from "@vercel/kv";

const SESSION_DAYS = 7;
const MAX_AGE = SESSION_DAYS * 24 * 60 * 60;

// Thêm cookie mà không ghi đè cookie đã đặt trước đó trong cùng một phản hồi
function addCookie(res, cookie) {
  const prev = res.getHeader("Set-Cookie");
  const list = prev ? (Array.isArray(prev) ? prev : [prev]) : [];
  res.setHeader("Set-Cookie", [...list, cookie]);
}

const sha = (v) => createHash("sha256").update(String(v)).digest("hex");

export function parseCookies(req) {
  const out = {};
  (req.headers.cookie || "").split(";").forEach((part) => {
    const i = part.indexOf("=");
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  });
  return out;
}

// Giá trị thô trong phiên (có thể là phiên admin bắt đầu bằng "!")
export async function rawSession(req, cookieName = "sid") {
  const sid = parseCookies(req)[cookieName];
  if (!sid) return null;
  return (await kv.get("session:" + sha(sid))) || null;
}

// Trả về username người chơi nếu đã đăng nhập, ngược lại null.
// Phiên admin (bắt đầu bằng "!") không được coi là tài khoản người chơi.
export async function getSession(req) {
  const value = await rawSession(req);
  if (!value || String(value).startsWith("!")) return null;
  return value;
}

export async function createSession(res, value, cookieName = "sid") {
  const token = randomBytes(32).toString("base64url");
  await kv.set("session:" + sha(token), value, { ex: MAX_AGE });
  addCookie(res, `${cookieName}=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${MAX_AGE}`);
}

export async function destroySession(req, res, cookieName = "sid") {
  const sid = parseCookies(req)[cookieName];
  if (sid) await kv.del("session:" + sha(sid));
  addCookie(res, `${cookieName}=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0`);
}

export function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return { salt, hash };
}

export function verifyPassword(password, salt, hash) {
  const calc = scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  return expected.length === calc.length && timingSafeEqual(calc, expected);
}
