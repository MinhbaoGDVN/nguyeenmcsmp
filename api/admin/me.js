import { currentAdmin } from "../../lib/auth.js";

export default async function handler(req, res) {
  const name = await currentAdmin(req);
  return res.status(200).json({ admin: name !== null, name });
}
