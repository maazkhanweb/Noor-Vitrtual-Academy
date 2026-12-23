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

export function isRedisConfigured() {
  return Boolean(process.env.REDIS_URL);
}

export async function getRedisClient() {
  if (!isRedisConfigured()) {
    const err = new Error(
      "Database is not configured. Set REDIS_URL in Vercel environment variables."
    );
    err.status = 503;
    throw err;
  }

  if (!clientPromise) {
    const client = createClient({ url: process.env.REDIS_URL });
    client.on("error", (err) => {
      console.error("Redis client error:", err.message);
    });
    clientPromise = client.connect().then(() => client);
  }

  try {
    return await clientPromise;
  } catch (err) {
    clientPromise = null;
    throw err;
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
    console.error(`Failed to read key ${key}:`, err.message);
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
