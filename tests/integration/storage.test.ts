import { afterAll, describe, expect, it } from "vitest";
import { rm } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import {
  ImageUploadError,
  deleteStoredImage,
  readStoredImage,
  saveUploadedImage,
} from "@/lib/storage";
import { getEnv } from "@/lib/env";

afterAll(async () => {
  await rm(path.resolve(getEnv().UPLOAD_DIR), { recursive: true, force: true });
});

describe("local image storage", () => {
  it("stores a validated image and serves it", async () => {
    const buffer = await sharp({
      create: {
        width: 64,
        height: 48,
        channels: 3,
        background: { r: 120, g: 80, b: 40 },
      },
    })
      .png()
      .toBuffer();
    const file = new File([buffer], "photo.png", { type: "image/png" });

    const stored = await saveUploadedImage(file);
    expect(stored.key).toMatch(/^\d{4}\/\d{2}\/[a-f0-9-]+\.png$/);
    expect(stored.url).toBe(`/uploads/${stored.key}`);

    const read = await readStoredImage(stored.key);
    expect(read?.contentType).toBe("image/png");
    const metadata = await sharp(Buffer.from(read?.body as Uint8Array)).metadata();
    expect(metadata.format).toBe("png");
    expect(metadata.width).toBe(64);

    await deleteStoredImage(stored.key);
    expect(await readStoredImage(stored.key)).toBeNull();
  });

  it("rejects files that are not images", async () => {
    const file = new File([Buffer.from("not an image")], "notes.txt", {
      type: "text/plain",
    });
    await expect(saveUploadedImage(file)).rejects.toBeInstanceOf(ImageUploadError);
  });

  it("ignores unsafe deletion keys", async () => {
    await expect(deleteStoredImage("../.env")).resolves.toBeUndefined();
  });
});
