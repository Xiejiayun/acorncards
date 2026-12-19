import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { DATA_DIR, ensureDir, getProjectAssetsDir } from "@/lib/paths";

export function mimeTypeToExtension(mimeType: string): string {
  switch (mimeType) {
    case "image/jpeg":
      return "jpg";
    case "image/webp":
      return "webp";
    case "image/png":
    default:
      return "png";
  }
}

export function saveCardImageFile(params: {
  projectSlug: string;
  cardId: string;
  buffer: Buffer;
  mimeType: string;
}): string {
  if (!params.buffer.length) throw new Error("图片内容为空");
  const projectDir = getProjectAssetsDir(params.projectSlug);
  const imagesDir = path.join(projectDir, "images");
  ensureDir(imagesDir);

  const ext = mimeTypeToExtension(params.mimeType);
  const filename = `${params.cardId}-${randomUUID()}.${ext}`;
  const fullPath = path.join(imagesDir, filename);

  const file = fs.openSync(fullPath, "wx");
  try {
    fs.writeFileSync(file, params.buffer);
  } catch (error) {
    fs.closeSync(file);
    fs.rmSync(fullPath, { force: true });
    throw error;
  }
  fs.closeSync(file);

  // Return POSIX relative path under data/ for cross-platform URLs
  return path.relative(DATA_DIR, fullPath).split(path.sep).join("/");
}

export function resolveSafeDataPath(relativeSegments: string[]): string | null {
  const joined = path.join(DATA_DIR, ...relativeSegments);
  const resolved = path.resolve(joined);
  const resolvedRoot = path.resolve(DATA_DIR);

  if (
    resolved !== resolvedRoot &&
    !resolved.startsWith(resolvedRoot + path.sep)
  ) {
    return null;
  }

  return resolved;
}

export function getAssetPublicUrl(relativePath: string): string {
  const clean = relativePath.replace(/^\/+/, "");
  return `/api/assets/${clean}`;
}
