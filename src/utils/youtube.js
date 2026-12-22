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

/**
 * Extracts a valid 11-character YouTube video ID from common YouTube URL formats:
 * - https://www.youtube.com/watch?v=VIDEO_ID
 * - https://youtu.be/VIDEO_ID
 * - https://www.youtube.com/embed/VIDEO_ID
 * - https://youtube.com/shorts/VIDEO_ID
 * - Also accepts a raw 11-character video ID.
 */
export function extractYouTubeVideoId(input) {
  if (typeof input !== "string") return null;
  const trimmed = input.trim();
  if (!trimmed) return null;

  if (VIDEO_ID_REGEX.test(trimmed)) {
    return trimmed;
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
  const pathParts = parsed.pathname.split("/").filter(Boolean);
  let candidate = null;

  if (host === "youtu.be") {
    candidate = pathParts[0] || null;
  } else if (
    host === "youtube.com" ||
    host === "m.youtube.com" ||
    host === "youtube-nocookie.com"
  ) {
    if (parsed.pathname === "/watch") {
      candidate = parsed.searchParams.get("v");
    } else if (
      pathParts[0] === "embed" ||
      pathParts[0] === "shorts" ||
      pathParts[0] === "live" ||
      pathParts[0] === "v"
    ) {
      candidate = pathParts[1] || null;
    }
  }

  if (candidate && VIDEO_ID_REGEX.test(candidate)) {
    return candidate;
  }

  return null;
}

export function getYouTubeWatchUrl(videoId) {
  return `https://www.youtube.com/watch?v=${videoId}`;
}

export function getYouTubeThumbnailUrl(videoId) {
  return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
}
