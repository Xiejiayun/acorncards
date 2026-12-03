import path from "node:path";
import { describe, expect, it } from "vitest";
import { DATA_DIR } from "@/lib/paths";
import { resolveSafeDataPath } from "@/lib/storage/assets";

describe("Safe local asset path resolution", () => {
  it("resolves valid relative paths inside data/", () => {
    const resolved = resolveSafeDataPath([
      "projects",
      "fruits",
      "images",
      "apple.png",
    ]);
    expect(resolved).toBe(
      path.resolve(DATA_DIR, "projects", "fruits", "images", "apple.png")
    );
  });

  it("blocks directory traversal attempts escaping data/", () => {
    expect(resolveSafeDataPath(["..", "package.json"])).toBeNull();
    expect(resolveSafeDataPath(["projects", "..", "..", ".env"])).toBeNull();
  });
});
