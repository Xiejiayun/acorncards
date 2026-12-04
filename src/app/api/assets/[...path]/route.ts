import fs from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import { NextResponse } from "next/server";
import { resolveSafeDataPath } from "@/lib/storage/assets";

const MIME_BY_EXT: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".pdf": "application/pdf",
  ".mp3": "audio/mpeg",
  ".mp4": "video/mp4",
  ".zip": "application/zip",
  ".json": "application/json",
};

function computeWeakEtag(size: number, mtimeMs: number): string {
  return `W/"${size.toString(16)}-${Math.floor(mtimeMs).toString(16)}"`;
}

type AssetMetaResult =
  | { ok: false; response: NextResponse }
  | { ok: true; resolved: string; etag: string; headers: Record<string, string> };

async function resolveAssetMeta(
  segments: string[] | undefined
): Promise<AssetMetaResult> {
  if (!segments || segments.length === 0) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Invalid asset path" }, { status: 400 }),
    };
  }
  const resolved = resolveSafeDataPath(segments);
  if (!resolved) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Asset not found" }, { status: 404 }),
    };
  }
  try {
    const stat = await fs.promises.stat(resolved);
    if (!stat.isFile()) {
      return {
        ok: false,
        response: NextResponse.json({ error: "Asset not found" }, { status: 404 }),
      };
    }
    const ext = path.extname(resolved).toLowerCase();
    const contentType = MIME_BY_EXT[ext] || "application/octet-stream";
    const etag = computeWeakEtag(stat.size, stat.mtimeMs);
    const headers: Record<string, string> = {
      "Content-Type": contentType,
      "Content-Length": String(stat.size),
      ETag: etag,
      "Last-Modified": stat.mtime.toUTCString(),
      "Cache-Control": "public, max-age=31536000, immutable",
    };
    return { ok: true, resolved, etag, headers };
  } catch {
    return {
      ok: false,
      response: NextResponse.json({ error: "Asset not found" }, { status: 404 }),
    };
  }
}

export async function HEAD(
  request: Request,
  context: { params: Promise<{ path: string[] }> }
): Promise<NextResponse> {
  const { path: segments } = await context.params;
  const meta = await resolveAssetMeta(segments);
  if (!meta.ok) return meta.response;

  if (request.headers.get("if-none-match") === meta.etag) {
    return new NextResponse(null, { status: 304, headers: meta.headers });
  }
  return new NextResponse(null, { status: 200, headers: meta.headers });
}

export async function GET(
  request: Request,
  context: { params: Promise<{ path: string[] }> }
): Promise<NextResponse> {
  const { path: segments } = await context.params;
  const meta = await resolveAssetMeta(segments);
  if (!meta.ok) return meta.response;

  if (request.headers.get("if-none-match") === meta.etag) {
    return new NextResponse(null, { status: 304, headers: meta.headers });
  }

  const nodeStream = fs.createReadStream(meta.resolved);
  const webStream = Readable.toWeb(nodeStream) as ReadableStream<Uint8Array>;

  return new NextResponse(webStream, {
    status: 200,
    headers: meta.headers,
  });
}
