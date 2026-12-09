import type { NextRequest } from "next/server";
import { readStoredImage } from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ key: string[] }> };

export async function GET(_request: NextRequest, context: RouteContext) {
  const { key } = await context.params;
  const image = await readStoredImage(key.join("/"));

  if (!image) {
    return new Response("Not found", {
      status: 404,
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
    });
  }

  return new Response(image.body as BodyInit, {
    status: 200,
    headers: {
      "Content-Type": image.contentType,
      ...(image.size ? { "Content-Length": String(image.size) } : {}),
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
