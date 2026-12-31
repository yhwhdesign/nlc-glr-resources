"use client";
// ADMIN · VIDEO FOR A LESSON. A two-way switch: paste a LINK, or UPLOAD a file.
// Upload starts as soon as a file is picked and shows a progress bar; when it finishes
// the lesson gets the uploaded video's address. Used by "add lesson" and "edit lesson".
import { useEffect, useId, useRef, useState } from "react";
import { isUploadedVideo, readVideoDuration, uploadsEnabled, uploadVideo, type UploadJob } from "@/lib/upload";
import { resolveVideo } from "@/lib/video";

const label = "text-xs font-semibold uppercase tracking-[1px] text-muted";
const input = "h-11 w-full rounded-lg border border-mist bg-white px-3";

type Props = {
  value: string;
  /** New video address (and the file's length in seconds, when an upload tells us). */
  onChange: (url: string, durationSec?: number) => void;
  /** Lets the parent block "Add lesson" while a file is still uploading. */
  onBusyChange?: (busy: boolean) => void;
};

export function VideoSource({ value, onChange, onBusyChange }: Props) {
  const id = useId();
  const [mode, setMode] = useState<"link" | "upload">(uploadsEnabled && isUploadedVideo(value) ? "upload" : "link");
  const [pct, setPct] = useState<number | null>(null);
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState("");
  const job = useRef<UploadJob | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => () => job.current?.cancel(), []); // leaving the page stops an upload
  const busy = pct !== null;
  useEffect(() => onBusyChange?.(busy), [busy, onBusyChange]);

  async function pick(file?: File) {
    if (!file) return;
    setError("");
    setFileName(file.name);
    setPct(0);
    const seconds = await readVideoDuration(file);
    const j = uploadVideo(file, setPct);
    job.current = j;
    try {
      const url = await j.promise;
      onChange(url, seconds || undefined);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      job.current = null;
      setPct(null);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  const resolved = resolveVideo(value);
  const tab = (m: "link" | "upload", text: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={mode === m}
      disabled={busy || (m === "upload" && !uploadsEnabled)}
      onClick={() => setMode(m)}
      className={`h-9 flex-1 rounded-md px-3 text-[13px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${
        mode === m ? "bg-charcoal text-off" : "text-charcoal hover:bg-[#ECEAE7]"
      }`}
    >
      {text}
    </button>
  );

  return (
    <div className="flex w-full flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className={label}>Video</span>
        <div role="tablist" aria-label="How to add the video" className="flex w-52 gap-1 rounded-lg bg-[#F4F3F1] p-1">
          {tab("link", "Paste a link")}
          {tab("upload", "Upload a file")}
        </div>
      </div>

      {mode === "link" ? (
        <>
          <label htmlFor={`${id}-url`} className="sr-only">Video link</label>
          <input
            id={`${id}-url`}
            type="url"
            className={input}
            value={isUploadedVideo(value) ? "" : value}
            onChange={(e) => onChange(e.target.value.trim())}
            placeholder="YouTube, Vimeo, Google Drive, Dropbox, or a link ending in .mp4"
          />
          {resolved.kind === "embed" && (
            <p className="text-xs text-muted">
              {resolved.provider} link: plays in {resolved.provider}&apos;s own player. Students tap &ldquo;Mark complete&rdquo; when
              done, and note times aren&apos;t tracked.{resolved.provider === "Google Drive" && " Share the file as “Anyone with the link”."}
            </p>
          )}
          {isUploadedVideo(value) && <p className="text-xs text-muted">This lesson has an uploaded video. Paste a link here to replace it.</p>}
          {!uploadsEnabled && <p className="text-xs text-muted">Uploading needs the database connection, so it&apos;s off on this copy of the site.</p>}
        </>
      ) : (
        <div className="flex flex-col gap-2 rounded-lg border border-dashed border-mist bg-[#FAFAF9] p-3">
          {busy ? (
            <div className="flex flex-col gap-2" aria-live="polite">
              <div className="flex justify-between text-[13px]">
                <span className="truncate pr-3">Uploading {fileName}…</span>
                <span className="font-semibold">{pct}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-[#E9E7E4]">
                <div className="h-full rounded-full bg-teal transition-[width]" style={{ width: `${pct}%` }} />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-muted">Keep this page open until it finishes.</span>
                <button type="button" onClick={() => job.current?.cancel()} className="text-xs font-semibold text-[#B3261E] underline">
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-3">
                <label htmlFor={`${id}-file`} className="btn cursor-pointer bg-teal text-charcoal">
                  {isUploadedVideo(value) ? "Replace video…" : "Choose video…"}
                </label>
                <input
                  ref={fileRef}
                  id={`${id}-file`}
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime,video/x-m4v,.mp4,.webm,.mov,.m4v"
                  className="sr-only"
                  onChange={(e) => pick(e.target.files?.[0])}
                />
                <span className="text-[13px] text-muted">
                  {isUploadedVideo(value) ? "✓ Video uploaded" : "MP4 works best · up to 2 GB"}
                </span>
              </div>
              <p className="text-xs text-muted">
                Temporary storage on the free plan (5 GB total, about 5 GB of watching per month). Fine for testing; move to real hosting before launch.
              </p>
            </>
          )}
        </div>
      )}
      {error && <p role="alert" className="text-[13px] font-medium text-[#B3261E]">{error}</p>}
    </div>
  );
}
