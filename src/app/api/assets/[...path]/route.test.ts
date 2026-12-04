import fs from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { DATA_DIR, ensureDir } from "@/lib/paths";
import { GET, HEAD } from "@/app/api/assets/[...path]/route";

describe("streaming asset route with ETag and conditional requests", () => {
  const testDir = path.join(DATA_DIR, "tmp", `asset-route-test-${Date.now()}`);
  const testFile = path.join(testDir, "sample.json");
  const relSegments = ["tmp", path.basename(testDir), "sample.json"];

  beforeAll(() => {
    ensureDir(testDir);
    fs.writeFileSync(testFile, JSON.stringify({ hello: "acorn" }), "utf8");
  });

  afterAll(() => {
    fs.rmSync(testDir, { recursive: true, force: true });
  });

  it("streams asset with ETag/Content-Length, returns 304 on If-None-Match, supports HEAD, and blocks traversal", async () => {
    const req = new Request("http://localhost/api/assets/" + relSegments.join("/"));
    const res = await GET(req, { params: Promise.resolve({ path: relSegments }) });
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/json");
    const etag = res.headers.get("etag");
    expect(etag).toBeTruthy();
    expect(Number(res.headers.get("content-length"))).toBeGreaterThan(0);
    expect(await res.json()).toEqual({ hello: "acorn" });

    // Conditional GET with matching ETag returns 304 without body
    const notModified = await GET(
      new Request("http://localhost/api/assets/" + relSegments.join("/"), {
        headers: { "if-none-match": etag! },
      }),
      { params: Promise.resolve({ path: relSegments }) }
    );
    expect(notModified.status).toBe(304);

    // HEAD returns headers with empty body
    const headRes = await HEAD(req, { params: Promise.resolve({ path: relSegments }) });
    expect(headRes.status).toBe(200);
    expect(headRes.headers.get("etag")).toBe(etag);
    expect(await headRes.text()).toBe("");

    // Path traversal returns 404
    const traversal = await GET(req, {
      params: Promise.resolve({ path: ["..", "package.json"] }),
    });
    expect(traversal.status).toBe(404);
  });
});
