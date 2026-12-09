"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { ImagePlus, Loader2, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { prepareImageForUpload } from "@/lib/images/prepare-upload";

type UploadResponse = {
  data?: { key: string; url: string };
  error?: string;
};

export function FeaturedImageUploader({
  initialUrl,
  initialKey,
  onDirty,
}: {
  initialUrl: string | null;
  initialKey: string | null;
  onDirty: () => void;
}) {
  const [url, setUrl] = useState(initialUrl);
  const [key, setKey] = useState(initialKey);
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    try {
      const upload = await prepareImageForUpload(file);
      const formData = new FormData();
      formData.append("file", upload);
      const response = await fetch("/api/uploads", { method: "POST", body: formData });
      const payload = (await response.json().catch(() => ({}))) as UploadResponse;
      if (!response.ok || !payload.data) {
        throw new Error(payload.error ?? "The image could not be uploaded.");
      }
      setUrl(payload.data.url);
      setKey(payload.data.key);
      onDirty();
      toast.success("Featured image uploaded.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "The image could not be uploaded.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function removeImage() {
    setUrl(null);
    setKey(null);
    onDirty();
    toast.success("Featured image removed. Save the post to apply.");
  }

  return (
    <div className="space-y-3">
      <input type="hidden" name="featuredImage" value={url ?? ""} readOnly />
      <input type="hidden" name="featuredImageKey" value={key ?? ""} readOnly />

      {url ? (
        <div className="space-y-3">
          <div className="relative aspect-[4/3] overflow-hidden rounded-lg border bg-muted">
            <Image
              src={url}
              alt="Featured image preview"
              fill
              unoptimized
              sizes="320px"
              className="object-cover"
            />
          </div>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="flex-1"
              disabled={uploading}
              onClick={() => inputRef.current?.click()}
            >
              {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
              Replace
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={removeImage}
              className="text-destructive hover:bg-destructive/10 hover:text-destructive"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remove
            </Button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed bg-muted/30 px-4 text-center transition-colors hover:border-primary/40 hover:bg-accent/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
        >
          {uploading ? (
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          ) : (
            <ImagePlus className="h-6 w-6 text-muted-foreground" />
          )}
          <span className="text-sm font-medium">{uploading ? "Uploading…" : "Upload a featured image"}</span>
          <span className="text-xs text-muted-foreground">JPEG, PNG, WebP, AVIF, or GIF · resized in your browser · max 5 MB</span>
        </button>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
        className="sr-only"
        onChange={(event) => void handleFile(event.target.files?.[0])}
        tabIndex={-1}
      />
      <p className="text-xs text-muted-foreground">
        Images are resized and converted to WebP in your browser, then validated securely. A fallback design is used when empty.
      </p>
    </div>
  );
}
