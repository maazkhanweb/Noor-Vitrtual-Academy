import {
  createSessionToken,
  isAuthConfigured,
  requireAdmin,
  verifyPassword,
} from "./_lib/auth.js";
import { parseBody } from "./_lib/store.js";

export default async function handler(req, res) {
  if (req.method === "GET") {
    if (!requireAdmin(req, res)) return;
    return res.status(200).json({ authenticated: true });
  }

  if (req.method === "POST") {
    if (!isAuthConfigured()) {
      return res.status(503).json({
        error:
          "Admin authentication is not configured. Set ADMIN_PASSWORD in Vercel environment variables.",
      });
    }

    const body = parseBody(req);
    const password = typeof body.password === "string" ? body.password : "";

    if (!password || !verifyPassword(password)) {
      return res.status(401).json({ error: "Invalid admin password." });
    }

    const token = createSessionToken();
    return res.status(200).json({ token });
  }

  res.setHeader("Allow", "GET, POST");
  return res.status(405).json({ error: "Method not allowed." });
}
