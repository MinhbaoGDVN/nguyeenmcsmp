import { timingSafeEqual } from "node:crypto";
import { rawSession } from "./session.js";

// Phiên admin có dạng "!admin:<tên>". Dấu "!" nên không thể trùng tên tài khoản người chơi.
const PREFIX = "!admin:";
export const ADMIN_COOKIE = "admin_sid";

export function safeEqual(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
}

// ADMIN_CODES dạng: "admin1:ma_1,admin2:ma_2" (mỗi admin một mã riêng)
export function loadAdmins() {
  return (process.env.ADMIN_CODES || "")
    .split(",")
    .map((item) => {
      const i = item.indexOf(":");
      if (i < 1) return null;
      return { name: item.slice(0, i).trim(), code: item.slice(i + 1).trim() };
    })
    .filter((a) => a && a.name && a.code);
}

export function findAdminByCode(code) {
  let found = null;
  for (const a of loadAdmins()) {
    if (safeEqual(code, a.code)) found = a.name; // duyệt hết để thời gian xử lý không lộ admin nào
  }
  return found;
}

export function sessionValue(name) {
  return PREFIX + name;
}

// Trả về tên admin nếu đang đăng nhập admin, ngược lại null
export async function currentAdmin(req) {
  const value = await rawSession(req, ADMIN_COOKIE);
  if (!value || !value.startsWith(PREFIX)) return null;
  const name = value.slice(PREFIX.length);
  return loadAdmins().some((a) => a.name === name) ? name : null;
}

export async function isAdmin(req) {
  return (await currentAdmin(req)) !== null;
}
