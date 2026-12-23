export const DEFAULT_YOUTUBE_VIDEOS = [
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

/**
 * Cleans whitespace and invisible copy-paste characters (e.g., zero-width spaces).
 */
function cleanInput(input) {
  if (typeof input !== "string") return "";
  return input.replace(/[\u200B-\u200D\uFEFF]/g, "").trim();
}

/**
 * Extracts a valid 11-character YouTube video ID from common YouTube URL formats:
 * - https://www.youtube.com/watch?v=VIDEO_ID
 * - https://youtu.be/VIDEO_ID
 * - https://www.youtube.com/embed/VIDEO_ID
 * - https://www.youtube.com/shorts/VIDEO_ID
 * - https://m.youtube.com/watch?v=VIDEO_ID
 * - https://www.youtube-nocookie.com/embed/VIDEO_ID
 * - URLs with extra query params (si, feature, t, list, etc.)
 * - URLs pasted without protocol (e.g. youtu.be/VIDEO_ID)
 * - Raw 11-character video ID
 */
export function extractYouTubeVideoId(input) {
  const cleaned = cleanInput(input);
  if (!cleaned) return null;

  if (VIDEO_ID_REGEX.test(cleaned)) {
    return cleaned;
  }

  let candidateUrl = cleaned;
  if (!/^https?:\/\//i.test(candidateUrl)) {
    candidateUrl = `https://${candidateUrl}`;
  }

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
  const pathParts = parsed.pathname.split("/").filter(Boolean);
  let candidate = null;

  if (SHORT_HOSTS.has(host)) {
    candidate = pathParts[0] || null;
  } else if (YOUTUBE_HOSTS.has(host)) {
    const normalizedPath = parsed.pathname.replace(/\/+$/, "");
    if (normalizedPath === "/watch") {
      candidate = parsed.searchParams.get("v");
    } else if (
      pathParts[0] === "embed" ||
      pathParts[0] === "shorts" ||
      pathParts[0] === "live" ||
      pathParts[0] === "v"
    ) {
      candidate = pathParts[1] || null;
    }
  } else {
    return null;
  }

  if (candidate) {
    const trimmedCandidate = candidate.trim();
    if (VIDEO_ID_REGEX.test(trimmedCandidate)) {
      return trimmedCandidate;
    }
  }

  return null;
}

export function getYouTubeWatchUrl(videoId) {
  return `https://www.youtube.com/watch?v=${videoId}`;
}

export function getYouTubeThumbnailUrl(videoId) {
  return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
}
