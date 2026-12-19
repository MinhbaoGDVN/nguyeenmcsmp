import { getSession } from "../../lib/session.js";

export default async function handler(req, res) {
  const user = await getSession(req);
  return res.status(200).json({ user: user || null });
}
