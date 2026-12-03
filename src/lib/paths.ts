import fs from "node:fs";
import path from "node:path";

export const PROJECT_ROOT = process.cwd();
export const DATA_DIR = path.join(PROJECT_ROOT, "data");
export const DICT_DIR = path.join(DATA_DIR, "dict");
export const PROJECTS_DATA_DIR = path.join(DATA_DIR, "projects");
export const EXPORTS_DATA_DIR = path.join(DATA_DIR, "exports");
export const FONTS_DIR = path.join(PROJECT_ROOT, "public", "fonts");

export function ensureDir(dirPath: string): void {
  fs.mkdirSync(dirPath, { recursive: true });
}

export function ensureDataDirs(): void {
  ensureDir(DATA_DIR);
  ensureDir(DICT_DIR);
  ensureDir(PROJECTS_DATA_DIR);
  ensureDir(EXPORTS_DATA_DIR);
}

export function getProjectAssetsDir(slug: string): string {
  const dir = path.join(PROJECTS_DATA_DIR, slug);
  ensureDir(dir);
  return dir;
}

export function getProjectExportsDir(slug: string): string {
  const dir = path.join(EXPORTS_DATA_DIR, slug);
  ensureDir(dir);
  return dir;
}

export function slugify(input: string): string {
  const normalized = input
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  if (normalized.length > 0) {
    return normalized.slice(0, 48);
  }
  return `project-${Date.now().toString(36)}`;
}
