import crypto from "node:crypto";
import { requireAdmin } from "./_lib/auth.js";
import {
  COURSES_KEY,
  DEFAULT_COURSES,
  parseBody,
  readJson,
  writeJson,
} from "./_lib/store.js";

function normalizeCourse(raw, index) {
  if (!raw || typeof raw !== "object") {
    return { error: `Course #${index + 1} is invalid.` };
  }

  const title = typeof raw.title === "string" ? raw.title.trim() : "";
  if (!title) {
    return { error: `Course #${index + 1} is missing a title.` };
  }
  if (title.length > 100) {
    return { error: `Course "${title}" title must be 100 characters or fewer.` };
  }

  const description =
    typeof raw.description === "string" ? raw.description.trim() : "";
  if (!description) {
    return { error: `Course "${title}" is missing a description.` };
  }
  if (description.length > 600) {
    return {
      error: `Course "${title}" description must be 600 characters or fewer.`,
    };
  }

  const image = typeof raw.image === "string" ? raw.image.trim() : "";
  if (image) {
    const isRelative = image.startsWith("/");
    let isValidHttp = false;
    if (!isRelative) {
      try {
        const parsed = new URL(image);
        isValidHttp =
          parsed.protocol === "http:" || parsed.protocol === "https:";
      } catch {
        isValidHttp = false;
      }
    }
    if (!isRelative && !isValidHttp) {
      return {
        error: `Course "${title}" image must be a valid URL or a path starting with "/".`,
      };
    }
  }

  const number =
    typeof raw.number === "string" && raw.number.trim()
      ? raw.number.trim().slice(0, 10)
      : String(index + 1).padStart(2, "0");

  const id =
    typeof raw.id === "string" && raw.id.trim()
      ? raw.id.trim()
      : `course-${crypto.randomUUID()}`;

  return {
    course: { id, number, title, description, image },
  };
}

export default async function handler(req, res) {
  if (req.method === "GET") {
    const courses = await readJson(COURSES_KEY, DEFAULT_COURSES);
    res.setHeader("Cache-Control", "no-store");
    return res
      .status(200)
      .json(Array.isArray(courses) ? courses : DEFAULT_COURSES);
  }

  if (!requireAdmin(req, res)) return;

  try {
    if (req.method === "PUT") {
      const body = parseBody(req);
      const list = Array.isArray(body) ? body : body.courses;

      if (!Array.isArray(list)) {
        return res.status(400).json({ error: "Expected an array of courses." });
      }

      const normalized = [];
      for (let i = 0; i < list.length; i += 1) {
        const result = normalizeCourse(list[i], i);
        if (result.error) {
          return res.status(400).json({ error: result.error });
        }
        normalized.push(result.course);
      }

      await writeJson(COURSES_KEY, normalized);
      return res.status(200).json(normalized);
    }

    if (req.method === "POST") {
      const body = parseBody(req);
      const current = await readJson(COURSES_KEY, DEFAULT_COURSES);
      const list = Array.isArray(current) ? current : DEFAULT_COURSES;
      const result = normalizeCourse(body, list.length);
      if (result.error) {
        return res.status(400).json({ error: result.error });
      }

      const next = [...list, result.course];
      await writeJson(COURSES_KEY, next);
      return res.status(201).json(next);
    }

    if (req.method === "DELETE") {
      const body = parseBody(req);
      const id = req.query?.id || body?.id;
      if (!id || typeof id !== "string") {
        return res.status(400).json({ error: "Course id is required." });
      }

      const current = await readJson(COURSES_KEY, DEFAULT_COURSES);
      const list = Array.isArray(current) ? current : DEFAULT_COURSES;
      const next = list.filter((c) => c.id !== id && c.number !== id);
      await writeJson(COURSES_KEY, next);
      return res.status(200).json(next);
    }
  } catch (err) {
    const status = err.status || 500;
    return res.status(status).json({
      error: err.message || "Failed to save courses.",
    });
  }

  res.setHeader("Allow", "GET, PUT, POST, DELETE");
  return res.status(405).json({ error: "Method not allowed." });
}
