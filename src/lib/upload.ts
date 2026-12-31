"use client";
// VIDEO UPLOADS. The site is static, so it can't hold storage keys itself.
// A small Neon Function (functions/upload) checks the user is an admin and hands back
// a one-time upload address. The browser then sends the file straight to Neon storage
// (the public "videos" bucket) and we save the file's web address on the lesson.
import { neon, neonEnabled } from "./neon";

export const uploadUrl = process.env.NEXT_PUBLIC_UPLOAD_URL ?? "";
/** True when this copy of the site can upload (database connected + upload helper address set). */
export const uploadsEnabled = neonEnabled && !!uploadUrl;
export const MAX_UPLOAD_BYTES = 2 * 1024 * 1024 * 1024; // 2 GB
export const VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime", "video/x-m4v"];
export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB

async function callHelper<T>(body: object): Promise<T> {
  const { data } = await neon().auth.getSession();
  const token = data?.session?.token;
  if (!token) throw new Error("You're signed out. Sign in again, then retry.");
  let res: Response;
  try {
    res = await fetch(uploadUrl, {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("Couldn't reach the upload service. Check your internet and try again.");
  }
  const json = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(json.error || `Upload service error (${res.status}).`);
  return json;
}

export type UploadJob = { promise: Promise<string>; cancel: () => void };

/** Uploads one video. `onProgress` gets 0–100. Resolves with the video's web address. */
export function uploadVideo(file: File, onProgress: (pct: number) => void): UploadJob {
  return uploadFile(file, "video", onProgress);
}

/** Uploads one course cover image. Resolves with the image's web address. */
export function uploadCover(file: File, onProgress: (pct: number) => void = () => {}): UploadJob {
  return uploadFile(file, "cover", onProgress);
}

function uploadFile(file: File, kind: "video" | "cover", onProgress: (pct: number) => void): UploadJob {
  let xhr: XMLHttpRequest | null = null;
  let cancelled = false;
  const promise = (async () => {
    if (kind === "video") {
      if (!VIDEO_TYPES.includes(file.type)) throw new Error("Use an MP4, WebM or MOV video file.");
      if (file.size > MAX_UPLOAD_BYTES) throw new Error("That video is over 2 GB. Shrink it or use a link instead.");
    } else {
      if (!IMAGE_TYPES.includes(file.type)) throw new Error("Use a JPG, PNG or WebP image.");
      if (file.size > MAX_IMAGE_BYTES) throw new Error("That image is over 10 MB. Save it smaller and try again.");
    }
    const ticket = await callHelper<{ uploadUrl: string; contentType: string; publicUrl: string }>({
      kind,
      contentType: file.type,
      size: file.size,
    });
    if (cancelled) throw new Error("Upload cancelled.");
    await new Promise<void>((resolve, reject) => {
      xhr = new XMLHttpRequest();
      xhr.open("PUT", ticket.uploadUrl);
      xhr.setRequestHeader("Content-Type", ticket.contentType);
      xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
      xhr.onload = () => {
        if (xhr!.status >= 200 && xhr!.status < 300) return resolve();
        // Storage answers with XML like <Error><Code>…</Code><Message>…</Message></Error>
        const text = xhr!.responseText || "";
        const msg = text.match(/<Message>([^<]*)<\/Message>/)?.[1] || text.match(/<Code>([^<]*)<\/Code>/)?.[1] || "";
        reject(new Error(`Storage refused the upload (${xhr!.status}${msg ? `: ${msg}` : ""}). Try again, or send this message to the developer.`));
      };
      xhr.onerror = () => reject(new Error("Upload stopped. Check your internet and try again."));
      xhr.onabort = () => reject(new Error("Upload cancelled."));
      xhr.send(file);
    });
    onProgress(100);
    return ticket.publicUrl;
  })();
  return {
    promise,
    cancel: () => {
      cancelled = true;
      xhr?.abort();
    },
  };
}

/** True when a video address is one this site uploaded (so it's ours to delete). */
export function isUploadedVideo(url?: string) {
  return !!url && /\.storage\.[^/]+\.neon\.tech\/videos\/lessons\//.test(url);
}

/** True when a cover image address is one this site uploaded. */
export function isUploadedCover(url?: string) {
  return !!url && /\.storage\.[^/]+\.neon\.tech\/videos\/covers\//.test(url);
}

/** Removes an uploaded video from storage. Quietly does nothing for links. */
export async function deleteUploadedVideo(url?: string) {
  if (!uploadsEnabled || !(isUploadedVideo(url) || isUploadedCover(url))) return;
  try {
    await callHelper({ action: "delete", url });
  } catch {
    // Not fatal: the lesson is already updated; an orphaned file only uses storage.
  }
}

/** Reads a video file's length in seconds (0 if the browser can't tell). */
export function readVideoDuration(file: File): Promise<number> {
  return new Promise((resolve) => {
    const v = document.createElement("video");
    const url = URL.createObjectURL(file);
    const done = (sec: number) => {
      URL.revokeObjectURL(url);
      resolve(sec);
    };
    v.preload = "metadata";
    v.onloadedmetadata = () => done(Number.isFinite(v.duration) ? Math.round(v.duration) : 0);
    v.onerror = () => done(0);
    v.src = url;
  });
}
