import { createClient } from "redis";

export const VIDEOS_KEY = "nva:videos";
export const COURSES_KEY = "nva:courses";
export const ADMISSIONS_KEY = "nva:admissions";

export const DEFAULT_VIDEOS = [
  {
    id: "vid-1",
    title: "Noor Virtual Academy Introduction",
    videoId: "Y4Q2ZywO6Xs",
  },
  {
    id: "vid-2",
    title: "Quran Learning at NVA",
    videoId: "GhmuL46HuZ8",
  },
  {
    id: "vid-3",
    title: "Online Quran Classes",
    videoId: "4egLsiX1Sys",
  },
  {
    id: "vid-4",
    title: "Learn Quran with NVA",
    videoId: "ZL7kp7zKAeE",
  },
];

export const DEFAULT_COURSES = [
  {
    id: "course-1",
    number: "01",
    title: "Noorani Qaida",
    description:
      "Learn the basics of Quran reading, Arabic letters, pronunciation, and essential reading rules from the beginning.",
    image: "/images/course-noorani-qaida.png",
  },
  {
    id: "course-2",
    number: "02",
    title: "Quran Recitation",
    description:
      "Improve your Quran reading with proper pronunciation, fluency, correction, and regular teacher guidance.",
    image: "/images/course-quran-recitation.png",
  },
  {
    id: "course-3",
    number: "03",
    title: "Tajweed Course",
    description:
      "Learn the rules of Tajweed and develop accurate Quran recitation with proper articulation and pronunciation.",
    image: "/images/course-tajweed.png",
  },
  {
    id: "course-4",
    number: "04",
    title: "Quran Translation",
    description:
      "Understand the meanings and messages of the Quran through guided translation and explanation.",
    image: "/images/course-quran-translation.png",
  },
  {
    id: "course-5",
    number: "05",
    title: "Islamic Studies",
    description:
      "Explore Islamic teachings, manners, values, basic beliefs, Seerah, and everyday Islamic guidance.",
    image: "/images/course-islamic-studies.png",
  },
  {
    id: "course-6",
    number: "06",
    title: "Sisters' Classes",
    description:
      "Dedicated online Quran and Islamic education opportunities for sisters in a comfortable learning environment.",
    image: "/images/course-sisters-classes.png",
  },
];

let clientPromise = null;

