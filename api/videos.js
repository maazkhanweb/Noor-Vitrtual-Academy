import crypto from "node:crypto";
import { requireAdmin } from "./_lib/auth.js";
import {
  DEFAULT_VIDEOS,
  VIDEOS_KEY,
  extractVideoId,
  parseBody,
  readJson,
  writeJson,
} from "./_lib/store.js";

function normalizeVideo(raw, index) {
  if (!raw || typeof raw !== "object") {
    return { error: `Video #${index + 1} is invalid.` };
  }

  const title = typeof raw.title === "string" ? raw.title.trim() : "";
  if (!title) {
    return { error: `Video #${index + 1} is missing a title.` };
  }
  if (title.length > 120) {
    return { error: `Video #${index + 1} title must be 120 characters or fewer.` };
  }

  const source = raw.videoId || raw.url || "";
  const videoId = extractVideoId(source);
  if (!videoId) {
    return { error: `Video "${title}" has an invalid YouTube URL or ID.` };
  }

  const id =
    typeof raw.id === "string" && raw.id.trim()
      ? raw.id.trim()
      : `vid-${crypto.randomUUID()}`;

  return {
    video: { id, title, videoId },
  };
}

export default async function handler(req, res) {
  if (req.method === "GET") {
    const videos = await readJson(VIDEOS_KEY, DEFAULT_VIDEOS);
    res.setHeader("Cache-Control", "no-store");
    return res.status(200).json(Array.isArray(videos) ? videos : DEFAULT_VIDEOS);
  }

  if (!requireAdmin(req, res)) return;

  try {
    if (req.method === "PUT") {
      const body = parseBody(req);
      const list = Array.isArray(body) ? body : body.videos;

      if (!Array.isArray(list)) {
        return res.status(400).json({ error: "Expected an array of videos." });
      }

      const normalized = [];
      for (let i = 0; i < list.length; i += 1) {
        const result = normalizeVideo(list[i], i);
        if (result.error) {
          return res.status(400).json({ error: result.error });
        }
        normalized.push(result.video);
      }

      await writeJson(VIDEOS_KEY, normalized);
      return res.status(200).json(normalized);
    }

    if (req.method === "POST") {
      const body = parseBody(req);
      const result = normalizeVideo(body, 0);
      if (result.error) {
        return res.status(400).json({ error: result.error });
      }

      const current = await readJson(VIDEOS_KEY, DEFAULT_VIDEOS);
      const next = [...(Array.isArray(current) ? current : DEFAULT_VIDEOS), result.video];
      await writeJson(VIDEOS_KEY, next);
      return res.status(201).json(next);
    }

    if (req.method === "DELETE") {
      const body = parseBody(req);
      const id = req.query?.id || body?.id;
      if (!id || typeof id !== "string") {
        return res.status(400).json({ error: "Video id is required." });
      }

      const current = await readJson(VIDEOS_KEY, DEFAULT_VIDEOS);
      const list = Array.isArray(current) ? current : DEFAULT_VIDEOS;
      const next = list.filter((v) => v.id !== id && v.videoId !== id);
      await writeJson(VIDEOS_KEY, next);
      return res.status(200).json(next);
    }
  } catch (err) {
    const status = err.status || 500;
    return res.status(status).json({
      error: err.message || "Failed to save videos.",
    });
  }

  res.setHeader("Allow", "GET, PUT, POST, DELETE");
  return res.status(405).json({ error: "Method not allowed." });
}
