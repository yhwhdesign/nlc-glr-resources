"use client";
// ADMIN · COURSE COVER PICTURE.
// 1) Pick a picture from the repo's assets/ folder (published with the site on every push), or
// 2) upload one from this computer (stored in Neon storage; handy when you can't push).
// Remove goes back to the color tile. Any shape: covers are never cropped (see CourseCover).
import { useEffect, useId, useRef, useState } from "react";
import { assetUrl } from "@/lib/data";
import { uploadCover, uploadsEnabled } from "@/lib/upload";

function useAssetPictures() {
  const [images, setImages] = useState<string[] | null>(null);
  useEffect(() => {
    let live = true;
    fetch(assetUrl("/assets/manifest.json"), { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { images: [] }))
      .then((d: { images?: string[] }) => live && setImages(d.images ?? []))
      .catch(() => live && setImages([]));
    return () => {
      live = false;
    };
  }, []);
  return images;
}

export function CoverImage({ value, onChange }: { value: string; onChange: (url: string) => void }) {
  const id = useId();
  const images = useAssetPictures();
  const [pct, setPct] = useState<number | null>(null);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  async function pick(file?: File) {
    if (!file) return;
    setError("");
    setPct(0);
    try {
      onChange(await uploadCover(file, setPct).promise);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setPct(null);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {/* From the assets folder */}
      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-semibold text-charcoal">Pictures in the assets folder</span>
        {images === null ? (
          <span className="text-xs text-muted">Loading…</span>
        ) : images.length === 0 ? (
          <span className="text-xs text-muted">None yet. Put pictures in the repo&apos;s <code>assets</code> folder and push.</span>
        ) : (
          <div className="flex flex-wrap gap-2">
            {images.map((src) => (
              <button
                key={src}
                type="button"
                title={src.replace("/assets/", "")}
                aria-label={`Use ${src.replace("/assets/", "")} as the cover`}
                aria-pressed={value === src}
                onClick={() => onChange(src)}
                className={`h-12 w-16 overflow-hidden rounded-md border-2 ${value === src ? "border-charcoal" : "border-mist"}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- static export: plain <img> */}
                <img src={assetUrl(src)} alt="" className="h-full w-full bg-charcoal object-contain" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Upload from this computer */}
      {uploadsEnabled &&
        (pct !== null ? (
          <div aria-live="polite" className="flex flex-col gap-1.5">
            <span className="text-[13px]">Uploading picture… {pct}%</span>
            <div className="h-2 overflow-hidden rounded-full bg-[#E9E7E4]">
              <div className="h-full rounded-full bg-teal" style={{ width: `${pct}%` }} />
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor={`${id}-cover`} className="btn h-9 cursor-pointer border border-mist bg-white px-3 text-[13px] text-charcoal">
              Upload from computer…
            </label>
            <input
              ref={fileRef}
              id={`${id}-cover`}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={(e) => pick(e.target.files?.[0])}
            />
          </div>
        ))}

      {value && (
        <button type="button" onClick={() => onChange("")} className="self-start text-[13px] font-semibold text-[#B3261E] underline">
          Remove picture (use the color)
        </button>
      )}
      <p className="text-xs text-muted">Any shape works: the whole picture always shows. Wide pictures (like 1200 × 630) look best.</p>
      {error && <p role="alert" className="text-[13px] font-medium text-[#B3261E]">{error}</p>}
    </div>
  );
}