function sanitizeErrorMessage(err) {
  const raw = err?.message || "Unknown Redis error";
  // Redact any embedded credentials or full redis(s):// URLs from logs/responses
  return raw.replace(/rediss?:\/\/[^\s"'`]+/gi, "[REDACTED_REDIS_URL]");
}

/**
 * Validates and normalizes process.env.REDIS_URL without ever leaking secrets.
 */
export function getValidatedRedisUrl() {
  const raw = process.env.REDIS_URL;
  if (typeof raw !== "string" || !raw.trim()) {
    const err = new Error(
      "Database is not configured. Set REDIS_URL in Vercel Environment Variables."
    );
    err.status = 503;
    throw err;
  }

  let candidate = raw.trim();

  // Detect common copy-paste mistake: including "REDIS_URL=" inside the value
  if (/^REDIS_URL\s*=/i.test(candidate)) {
    const err = new Error(
      "Redis configuration error: REDIS_URL value must not start with 'REDIS_URL='. Enter only the rediss:// connection string in Vercel Environment Variables."
    );
    err.status = 503;
    throw err;
  }

  // Strip accidental surrounding single or double quotes
  if (
    (candidate.startsWith('"') && candidate.endsWith('"')) ||
    (candidate.startsWith("'") && candidate.endsWith("'"))
  ) {
    candidate = candidate.slice(1, -1).trim();
  }

  let parsed;
  try {
    parsed = new URL(candidate);
  } catch {
    console.error("[redis-config] Invalid REDIS_URL format", {
      hasValue: true,
      length: candidate.length,
      startsWithRediss: candidate.startsWith("rediss://"),
      startsWithRedis: candidate.startsWith("redis://"),
    });
    const err = new Error(
      "Redis configuration error: REDIS_URL is not a valid URL. Expected format: rediss://default:<token>@<host>:<port> (no quotes or extra text)."
    );
    err.status = 503;
    throw err;
  }

  if (parsed.protocol !== "redis:" && parsed.protocol !== "rediss:") {
    console.error("[redis-config] Unsupported REDIS_URL protocol", {
      protocol: parsed.protocol,
    });
    const err = new Error(
      `Redis configuration error: REDIS_URL uses unsupported protocol "${parsed.protocol}". Expected "rediss://" or "redis://".`
    );
    err.status = 503;
    throw err;
  }

  if (!parsed.hostname) {
    const err = new Error(
      "Redis configuration error: REDIS_URL is missing a hostname."
    );
    err.status = 503;
    throw err;
  }

  return candidate;
}

export function isRedisConfigured() {
  return Boolean(
    typeof process.env.REDIS_URL === "string" && process.env.REDIS_URL.trim()
  );
}

export async function getRedisClient() {
  const url = getValidatedRedisUrl();

  if (!clientPromise) {
    let client;
    try {
      client = createClient({ url });
    } catch (err) {
      console.error("[redis-init] createClient failed:", sanitizeErrorMessage(err));
      const wrapped = new Error(
        `Redis client initialization failed: ${sanitizeErrorMessage(err)}`
      );
      wrapped.status = 503;
      throw wrapped;
    }

    client.on("error", (err) => {
      console.error("[redis] client error:", sanitizeErrorMessage(err));
    });

    clientPromise = client.connect().then(() => client);
  }

  try {
    return await clientPromise;
  } catch (err) {
    clientPromise = null;
    console.error("[redis] connection failed:", sanitizeErrorMessage(err));
    const wrapped = new Error(
      `Unable to connect to Redis: ${sanitizeErrorMessage(err)}`
    );
    wrapped.status = 503;
    throw wrapped;
  }
}

export async function readJson(key, fallback) {
  if (!isRedisConfigured()) {
    return fallback;
  }
  try {
    const client = await getRedisClient();
    const raw = await client.get(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch (err) {
    console.error(
      `[redis] failed to read key ${key}:`,
      sanitizeErrorMessage(err)
    );
    return fallback;
  }
}

export async function writeJson(key, value) {
  const client = await getRedisClient();
  await client.set(key, JSON.stringify(value));
}

const VIDEO_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;
const YOUTUBE_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "youtube-nocookie.com",
  "www.youtube-nocookie.com",
]);
const SHORT_HOSTS = new Set(["youtu.be", "www.youtu.be"]);

export function extractVideoId(input) {
  if (typeof input !== "string") return null;
  const cleaned = input.replace(/[\u200B-\u200D\uFEFF]/g, "").trim();
  if (!cleaned) return null;
  if (VIDEO_ID_REGEX.test(cleaned)) return cleaned;

  const candidateUrl = /^https?:\/\//i.test(cleaned)
    ? cleaned
    : `https://${cleaned}`;

  let parsed;
  try {
    parsed = new URL(candidateUrl);
  } catch {
    return null;
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  const parts = parsed.pathname.split("/").filter(Boolean);
  let candidate = null;

  if (SHORT_HOSTS.has(host)) {
    candidate = parts[0] || null;
  } else if (YOUTUBE_HOSTS.has(host)) {
    const normalizedPath = parsed.pathname.replace(/\/+$/, "");
    if (normalizedPath === "/watch") {
      candidate = parsed.searchParams.get("v");
    } else if (
      parts[0] === "embed" ||
      parts[0] === "shorts" ||
      parts[0] === "live" ||
      parts[0] === "v"
    ) {
      candidate = parts[1] || null;
    }
  } else {
    return null;
  }

  const trimmedCandidate = candidate ? candidate.trim() : "";
  return VIDEO_ID_REGEX.test(trimmedCandidate) ? trimmedCandidate : null;
}

export function parseBody(req) {
  if (!req.body) return {};
  if (typeof req.body === "string") {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  return req.body;
}
