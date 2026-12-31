// VIDEO LINKS. Turns whatever the admin pasted into something the player can show.
// - "file": plays in our own player (uploads, .mp4 links, Dropbox links). Progress + note times work.
// - "embed": the other site's player in a frame (YouTube, Vimeo, Google Drive). Students use
//   "Mark complete"; we can't read the time inside someone else's player.
export type ResolvedVideo =
  | { kind: "none" }
  | { kind: "file"; src: string }
  | { kind: "embed"; src: string; provider: "YouTube" | "Vimeo" | "Google Drive" };

export function resolveVideo(raw?: string): ResolvedVideo {
  const text = (raw ?? "").trim();
  if (!text) return { kind: "none" };
  let u: URL;
  try {
    u = new URL(text);
  } catch {
    return { kind: "none" };
  }
  const host = u.hostname.replace(/^www\./, "").toLowerCase();

  // Dropbox share link → direct file (keeps the rlkey share key)
  if (host === "dropbox.com" || host.endsWith(".dropbox.com")) {
    u.searchParams.delete("dl");
    u.searchParams.set("raw", "1");
    return { kind: "file", src: u.toString() };
  }

  // Google Drive: drive.google.com/file/d/ID/view or open?id=ID
  if (host === "drive.google.com" || host === "docs.google.com") {
    const id = u.pathname.match(/\/d\/([\w-]{10,})/)?.[1] ?? u.searchParams.get("id");
    if (id) return { kind: "embed", provider: "Google Drive", src: `https://drive.google.com/file/d/${id}/preview` };
  }

  // YouTube
  if (host === "youtu.be" || host.endsWith("youtube.com") || host.endsWith("youtube-nocookie.com")) {
    const id =
      host === "youtu.be"
        ? u.pathname.slice(1).split("/")[0]
        : u.searchParams.get("v") ?? u.pathname.match(/\/(?:embed|shorts|live)\/([\w-]{6,})/)?.[1];
    if (id) return { kind: "embed", provider: "YouTube", src: `https://www.youtube-nocookie.com/embed/${id}?rel=0` };
  }

  // Vimeo
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const parts = u.pathname.split("/").filter(Boolean);
    const idx = parts.findIndex((p) => /^\d+$/.test(p));
    if (idx >= 0) {
      const hash = parts[idx + 1] && /^[\da-f]+$/i.test(parts[idx + 1]) ? `?h=${parts[idx + 1]}` : u.searchParams.get("h") ? `?h=${u.searchParams.get("h")}` : "";
      return { kind: "embed", provider: "Vimeo", src: `https://player.vimeo.com/video/${parts[idx]}${hash}` };
    }
  }

  // Anything else: assume it's a direct video file
  return { kind: "file", src: u.toString() };
}

/** Short label for the admin list. */
export function videoLabel(raw?: string) {
  const v = resolveVideo(raw);
  if (v.kind === "none") return "No video yet";
  if (v.kind === "embed") return `${v.provider} link`;
  if (/\.storage\.[^/]+\.neon\.tech\/videos\//.test(v.src)) return "Uploaded video";
  if (/dropbox/.test(v.src)) return "Dropbox link";
  return "Video link";
}
