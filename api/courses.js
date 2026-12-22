import { requireAdmin } from "./_lib/auth.js";
import {
  COURSES_KEY,
  DEFAULT_COURSES,
  parseBody,
  readJson,
  writeJson,
} from "./_lib/store.js";

export default async function handler(req, res) {
  if (req.method === "GET") {
    const courses = await readJson(COURSES_KEY, DEFAULT_COURSES);
    res.setHeader("Cache-Control", "no-store");
    return res.status(200).json(Array.isArray(courses) ? courses : DEFAULT_COURSES);
  }

  if (req.method === "PUT") {
    if (!requireAdmin(req, res)) return;
    const body = parseBody(req);
    const list = Array.isArray(body) ? body : body.courses;

    if (!Array.isArray(list)) {
      return res.status(400).json({ error: "Expected an array of courses." });
    }

    try {
      await writeJson(COURSES_KEY, list);
      return res.status(200).json(list);
    } catch (err) {
      const status = err.status || 500;
      return res.status(status).json({
        error: err.message || "Failed to save courses.",
      });
    }
  }

  res.setHeader("Allow", "GET, PUT");
  return res.status(405).json({ error: "Method not allowed." });
}
